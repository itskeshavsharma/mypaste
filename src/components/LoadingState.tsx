export function LoadingState({
  label = "Loading...",
}: {
  label?: string;
}) {
  return (
    <div className="panel-surface rounded-md p-6 text-xs text-[var(--text-secondary)]">
      {label}
    </div>
  );
}
