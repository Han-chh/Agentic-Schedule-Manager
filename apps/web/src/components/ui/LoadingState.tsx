type LoadingStateProps = {
  title?: string;
};

export function LoadingState({ title = "Loading" }: LoadingStateProps) {
  return (
    <section className="loading-state" aria-busy="true">
      <span className="loading-spinner" />
      <p className="muted">{title}</p>
    </section>
  );
}
