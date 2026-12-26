import { InputError } from './engine.js';

export async function handle(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof InputError) return Response.json({ error: e.message }, { status: 400 });
    if (e instanceof SyntaxError) return Response.json({ error: 'Body is not valid JSON.' }, { status: 400 });
    console.error(e);
    return Response.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}
