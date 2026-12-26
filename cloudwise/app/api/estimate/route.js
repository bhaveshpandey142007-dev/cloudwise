import { estimate } from '../../../lib/engine.js';
import { handle } from '../../../lib/http.js';

export const POST = (req) => handle(async () => Response.json(estimate(await req.json())));
