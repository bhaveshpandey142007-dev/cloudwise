'use client';
import { useState } from 'react';
import { TEMPLATES } from '../lib/templates.js';
import Results from './Results.js';

const CHECKS = [
  ['osControl', 'I need OS-level control'],
  ['onCampus', 'Data must stay on campus'],
  ['community', 'Shared with colleges or organisations with common needs'],
  ['saasOk', 'A ready-made SaaS product can do the job'],
];

export default function Planner() {
  const [form, setForm] = useState({ users: '500', storageGb: '50', dataOutGb: '100' });
  const [template, setTemplate] = useState('college-erp');
  const [traffic, setTraffic] = useState(TEMPLATES['college-erp'].traffic.map(String));
  const [data, setData] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Any edit clears old results, so what you see and save always matches the form
  const change = (patch) => { setForm({ ...form, ...patch }); setData(null); };

  async function post(url, body) {
    setError(''); setBusy(true);
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      return json;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function submit(ev) {
    ev.preventDefault();
    if (traffic.some((v) => v.trim() === '')) return setError('Fill all 24 traffic values.');
    const workload = {
      ...form,
      users: Number(form.users), storageGb: Number(form.storageGb), dataOutGb: Number(form.dataOutGb),
      traffic: traffic.map(Number),
    };
    setData(await post('/api/estimate', workload));
  }

  async function save() {
    const out = await post('/api/scenarios', { name, workload: data.workload });
    if (out) window.location.href = out.url;
  }

  return (
    <>
      <form className="card no-print" onSubmit={submit}>
        <h2>Describe your workload</h2>
        <div className="grid">
          {[['users', 'Users'], ['storageGb', 'Storage (GB)'], ['dataOutGb', 'Data out per month (GB)']].map(([k, label]) => (
            <label key={k}>{label}
              <input type="number" min="0" step={k === 'users' ? 1 : 'any'} required value={form[k]} onChange={(e) => change({ [k]: e.target.value })} />
            </label>
          ))}
          <label>Traffic template
            <select value={template} onChange={(e) => { setTemplate(e.target.value); setTraffic(TEMPLATES[e.target.value].traffic.map(String)); setData(null); }}>
              {Object.entries(TEMPLATES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
            </select>
          </label>
        </div>
        <p>Requests per second in each hour (editable):</p>
        <div className="hours">
          {traffic.map((v, i) => (
            <label key={i}>{i}:00
              <input type="number" min="0" step="any" required value={v} onChange={(e) => { setTraffic(traffic.map((old, j) => (j === i ? e.target.value : old))); setData(null); }} />
            </label>
          ))}
        </div>
        {CHECKS.map(([k, label]) => (
          <label key={k} className="check"><input type="checkbox" checked={!!form[k]} onChange={(e) => change({ [k]: e.target.checked })} />{label}</label>
        ))}
        <button disabled={busy}>{busy ? 'Working…' : 'Get advice'}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (
        <>
          <Results data={data} />
          <section className="card no-print">
            <label>Scenario name<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
            <button onClick={save} disabled={busy || !name.trim()}>Save and get link</button>
          </section>
        </>
      )}
    </>
  );
}
