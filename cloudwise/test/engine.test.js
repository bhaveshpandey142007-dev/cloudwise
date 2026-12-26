import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimate, instancesNeeded, simulate, InputError } from '../lib/engine.js';

const flat = { users: 100, traffic: Array(24).fill(70), storageGb: 10, dataOutGb: 20 };
const row = (e, k) => e.costs.find((c) => c.key === k);

test('instance formula, minimum and float boundary', () => {
  assert.equal(instancesNeeded(0, 100), 1);
  assert.equal(instancesNeeded(70, 100), 1);
  assert.equal(instancesNeeded(71, 100), 2);
  assert.equal(instancesNeeded(140, 200), 1);
});

test('costs for flat traffic, checked by hand', () => {
  const e = estimate(flat);
  assert.equal(row(e, 'onDemand').compute, 2880); // 1 × ₹4 × 720
  assert.equal(row(e, 'reserved').compute, 1728); // 60% of 2880
  assert.equal(row(e, 'paas').compute, 4320); // 1 × ₹6 × 720
  assert.equal(row(e, 'saas').compute, 15000);
  assert.equal(row(e, 'onPrem').total, 9666.67);
  assert.equal(row(e, 'onDemand').total, 2880 + 20 + 100);
  assert.equal(e.mixedPlan.compute, 1728);
});

test('scale-up delay causes a breach only on the way up', () => {
  const t = Array(24).fill(10);
  t[5] = t[6] = 300;
  const s = simulate(t, 100);
  assert.deepEqual(s.hours.filter((h) => h.breach).map((h) => h.hour), [5]);
});

test('PaaS adds one instance per hour', () => {
  const t = Array(24).fill(10);
  t[5] = t[6] = t[7] = 300; // needs 3 PaaS instances
  const s = simulate(t, 150, 1);
  assert.deepEqual(s.hours.slice(4, 10).map((h) => h.running), [1, 2, 3, 3, 2, 1]);
  assert.deepEqual(s.hours.filter((h) => h.breach).map((h) => h.hour), [5, 6]);
});

test('day wraps around midnight', () => {
  const t = Array(24).fill(10);
  t[0] = 300;
  assert.deepEqual(simulate(t, 100).hours.filter((h) => h.breach).map((h) => h.hour), [0]);
});

test('deployment and service rules', () => {
  assert.equal(estimate({ ...flat, onCampus: true }).recommendation.deployment, 'Private');
  assert.equal(estimate({ ...flat, template: 'college-erp', traffic: undefined, onCampus: true }).recommendation.deployment, 'Hybrid');
  assert.equal(estimate({ ...flat, osControl: true }).recommendation.service, 'IaaS');
  assert.equal(estimate({ ...flat, users: 2, saasOk: true }).recommendation.service, 'SaaS');
});

test('bad input is rejected', () => {
  for (const bad of [null, {}, { ...flat, users: -1 }, { ...flat, traffic: [1, 2] }, { ...flat, traffic: undefined, template: 'toString' }])
    assert.throws(() => estimate(bad), InputError);
});
