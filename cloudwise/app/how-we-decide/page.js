import { RULES } from '../../lib/engine.js';
import { PARAMS, ASSUMPTIONS } from '../../lib/config.js';

export default function HowWeDecide() {
  return (
    <section className="card">
      <h2>How we decide</h2>
      <p>Rules are checked in this order. The first match wins.</p>
      <ul>{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      <h3>Cost and scaling</h3>
      <ul>
        <li>Instances = ceiling(req/s ÷ (capacity × {PARAMS.targetUtilisation})), minimum {PARAMS.minInstances}.</li>
        <li>A new instance is billed when launched but serves from the next hour. Removal is immediate.</li>
        <li>PaaS adds or removes one instance per hour.</li>
        <li>IaaS costs use the cheapest VM size for each plan.</li>
        <li>SaaS pays storage and transfer: {ASSUMPTIONS.saasPaysStorageAndTransfer ? 'yes' : 'no'}. On-premise: {ASSUMPTIONS.onPremPaysStorageAndTransfer ? 'yes' : 'no'}.</li>
      </ul>
    </section>
  );
}
