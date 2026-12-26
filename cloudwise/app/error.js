'use client';

export default function Error({ reset }) {
  return (
    <section className="card">
      <h2>Something went wrong</h2>
      <p>The database may be waking up. Try again.</p>
      <button onClick={reset}>Retry</button>
    </section>
  );
}
