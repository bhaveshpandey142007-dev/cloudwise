import { estimate } from '../../../../lib/engine.js';
import { getScenario } from '../../../../lib/db.js';
import { handle } from '../../../../lib/http.js';

export const GET = (_req, { params }) => handle(async () => {
  const s = await getScenario((await params).id);
  if (!s) return Response.json({ error: 'Scenario not found.' }, { status: 404 });
  return Response.json({ ...s, estimate: estimate(s.workload) });
});
