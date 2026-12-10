// Manage documents: the admin view of every uploaded document, with its name, upload
// date, current processing status and role/team tags. GET /admin/documents lists them
// (US-004, AC-013); PATCH /admin/documents/{id} saves the role/team tags an admin
// assigns here, which control retrieval access for that document (US-005, AC-014,
// AC-016).
import * as React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

const { AlertCircle, Check } = Icons;

type DocumentRead = components["schemas"]["DocumentRead"];

const LOAD_FAILED_MESSAGE = "Could not load documents. Try again.";
const SAVE_FAILED_MESSAGE = "Could not save that change. Try again.";
const RETRY_FAILED_MESSAGE = "Could not retry that document. Try again.";
const DELETE_FAILED_MESSAGE = "Could not delete that document. Try again.";
const DELETE_SUCCESS_MESSAGE =
  "Document deleted. It has been removed from the library and is no longer eligible for retrieval.";
const HAIRLINE = "1px solid rgba(233,237,229,0.12)";
const PANEL = "rgba(233,237,229,0.035)";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function Screen() {
  const [documents, setDocuments] = React.useState<DocumentRead[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<string[]>([]);
  const [nameDraft, setNameDraft] = React.useState("");
  const [newTag, setNewTag] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");
  const [flash, setFlash] = React.useState("");
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [retryError, setRetryError] = React.useState("");
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [deleteError, setDeleteError] = React.useState("");
  const [deleteFlash, setDeleteFlash] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await api.GET("/admin/documents");
    setLoading(false);
    if (error || !data) {
      setLoadError(LOAD_FAILED_MESSAGE);
      return;
    }
    setDocuments(data.documents);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const selected = documents?.find((d) => d.id === selectedId) ?? null;

  const knownTags = React.useMemo(() => {
    const names = new Set<string>();
    for (const d of documents ?? []) for (const t of d.roleTeams) names.add(t);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [documents]);

  function selectDocument(document: DocumentRead) {
    setSelectedId(document.id);
    setDraft(document.roleTeams);
    setNameDraft(document.name);
    setNewTag("");
    setSaveError("");
    setFlash("");
    setConfirmDeleteId(null);
    setDeleteError("");
  }

  function toggleTag(name: string) {
    setFlash("");
    setDraft((d) => (d.includes(name) ? d.filter((x) => x !== name) : d.concat(name)));
  }

  function addTag() {
    const name = newTag.trim();
    if (!name) return;
    setFlash("");
    setDraft((d) => (d.includes(name) ? d : d.concat(name)));
    setNewTag("");
  }

  const nameChanged = !!selected && nameDraft.trim() !== selected.name;
  const changed =
    !!selected &&
    (nameChanged ||
      draft.length !== selected.roleTeams.length ||
      draft.some((t) => !selected.roleTeams.includes(t)));

  async function saveTags() {
    if (!selected) return;
    setSaving(true);
    setSaveError("");
    const body: { roleTeams: string[]; name?: string } = { roleTeams: draft };
    if (nameChanged) body.name = nameDraft.trim();
    const { data, error } = await api.PATCH("/admin/documents/{id}", {
      params: { path: { id: selected.id } },
      body,
    });
    setSaving(false);
    if (error || !data) {
      setSaveError(SAVE_FAILED_MESSAGE);
      return;
    }
    setDocuments((list) => (list ? list.map((d) => (d.id === data.id ? data : d)) : list));
    setFlash(
      draft.length === 0
        ? "Saved. This document has no team tag, so it will not be retrievable until it is tagged."
        : "Saved. This takes effect on the next query.",
    );
  }

  async function deleteDocument(document: DocumentRead) {
    setDeletingId(document.id);
    setDeleteError("");
    const { data, error } = await api.DELETE("/admin/documents/{id}", {
      params: { path: { id: document.id } },
    });
    setDeletingId(null);
    if (error || !data) {
      setDeleteError(DELETE_FAILED_MESSAGE);
      return;
    }
    setDocuments((list) => (list ? list.filter((d) => d.id !== document.id) : list));
    setConfirmDeleteId(null);
    if (selectedId === document.id) {
      setSelectedId(null);
    }
    setDeleteFlash(DELETE_SUCCESS_MESSAGE);
  }

  async function retryDocument(document: DocumentRead) {
    setRetryingId(document.id);
    setRetryError("");
    const { data, error } = await api.POST("/admin/documents/{id}/retry", {
      params: { path: { id: document.id } },
    });
    setRetryingId(null);
    if (error || !data) {
      setRetryError(RETRY_FAILED_MESSAGE);
      return;
    }
    setDocuments((list) => (list ? list.map((d) => (d.id === data.id ? data : d)) : list));
  }

  const label = {
    fontSize: "11px",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: brand.neutralColor,
  };

  return (
    <div
      className="px-4 py-8 sm:px-6 lg:px-8"
      style={{
        fontFamily: brand.fontBody,
        color: brand.primaryColor,
        backgroundColor: brand.backgroundColor,
      }}
    >
      <header className="flex max-w-3xl items-start justify-between gap-4">
        <div>
          <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
            Manage documents
          </h1>
          <p className="mt-3 text-base leading-relaxed" style={{ color: brand.neutralColor }}>
            Every document uploaded so far, with its upload date, current processing status and the
            role/team tags that control who can receive answers drawn from it.
          </p>
        </div>
        <button
          type="button"
          data-testid="refresh-documents-btn"
          onClick={() => void load()}
          className="h-9 shrink-0 rounded-md border px-3 text-sm"
          style={{ border: HAIRLINE, borderRadius: brand.radius }}
        >
          Refresh
        </button>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section>
          {deleteFlash && (
            <p
              role="status"
              data-testid="delete-flash"
              className="mb-4 flex items-start gap-2 text-sm"
            >
              <Check
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
                style={{ color: brand.accentColor }}
              />
              {deleteFlash}
            </p>
          )}
          {retryError && (
            <p
              role="alert"
              data-testid="retry-error"
              className="mb-4 text-sm"
              style={{ color: brand.accentColor }}
            >
              {retryError}
            </p>
          )}
          {loading ? (
            <p
              data-testid="documents-loading"
              className="text-sm"
              style={{ color: brand.neutralColor }}
            >
              Loading documents...
            </p>
          ) : loadError ? (
            <div
              data-testid="documents-load-error"
              role="alert"
              className="flex items-start gap-2 rounded-md border px-4 py-3 text-sm"
              style={{ border: HAIRLINE, borderRadius: brand.radius }}
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
                style={{ color: brand.accentColor }}
              />
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void load()}
                className="ml-auto underline underline-offset-4"
                style={{ color: brand.accentColor }}
              >
                Retry
              </button>
            </div>
          ) : !documents || documents.length === 0 ? (
            <p
              data-testid="documents-empty"
              className="text-sm"
              style={{ color: brand.neutralColor }}
            >
              No documents yet.
            </p>
          ) : (
            <ul
              data-testid="documents-list"
              className="divide-y rounded-md border"
              style={{ borderColor: "rgba(233,237,229,0.12)", backgroundColor: PANEL }}
            >
              {documents.map((d) => (
                <li
                  key={d.id}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3"
                  style={{
                    backgroundColor: d.id === selectedId ? "rgba(143,174,139,0.1)" : "transparent",
                  }}
                >
                  <button
                    type="button"
                    data-testid={`document-row-${d.id}`}
                    onClick={() => selectDocument(d)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px]">{d.name}</span>
                      <span className="block text-sm" style={{ color: brand.neutralColor }}>
                        {formatDate(d.uploadedAt)}
                      </span>
                      <span
                        data-testid={`document-tags-${d.id}`}
                        className="block text-sm"
                        style={{ color: brand.neutralColor }}
                      >
                        {d.roleTeams.length ? d.roleTeams.join(", ") : "No team tagged"}
                      </span>
                    </span>
                    <span
                      data-testid={`document-status-${d.id}`}
                      className="shrink-0 text-sm"
                      style={{ color: brand.neutralColor }}
                    >
                      {d.status}
                    </span>
                  </button>
                  {d.status === "failed" && (
                    <button
                      type="button"
                      data-testid={`retry-btn-${d.id}`}
                      onClick={() => void retryDocument(d)}
                      disabled={retryingId === d.id}
                      className="h-9 shrink-0 rounded-md border px-3 text-sm disabled:opacity-40"
                      style={{ border: HAIRLINE, borderRadius: brand.radius }}
                    >
                      {retryingId === d.id ? "Retrying..." : "Retry"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          {!selected ? (
            <div
              className="rounded-md border p-6"
              style={{ border: HAIRLINE, backgroundColor: PANEL, borderRadius: brand.radius }}
            >
              <p className="text-sm font-medium">No document selected</p>
              <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
                Pick a document in the list to assign or update its role/team tags.
              </p>
            </div>
          ) : (
            <div
              key={selected.id}
              data-testid="tag-editor"
              className="rounded-md border"
              style={{ border: HAIRLINE, backgroundColor: PANEL, borderRadius: brand.radius }}
            >
              <div className="p-6">
                <h2 className="truncate text-[22px]" style={{ fontFamily: brand.fontHeading }}>
                  {selected.name}
                </h2>
                <p className="mt-1 text-sm" style={{ color: brand.neutralColor }}>
                  {selected.status}
                </p>
                <p className="mt-4" style={label}>
                  Document name
                </p>
                <input
                  type="text"
                  data-testid="document-name-input"
                  value={nameDraft}
                  onChange={(e) => {
                    setFlash("");
                    setNameDraft(e.target.value);
                  }}
                  className="mt-2 h-9 w-full rounded-md border bg-transparent px-3 text-[15px]"
                  style={{ border: HAIRLINE, borderRadius: brand.radius }}
                />
              </div>

              <div className="px-6 pb-6">
                <p style={label}>Role and team tags</p>
                <ul className="mt-3 space-y-2">
                  {Array.from(new Set([...knownTags, ...draft]))
                    .sort((a, b) => a.localeCompare(b))
                    .map((name) => {
                      const on = draft.includes(name);
                      const id = `tag-${name}`;
                      return (
                        <li key={name} className="flex items-center gap-3">
                          <input
                            id={id}
                            type="checkbox"
                            data-testid={`tag-checkbox-${name}`}
                            checked={on}
                            onChange={() => toggleTag(name)}
                            className="h-4 w-4"
                          />
                          <label htmlFor={id} className="cursor-pointer text-[15px]">
                            {name}
                          </label>
                        </li>
                      );
                    })}
                </ul>

                <div className="mt-4 flex items-center gap-2">
                  <input
                    type="text"
                    data-testid="new-tag-input"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add a role/team by name"
                    className="h-9 flex-1 rounded-md border bg-transparent px-3 text-sm"
                    style={{ border: HAIRLINE, borderRadius: brand.radius }}
                  />
                  <button
                    type="button"
                    data-testid="add-tag-btn"
                    onClick={addTag}
                    className="h-9 rounded-md border px-3 text-sm"
                    style={{ border: HAIRLINE, borderRadius: brand.radius }}
                  >
                    Add
                  </button>
                </div>

                {saveError && (
                  <p role="alert" data-testid="save-error" className="mt-4 text-sm">
                    {saveError}
                  </p>
                )}

                {flash && (
                  <p
                    role="status"
                    data-testid="save-flash"
                    className="mt-4 flex items-start gap-2 text-sm"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                      style={{ color: brand.accentColor }}
                    />
                    {flash}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-testid="save-tags-btn"
                    onClick={() => void saveTags()}
                    disabled={!changed || saving}
                    className="h-11 rounded-md px-5 text-sm font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: brand.accentColor,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    {saving ? "Saving..." : "Save tags"}
                  </button>
                  <button
                    type="button"
                    data-testid="discard-tags-btn"
                    onClick={() => {
                      setDraft(selected.roleTeams);
                      setNameDraft(selected.name);
                      setNewTag("");
                      setFlash("");
                    }}
                    disabled={!changed}
                    className="h-11 rounded-md border px-4 text-sm disabled:opacity-40"
                    style={{ border: HAIRLINE, borderRadius: brand.radius }}
                  >
                    Discard changes
                  </button>
                </div>

                <div
                  className="mt-6 border-t pt-5"
                  style={{ borderColor: "rgba(233,237,229,0.12)" }}
                >
                  {deleteError && (
                    <p role="alert" data-testid="delete-error" className="mb-3 text-sm">
                      {deleteError}
                    </p>
                  )}
                  {confirmDeleteId === selected.id ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-sm" style={{ color: brand.neutralColor }}>
                        Delete this document? It will be removed from the library and its content
                        will no longer be eligible for retrieval.
                      </p>
                      <button
                        type="button"
                        data-testid="confirm-delete-btn"
                        onClick={() => void deleteDocument(selected)}
                        disabled={deletingId === selected.id}
                        className="h-9 rounded-md px-3 text-sm font-semibold disabled:opacity-40"
                        style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor }}
                      >
                        {deletingId === selected.id ? "Deleting..." : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        data-testid="cancel-delete-btn"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-9 rounded-md border px-3 text-sm"
                        style={{ border: HAIRLINE, borderRadius: brand.radius }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid={`delete-btn-${selected.id}`}
                      onClick={() => setConfirmDeleteId(selected.id)}
                      className="h-9 rounded-md border px-3 text-sm"
                      style={{
                        border: HAIRLINE,
                        borderRadius: brand.radius,
                        color: brand.accentColor,
                      }}
                    >
                      Delete document
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
