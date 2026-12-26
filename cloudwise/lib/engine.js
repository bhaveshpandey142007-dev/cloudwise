import { PARAMS, RATES, ASSUMPTIONS } from './config.js';
import { TEMPLATES } from './templates.js';

const round = (n) => Math.round(n * 100) / 100;
const sum = (a) => a.reduce((x, y) => x + y, 0);
export const HOURS_PER_MONTH = 24 * PARAMS.daysPerMonth;

export class InputError extends Error {}

export function parseWorkload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new InputError('Send a JSON object.');
  const num = (key, label, max) => {
    const v = body[key];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max)
      throw new InputError(`${label} (${key}) must be a number from 0 to ${max}.`);
    return v;
  };
  const traffic = body.traffic ?? (Object.hasOwn(TEMPLATES, body.template) ? TEMPLATES[body.template].traffic : null);
  if (!Array.isArray(traffic) || traffic.length !== 24 ||
      !traffic.every((v) => typeof v === 'number' && v >= 0 && v <= 1e6))
    throw new InputError('traffic must be 24 numbers (requests per second, 0 to 1000000), or pass a known template.');
  const users = num('users', 'Users', 1e7);
  if (!Number.isInteger(users)) throw new InputError('Users must be a whole number.');
  return {
    users,
    traffic: [...traffic],
    storageGb: num('storageGb', 'Storage GB', 1e7),
    dataOutGb: num('dataOutGb', 'Data out GB', 1e7),
    osControl: body.osControl === true,
    onCampus: body.onCampus === true,
    community: body.community === true,
    saasOk: body.saasOk === true,
  };
}

export function instancesNeeded(rps, capacity) {
  // toFixed guards against floating point, e.g. 140 / (200 * 0.7) = 1.0000000000000002
  const exact = Number((rps / (capacity * PARAMS.targetUtilisation)).toFixed(9));
  return Math.max(PARAMS.minInstances, Math.ceil(exact));
}

// Autoscaling over a repeating day. `maxStep` limits how many instances change per hour.
export function simulate(traffic, capacity, maxStep = Infinity) {
  const needed = traffic.map((r) => instancesNeeded(r, capacity));
  let count = needed[23];
  let previous = count;
  let hours = [];
  // Run repeated days until hour 0 follows on from hour 23 (steady state)
  for (let day = 0; day < 50; day++) {
    const start = count;
    hours = needed.map((need, hour) => {
      previous = count;
      count += Math.max(-maxStep, Math.min(maxStep, need - count));
      const serving = Math.min(count, previous); // new instances are not ready yet
      return {
        hour, rps: traffic[hour], needed: need, running: count, serving,
        breach: serving < need,
        overloaded: traffic[hour] > serving * capacity, // beyond 100% capacity
      };
    });
    if (count === start) break;
  }
  return { needed, hours, peak: Math.max(...needed) };
}

function cheapest(list) {
  return list.reduce((best, x) => (x.compute < best.compute ? x : best));
}

function iaasOptions(traffic) {
  return Object.entries(RATES.iaas).map(([size, vm]) => ({ size, vm, sim: simulate(traffic, vm.capacity) }));
}

export function costs(w) {
  const storage = w.storageGb * RATES.storagePerGb;
  const transfer = w.dataOutGb * RATES.transferPerGb;
  const row = (key, label, compute, detail, extras = true) => {
    const s = extras ? storage : 0;
    const t = extras ? transfer : 0;
    return { key, label, compute: round(compute), storage: round(s), transfer: round(t), total: round(compute + s + t), detail };
  };
  const options = iaasOptions(w.traffic);

  const onDemand = cheapest(options.map((o) => ({
    ...o, compute: sum(o.sim.hours.map((h) => h.running)) * o.vm.price * PARAMS.daysPerMonth,
  })));
  const reserved = cheapest(options.map((o) => ({
    ...o, compute: o.sim.peak * o.vm.price * (1 - RATES.reservedDiscount) * HOURS_PER_MONTH,
  })));
  const paasSim = simulate(w.traffic, RATES.paas.capacity, RATES.paas.maxStepPerHour);
  const paasCompute = sum(paasSim.hours.map((h) => h.running)) * RATES.paas.price * PARAMS.daysPerMonth;
  const servers = instancesNeeded(Math.max(...w.traffic), RATES.onPrem.capacity);
  const onPremCompute = servers * (RATES.onPrem.capex / RATES.onPrem.months + RATES.onPrem.upkeep);

  return [
    row('onDemand', 'On-demand IaaS', onDemand.compute, `${onDemand.vm.label}, autoscaled, peak ${onDemand.sim.peak}`),
    row('reserved', 'Reserved IaaS', reserved.compute, `${reserved.sim.peak} × ${reserved.vm.label} for ${HOURS_PER_MONTH} h`),
    row('paas', 'PaaS', paasCompute, `autoscaled one at a time, ${paasSim.hours.filter((h) => h.breach).length} breach hour(s)`),
    row('saas', 'SaaS', w.users * RATES.saasPerUser, `${w.users} users × ₹${RATES.saasPerUser}`, ASSUMPTIONS.saasPaysStorageAndTransfer),
    row('onPrem', 'On-premise', onPremCompute, `${servers} server(s), capex spread over ${RATES.onPrem.months} months`, ASSUMPTIONS.onPremPaysStorageAndTransfer),
  ];
}

export function elasticity(w, key) {
  const spec = key === 'paas' ? { label: 'PaaS instance', ...RATES.paas } : RATES.iaas[key];
  const sim = simulate(w.traffic, spec.capacity, spec.maxStepPerHour ?? Infinity);
  const fixedHours = sim.peak * 24;
  const usedHours = sum(sim.hours.map((h) => h.running));
  return {
    key, label: spec.label, peak: sim.peak, hours: sim.hours,
    wastePercent: round(((fixedHours - usedHours) / fixedHours) * 100),
    monthlySaving: round((fixedHours - usedHours) * spec.price * PARAMS.daysPerMonth),
    breachHours: sim.hours.filter((h) => h.breach).map((h) => h.hour),
  };
}

// Try every reserved base count for every size. Peaks above the base go on-demand.
export function mixedPlan(w) {
  let best = null;
  for (const { vm, sim } of iaasOptions(w.traffic)) {
    for (let base = 0; base <= sim.peak; base++) {
      const reserved = base * vm.price * (1 - RATES.reservedDiscount) * HOURS_PER_MONTH;
      const onDemand = sum(sim.hours.map((h) => Math.max(0, h.running - base))) * vm.price * PARAMS.daysPerMonth;
      const compute = reserved + onDemand;
      if (!best || compute < best.compute)
        best = { size: vm.label, reservedInstances: base, reservedCost: round(reserved), onDemandCost: round(onDemand), compute };
    }
  }
  const extras = w.storageGb * RATES.storagePerGb + w.dataOutGb * RATES.transferPerGb;
  return { ...best, compute: round(best.compute), total: round(best.compute + extras) };
}

// Cumulative spend: on-premise pays the hardware up front, cloud pays monthly.
export function breakEven(w, rows, months = 60) {
  const cloud = Math.min(...rows.filter((r) => ['onDemand', 'reserved', 'paas'].includes(r.key)).map((r) => r.total), mixedPlan(w).total);
  const servers = instancesNeeded(Math.max(...w.traffic), RATES.onPrem.capacity);
  const extras = ASSUMPTIONS.onPremPaysStorageAndTransfer
    ? w.storageGb * RATES.storagePerGb + w.dataOutGb * RATES.transferPerGb : 0;
  const series = Array.from({ length: months }, (_, i) => ({
    month: i + 1,
    cloud: round(cloud * (i + 1)),
    onPrem: round(servers * RATES.onPrem.capex + (servers * RATES.onPrem.upkeep + extras) * (i + 1)),
  }));
  return { month: series.find((p) => p.onPrem < p.cloud)?.month ?? null, series };
}

export const RULES = [
  'Service 1: OS-level control needed → IaaS.',
  'Service 2: Else, if a ready-made product can do the job, data need not stay on campus, and SaaS costs no more than IaaS and PaaS → SaaS.',
  `Service 3: Else, if PaaS costs at most ${ASSUMPTIONS.paasPremiumAllowed}× the cheapest IaaS → PaaS (less to manage).`,
  'Service 4: Otherwise → IaaS.',
  `Deployment 1: Data must stay on campus and peak is at least ${ASSUMPTIONS.peakyRatio}× the average → Hybrid.`,
  'Deployment 2: Data must stay on campus, steadier traffic → Private.',
  'Deployment 3: Else, shared with organisations that have common needs → Community.',
  'Deployment 4: Otherwise → Public.',
];

export function recommend(w, rows) {
  const total = (k) => rows.find((r) => r.key === k).total;
  const iaas = Math.min(total('onDemand'), total('reserved'));
  const money = (n) => `₹${n.toLocaleString('en-IN')}`;
  let service, serviceReason;
  if (w.osControl) {
    service = 'IaaS';
    serviceReason = 'You need OS-level control, which only IaaS gives.';
  } else if (w.saasOk && !w.onCampus && total('saas') <= Math.min(iaas, total('paas'))) {
    service = 'SaaS';
    serviceReason = `A ready-made product works, and SaaS for ${w.users} users (${money(total('saas'))}) is the cheapest.`;
  } else if (total('paas') <= iaas * ASSUMPTIONS.paasPremiumAllowed) {
    service = 'PaaS';
    serviceReason = `No OS control needed, and PaaS (${money(total('paas'))}) is within ${ASSUMPTIONS.paasPremiumAllowed}× of IaaS (${money(iaas)}).`;
  } else {
    service = 'IaaS';
    serviceReason = `PaaS (${money(total('paas'))}) costs much more than IaaS (${money(iaas)}).`;
  }

  const average = sum(w.traffic) / 24;
  const ratio = average ? round(Math.max(...w.traffic) / average) : 1;
  let deployment, deploymentReason;
  if (w.onCampus && ratio >= ASSUMPTIONS.peakyRatio) {
    deployment = 'Hybrid';
    deploymentReason = `Data stays on campus, and peak is ${ratio}× the average, so keep data private and burst to public cloud.`;
  } else if (w.onCampus) {
    deployment = 'Private';
    deploymentReason = `Data must stay on campus, and traffic is fairly steady (peak ${ratio}× average).`;
  } else if (w.community) {
    deployment = 'Community';
    deploymentReason = 'The system is shared by organisations with common needs.';
  } else {
    deployment = 'Public';
    deploymentReason = 'No on-campus or sharing constraint, so public cloud gives pay-as-you-go elasticity.';
  }
  return { service, serviceReason, deployment, deploymentReason };
}

export function estimate(body) {
  const workload = parseWorkload(body);
  const rows = costs(workload);
  return {
    workload,
    recommendation: recommend(workload, rows),
    costs: rows,
    elasticity: ['small', 'medium', 'large', 'paas'].map((k) => elasticity(workload, k)),
    mixedPlan: mixedPlan(workload),
    breakEven: breakEven(workload, rows),
  };
}
