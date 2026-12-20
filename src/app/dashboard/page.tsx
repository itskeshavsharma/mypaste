"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { pasteStorage, type Paste } from "@/lib/storage/paste-storage";
import { SearchBar } from "@/components/SearchBar";
import { FilterDropdown } from "@/components/FilterDropdown";
import { PasteTable } from "@/components/PasteTable";
import { EmptyState } from "@/components/EmptyState";
import { LoadingState } from "@/components/LoadingState";
import { DeleteConfirmationModal } from "@/components/DeleteConfirmationModal";

type SortMode = "newest" | "oldest" | "alphabetical";

const TYPE_FILTERS = [
  { value: "all", label: "All Types" },
  { value: "json", label: "JSON" },
  { value: "plaintext", label: "Plain Text" },
  { value: "javascript", label: "JavaScript" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "python", label: "Python" },
  { value: "sql", label: "SQL" },
  { value: "xml", label: "XML" },
  { value: "none", label: "None" },
];

const VISIBILITY_FILTERS = [
  { value: "all", label: "All Visibility" },
  { value: "public", label: "Public Only" },
  { value: "private", label: "My Private" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "alphabetical", label: "Name (A–Z)" },
];

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [pastes, setPastes] = useState<Paste[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState("all");
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortMode>("newest");
  const [deleteTarget, setDeleteTarget] = useState<Paste | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setSearch(searchParams.get("q") ?? "");
  }, [searchParams]);

  const loadPastes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pasteStorage.getAllPastes({ includePrivate: true });
      setPastes(data);
    } catch {
      toast.error("Failed to load pastes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPastes();
  }, [loadPastes]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = pastes.filter((p) => {
      if (typeFilter !== "all" && p.contentType !== typeFilter) return false;
      if (visibilityFilter !== "all" && p.visibility !== visibilityFilter)
        return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "alphabetical":
          return a.title.localeCompare(b.title);
        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });
  }, [pastes, search, typeFilter, visibilityFilter, sortBy]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await pasteStorage.deletePaste(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.title}"`);
      setPastes((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete paste");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {filteredAndSorted.length} paste
            {filteredAndSorted.length === 1 ? "" : "s"}
          </p>
        </div>

        <Link
          href="/create"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create New Paste</span>
        </Link>
      </div>

      <div className="panel-surface p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <SearchBar value={search} onChange={setSearch} />
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Type"
            value={typeFilter}
            options={TYPE_FILTERS}
            onChange={setTypeFilter}
          />
          <FilterDropdown
            label="Visibility"
            value={visibilityFilter}
            options={VISIBILITY_FILTERS}
            onChange={setVisibilityFilter}
          />
          <FilterDropdown
            label="Sort"
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={(val) => setSortBy(val as SortMode)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading pastes..." />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          title={pastes.length === 0 ? "No pastes yet" : "No matching pastes"}
          description="Create a new paste or adjust your search and filters."
          onReset={
            search || typeFilter !== "all" || visibilityFilter !== "all"
              ? () => {
                  setSearch("");
                  setTypeFilter("all");
                  setVisibilityFilter("all");
                }
              : undefined
          }
        />
      ) : (
        <PasteTable pastes={filteredAndSorted} onDelete={setDeleteTarget} />
      )}

      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        pasteTitle={deleteTarget?.title ?? ""}
        pasteId={deleteTarget?.id ?? ""}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
