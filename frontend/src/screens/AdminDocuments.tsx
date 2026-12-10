// Manage documents: the admin view of every uploaded document, with its name, upload
// date and current processing status. GET /admin/documents. US-004 (AC-013).
import * as React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

const { AlertCircle } = Icons;

type DocumentRead = components["schemas"]["DocumentRead"];

const LOAD_FAILED_MESSAGE = "Could not load documents. Try again.";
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

  return (
    <div
      className="px-4 py-8 sm:px-6 lg:px-8"
      style={{
        fontFamily: brand.fontBody,
        color: brand.primaryColor,
        backgroundColor: brand.backgroundColor,
      }}
    >
      <header className="max-w-3xl">
        <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
          Manage documents
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: brand.neutralColor }}>
          Every document uploaded so far, with its upload date and current processing status.
        </p>
      </header>

      <div className="mt-8 max-w-3xl">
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
                data-testid={`document-row-${d.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[15px]">{d.name}</span>
                  <span className="block text-sm" style={{ color: brand.neutralColor }}>
                    {formatDate(d.uploaded_at)}
                  </span>
                </span>
                <span
                  data-testid={`document-status-${d.id}`}
                  className="shrink-0 text-sm"
                  style={{ color: brand.neutralColor }}
                >
                  {d.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
