type PlaceholderPageProps = {
  title: string;
};

export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="placeholder-card">
      <p className="eyebrow">Planned</p>
      <h1>{title}</h1>
      <p className="lede">This route is scaffolded and will be implemented in later phases.</p>
    </section>
  );
}
