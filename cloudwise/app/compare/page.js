import { listScenarios, getScenario } from '../../lib/db.js';
import { estimate } from '../../lib/engine.js';

export const dynamic = 'force-dynamic';

const money = (n) => `₹${n.toLocaleString('en-IN')}`;

export default async function Compare({ searchParams }) {
  const { a, b } = await searchParams;
  const list = await listScenarios();
  const picked = a && b ? await Promise.all([getScenario(String(a)), getScenario(String(b))]) : [];
  const ready = picked.length === 2 && picked.every(Boolean);
  const results = ready ? picked.map((s) => estimate(s.workload)) : [];

  const rows = ready ? [
    ['Service model', (e) => e.recommendation.service],
    ['Deployment', (e) => e.recommendation.deployment],
    ['Users', (e) => e.workload.users],
    ['Peak req/s', (e) => Math.max(...e.workload.traffic)],
    ...results[0].costs.map((c, i) => [c.label, (e) => money(e.costs[i].total)]),
    ['Mixed plan', (e) => money(e.mixedPlan.total)],
    ['Waste, fixed peak (VM Small)', (e) => `${e.elasticity[0].wastePercent}%`],
    ['Breach hours (VM Small)', (e) => e.elasticity[0].breachHours.length],
  ] : [];

  return (
    <>
      <form className="card">
        <h2>Compare two scenarios</h2>
        {list.length === 0 && <p>No saved scenarios yet. Save two from the home page.</p>}
        <div className="grid">
          {['a', 'b'].map((k) => (
            <label key={k}>Scenario {k.toUpperCase()}
              <select name={k} required defaultValue={k === 'a' ? a : b}>
                <option value="">Choose…</option>
                {list.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.id.slice(0, 4)})</option>)}
              </select>
            </label>
          ))}
        </div>
        <button>Compare</button>
      </form>
      {a && b && !ready && <p className="error">One of those scenarios was not found.</p>}
      {ready && (
        <div className="card scroll">
          <table>
            <thead><tr><th>Monthly</th>{picked.map((s, i) => <th key={i}><a href={`/scenario/${s.id}`}>{s.name}</a></th>)}</tr></thead>
            <tbody>
              {rows.map(([label, get]) => (
                <tr key={label}><td>{label}</td>{results.map((e, i) => <td key={i}>{get(e)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
