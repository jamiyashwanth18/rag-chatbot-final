// Document upload: an administrator picks a PDF, Word (.doc/.docx) or plain-text file
// and submits it. POST /documents validates the type, stores the original encrypted in
// S3 separate from the application database (NFR-007), and enqueues ingestion in the
// background so this screen gets its answer back immediately rather than waiting for
// chunking and indexing to finish (NFR-008). US-004 (AC-011, AC-012).
import * as React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

const { AlertCircle, CheckCircle } = Icons;

type DocumentRead = components["schemas"]["DocumentRead"];

const UPLOAD_FAILED_MESSAGE = "Could not upload that file. Try again.";
const HAIRLINE = "1px solid rgba(233,237,229,0.12)";
const PANEL = "rgba(233,237,229,0.035)";

export default function Screen() {
  const [file, setFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [uploaded, setUploaded] = React.useState<DocumentRead | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  function pickFile(f: File | null) {
    setFile(f);
    setError("");
    setUploaded(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return;
    setError("");
    setUploaded(null);
    setSubmitting(true);
    try {
      const { data, error: apiError } = await api.POST("/documents", {
        // multipart/form-data: the client's default JSON body serializer would stringify
        // the File instead of sending it, so this builds the form data by hand.
        body: { file, role_teams: [] },
        bodySerializer(body: { file: File; role_teams: string[] }) {
          const formData = new FormData();
          formData.append("file", body.file);
          for (const roleTeam of body.role_teams) formData.append("role_teams", roleTeam);
          return formData;
        },
      });
      setSubmitting(false);
      if (apiError || !data) {
        // AC-012: the server names every supported format in its rejection message.
        setError((apiError as { detail?: string } | undefined)?.detail ?? UPLOAD_FAILED_MESSAGE);
        return;
      }
      // AC-011: accepted, stored and queued -- and back immediately (NFR-008).
      setUploaded(data);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="px-4 py-8 sm:px-6 lg:px-8"
      style={{
        fontFamily: brand.fontBody,
        color: brand.primaryColor,
        backgroundColor: brand.backgroundColor,
      }}
    >
      <header className="max-w-2xl">
        <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
          Upload documents
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: brand.neutralColor }}>
          PDF, Word (.doc, .docx) or plain-text files are stored securely and queued so the chatbot
          can answer from them once indexing finishes.
        </p>
      </header>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="mt-8 max-w-2xl rounded-md border p-6"
        style={{ border: HAIRLINE, backgroundColor: PANEL, borderRadius: brand.radius }}
      >
        <label htmlFor="doc-file-input" className="block text-sm font-medium">
          File
        </label>
        <input
          id="doc-file-input"
          ref={inputRef}
          type="file"
          data-testid="file-input"
          accept=".pdf,.doc,.docx,.txt"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          className="mt-2 block w-full text-sm"
        />

        {error && (
          <p
            role="alert"
            data-testid="upload-error"
            className="mt-4 flex items-start gap-2 rounded-md border px-4 py-3 text-sm"
            style={{ border: HAIRLINE, borderRadius: brand.radius }}
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
              style={{ color: brand.accentColor }}
            />
            <span>{error}</span>
          </p>
        )}

        {uploaded && (
          <p
            role="status"
            data-testid="upload-success"
            className="mt-4 flex items-start gap-2 text-sm"
          >
            <CheckCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
              style={{ color: brand.accentColor }}
            />
            <span>{uploaded.name} is stored and queued for ingestion.</span>
          </p>
        )}

        <button
          type="submit"
          data-testid="upload-btn"
          disabled={!file || submitting}
          className="mt-5 h-11 rounded-md px-5 text-sm font-semibold disabled:opacity-40"
          style={{
            backgroundColor: brand.accentColor,
            color: brand.backgroundColor,
            borderRadius: brand.radius,
          }}
        >
          {submitting ? "Uploading..." : "Upload"}
        </button>
      </form>
    </div>
  );
}
