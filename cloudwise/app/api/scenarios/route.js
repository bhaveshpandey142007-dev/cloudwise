import { parseWorkload, InputError } from '../../../lib/engine.js';
import { saveScenario, listScenarios } from '../../../lib/db.js';
import { handle } from '../../../lib/http.js';

export const dynamic = 'force-dynamic';

export const GET = () => handle(async () => Response.json(await listScenarios()));

export const POST = (req) => handle(async () => {
  const body = await req.json();
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 60) : '';
  if (!name) throw new InputError('Give the scenario a name.');
  const id = await saveScenario(name, parseWorkload(body.workload));
  return Response.json({ id, url: `/scenario/${id}` }, { status: 201 });
});
