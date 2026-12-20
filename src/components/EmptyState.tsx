import Link from "next/link";
import { FileText, Plus } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onReset?: () => void;
}

export function EmptyState({
  title = "No pastes found",
  description = "Create a new paste to get started.",
  actionLabel = "Create New Paste",
  actionHref = "/create",
  onReset,
}: EmptyStateProps) {
  return (
    <div className="panel-surface p-8 text-center max-w-md mx-auto my-6">
      <div className="w-10 h-10 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto mb-3 text-[var(--text-secondary)]">
        <FileText className="w-4 h-4" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)] mb-1">
        {title}
      </h3>
      <p className="text-xs text-[var(--text-secondary)] mb-4">{description}</p>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Clear Filters
          </button>
        )}
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          {actionLabel}
        </Link>
      </div>
    </div>
  );
}
