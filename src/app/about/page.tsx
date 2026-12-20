import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          About MyPaste
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          MyPaste is a clean, Pastebin-inspired snippet and JSON configuration
          manager with automatic syntax detection, visibility controls,
          password protection, and direct raw content endpoints.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="panel-surface p-5 space-y-1.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Raw Content Endpoints
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Access raw paste data at{" "}
            <code className="font-mono text-[var(--accent-blue)]">
              /raw/[id]
            </code>{" "}
            or{" "}
            <code className="font-mono text-[var(--accent-blue)]">
              /api/pastes/[id]/raw
            </code>
            . Returns exact stored JSON or plain text with{" "}
            <code className="font-mono">no-store</code> headers.
          </p>
        </div>

        <div className="panel-surface p-5 space-y-1.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Visibility &amp; Password Protection
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Private pastes are excluded from public listings. Password-protected
            pastes store salted SHA-256 hashes and block raw content until
            password verification succeeds.
          </p>
        </div>

        <div className="panel-surface p-5 space-y-1.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Automatic JSON Detection
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Pasting valid JSON automatically activates JSON syntax highlighting,
            validation, and one-click formatting without manual selection.
          </p>
        </div>

        <div className="panel-surface p-5 space-y-1.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Firebase-Ready Storage
          </h2>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            All persistence flows through{" "}
            <code className="font-mono text-[var(--accent-blue)]">
              src/lib/storage/
            </code>
            , ready to swap from LocalStorage to Firestore &amp; Firebase Auth.
          </p>
        </div>
      </div>

      <div>
        <Link
          href="/create"
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] shadow-xs transition-colors"
        >
          Create New Paste
        </Link>
      </div>
    </div>
  );
}
