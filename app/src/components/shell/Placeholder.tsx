/** Temporary page body for routes that a later build task fills in. */
export function Placeholder({ title }: { title: string }) {
  return (
    <section className="placeholder" aria-labelledby="placeholder-title">
      <h1 id="placeholder-title">{title}</h1>
      <p>This page is still being built.</p>
    </section>
  );
}
