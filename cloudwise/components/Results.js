'use client';
import { useState } from 'react';
import Chart from './Chart.js';

const money = (n) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function Results({ data }) {
  const { recommendation: r, costs, elasticity, mixedPlan: m, breakEven: b } = data;
  const [key, setKey] = useState('small');
  const e = elasticity.find((x) => x.key === key);
  const low = Math.min(...costs.map((c) => c.total));
  return (
    <>
      <section className="card">
        <h2>Recommendation: {r.service} on {r.deployment} cloud</h2>
        <p><b>Service model:</b> {r.serviceReason}</p>
        <p><b>Deployment:</b> {r.deploymentReason}</p>
        <button className="no-print" onClick={() => window.print()}>Export PDF</button>
      </section>

      <section className="card">
        <h3>Monthly cost (30 days)</h3>
        <div className="scroll">
          <table>
            <thead><tr><th>Option</th><th>Total</th><th>Compute</th><th>Storage</th><th>Transfer</th></tr></thead>
            <tbody>
              {costs.map((c) => (
                <tr key={c.key} className={c.total === low ? 'best' : ''}>
                  <td>{c.label}<small>{c.detail}</small></td>
                  <td><b>{money(c.total)}</b></td><td>{money(c.compute)}</td><td>{money(c.storage)}</td><td>{money(c.transfer)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p><b>Cheapest mixed plan:</b> {m.reservedInstances} reserved × {m.size} ({money(m.reservedCost)}) + on-demand peaks ({money(m.onDemandCost)}). Total with storage and transfer: <b>{money(m.total)}</b></p>
      </section>

      <section className="card">
        <h3>Elasticity simulator</h3>
        <label className="no-print">Instance type
          <select value={key} onChange={(ev) => setKey(ev.target.value)}>
            {elasticity.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </select>
        </label>
        <Chart
          labels={e.hours.map((h) => h.hour)}
          xTitle="Hour of day (red band = SLA breach)"
          marks={e.breachHours}
          lines={[
            { name: 'Needed', color: '#d9480f', values: e.hours.map((h) => h.needed), step: true },
            { name: 'Serving', color: '#1c7ed6', values: e.hours.map((h) => h.serving), step: true },
            { name: 'Fixed for peak', color: '#868e96', values: e.hours.map(() => e.peak), step: true },
          ]}
        />
        <p>Waste with fixed peak provisioning: <b>{e.wastePercent}%</b> · Saved by scaling: <b>{money(e.monthlySaving)}/month</b></p>
        <p><b>SLA breach hours:</b> {e.breachHours.length ? e.breachHours.map((h) => `${h}:00`).join(', ') : 'none'}</p>
      </section>

      <section className="card">
        <h3>Break-even: on-premise vs cloud</h3>
        <Chart
          labels={b.series.map((p) => p.month)}
          xTitle="Month"
          lines={[
            { name: 'Cheapest cloud (cumulative)', color: '#1c7ed6', values: b.series.map((p) => p.cloud) },
            { name: 'On-premise (cumulative)', color: '#d9480f', values: b.series.map((p) => p.onPrem) },
          ]}
        />
        <p>{b.month ? `On-premise becomes cheaper in month ${b.month}.` : 'On-premise does not become cheaper within 60 months.'}</p>
      </section>
    </>
  );
}
