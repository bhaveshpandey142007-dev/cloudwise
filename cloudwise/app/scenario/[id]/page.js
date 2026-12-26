import { notFound } from 'next/navigation';
import { getScenario } from '../../../lib/db.js';
import { estimate } from '../../../lib/engine.js';
import Results from '../../../components/Results.js';

export const dynamic = 'force-dynamic';

export default async function Scenario({ params }) {
  const s = await getScenario((await params).id);
  if (!s) notFound();
  const w = s.workload;
  return (
    <>
      <h1>{s.name}</h1>
      <p>{w.users} users · {w.storageGb} GB storage · {w.dataOutGb} GB out · peak {Math.max(...w.traffic)} req/s · share this page&apos;s URL</p>
      <Results data={estimate(w)} />
    </>
  );
}
