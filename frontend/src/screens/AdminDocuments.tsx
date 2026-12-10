// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataForm } from "@/blocks";

const {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Label,
  Select,
  Checkbox,
  Badge,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Separator,
  Stat,
  Empty,
} = UI;

const { Search, Edit, Filter, Upload } = Icons;

const ROLE_TEAMS = [
  { id: "rt-ops", name: "Field Operations" },
  { id: "rt-safety", name: "Safety & Compliance" },
  { id: "rt-depot", name: "Depot Maintenance" },
  { id: "rt-net", name: "Network Engineering" },
  { id: "rt-hr", name: "HR & Induction" },
];

const STAGED_FILES = [
  { value: "", label: "Choose a file from this computer" },
  { value: "overhead-line-rescue-v2.pdf", label: "overhead-line-rescue-v2.pdf  (PDF, 2.4 MB)" },
  { value: "hv-permit-to-work.docx", label: "hv-permit-to-work.docx  (Word, 840 KB)" },
  { value: "depot-keyholders.txt", label: "depot-keyholders.txt  (Plain text, 12 KB)" },
  { value: "toolbox-talk-week49.pptx", label: "toolbox-talk-week49.pptx  (Slides, 6.1 MB)" },
];

const DOCS = [
  {
    id: "doc-4821",
    name: "Confined Space Entry Procedure",
    original_filename: "confined-space-entry-v4.pdf",
    file_type: "PDF",
    version: 4,
    status: "ready",
    upload_date: "8 Dec 2026",
    uploaded_by: "Priya Nair",
    chunks: 184,
    tags: ["rt-safety", "rt-ops"],
  },
  {
    id: "doc-4820",
    name: "LV Switchgear Maintenance Manual",
    original_filename: "lv-switchgear-manual.pdf",
    file_type: "PDF",
    version: 1,
    status: "processing",
    upload_date: "10 Dec 2026",
    uploaded_by: "Alan Whitcombe",
    chunks: 0,
    tags: ["rt-net"],
  },
  {
    id: "doc-4819",
    name: "Winter Storm Callout Plan 2026/27",
    original_filename: "storm-callout-2026.docx",
    file_type: "Word",
    version: 2,
    status: "queued",
    upload_date: "10 Dec 2026",
    uploaded_by: "Alan Whitcombe",
    chunks: 0,
    tags: ["rt-ops", "rt-depot"],
  },
  {
    id: "doc-4817",
    name: "Asbestos Register, Eastfield Depot",
    original_filename: "asbestos-register-eastfield.pdf",
    file_type: "PDF",
    version: 1,
    status: "failed",
    upload_date: "9 Dec 2026",
    uploaded_by: "Sinéad Kelleher",
    chunks: 0,
    tags: ["rt-safety", "rt-depot"],
    error_message:
      "No readable text found. The file looks like a scan, so there was nothing to chunk. Re-upload it with text recognition applied.",
  },
  {
    id: "doc-4814",
    name: "Site Induction Notes, Ballymore",
    original_filename: "ballymore-induction.txt",
    file_type: "Plain text",
    version: 1,
    status: "ready",
    upload_date: "5 Dec 2026",
    uploaded_by: "Sinéad Kelleher",
    chunks: 26,
    tags: ["rt-hr"],
  },
  {
    id: "doc-4809",
    name: "Fleet Pre-Use Inspection Guide",
    original_filename: "fleet-pre-use-guide.docx",
    file_type: "Word",
    version: 3,
    status: "ready",
    upload_date: "2 Dec 2026",
    uploaded_by: "Mateo Ortiz",
    chunks: 61,
    tags: [],
  },
  {
    id: "doc-4803",
    name: "Working at Height Policy",
    original_filename: "working-at-height-v2.pdf",
    file_type: "PDF",
    version: 2,
    status: "ready",
    upload_date: "28 Nov 2026",
    uploaded_by: "Priya Nair",
    chunks: 97,
    tags: ["rt-safety", "rt-ops", "rt-depot"],
  },
  {
    id: "doc-4798",
    name: "Jointing Compound Handling Sheet",
    original_filename: "jointing-compound.txt",
    file_type: "Plain text",
    version: 1,
    status: "ready",
    upload_date: "24 Nov 2026",
    uploaded_by: "Mateo Ortiz",
    chunks: 14,
    tags: ["rt-net", "rt-safety"],
  },
];

const FILTERS = [
  { key: "all", label: "All" },
  { key: "queued", label: "Queued" },
  { key: "processing", label: "Processing" },
  { key: "ready", label: "Ready" },
  { key: "failed", label: "Failed" },
];

const FAIL_TINT = "#cf9178";

export default function Screen() {
  const navigate = useNavigate();
  const line = "rgba(233,237,233,0.12)";
  const panel = "rgba(233,237,233,0.035)";
  const muted = brand.neutralColor;

  const [docs, setDocs] = React.useState(DOCS);
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState("all");
  const [open, setOpen] = React.useState(false);
  const [file, setFile] = React.useState("");
  const [docName, setDocName] = React.useState("");
  const [picked, setPicked] = React.useState([]);
  const [errors, setErrors] = React.useState({});
  const [editing, setEditing] = React.useState(null);
  const [confirming, setConfirming] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [checkedAt, setCheckedAt] = React.useState("4 minutes ago");
  const [note, setNote] = React.useState("");
  const timers = React.useRef([]);

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const STATUS = {
    queued: { label: "Queued", Icon: Icons.Clock, tint: muted },
    processing: { label: "Processing", Icon: Icons.Upload, tint: brand.accentColor },
    ready: { label: "Ready", Icon: Icons.CheckCircle, tint: brand.accentColor },
    failed: { label: "Failed", Icon: Icons.AlertCircle, tint: FAIL_TINT },
  };

  const tagName = (id) => (ROLE_TEAMS.find((r) => r.id === id) || {}).name || id;
  const count = (k) => docs.filter((d) => d.status === k).length;
  const chunksTotal = docs.reduce((n, d) => n + d.chunks, 0);

  const advance = (id) => {
    timers.current.push(
      setTimeout(
        () => setDocs((ds) => ds.map((d) => (d.id === id ? { ...d, status: "processing" } : d))),
        2000,
      ),
    );
    timers.current.push(
      setTimeout(
        () =>
          setDocs((ds) =>
            ds.map((d) =>
              d.id === id
                ? {
                    ...d,
                    status: "ready",
                    chunks: 38 + ((d.name.length * 7) % 120),
                    error_message: undefined,
                  }
                : d,
            ),
          ),
        5400,
      ),
    );
  };

  const submitUpload = (e) => {
    e.preventDefault();
    const next = {};
    const ext = file.split(".").pop().toLowerCase();
    if (!file) next.file = "Pick a file before you upload.";
    else if (["pdf", "doc", "docx", "txt"].indexOf(ext) === -1)
      next.file =
        "Supported formats are PDF, Word (.doc, .docx) and plain text. A ." +
        ext +
        " file cannot be indexed.";
    if (!docName.trim()) next.name = "Give it a name field staff will recognise in a citation.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const id = "doc-" + (4822 + docs.length);
    const type = ext === "pdf" ? "PDF" : ext === "txt" ? "Plain text" : "Word";
    setDocs([
      {
        id,
        name: docName.trim(),
        original_filename: file,
        file_type: type,
        version: 1,
        status: "queued",
        upload_date: "10 Dec 2026",
        uploaded_by: "Priya Nair",
        chunks: 0,
        tags: picked,
        fresh: true,
      },
      ...docs,
    ]);
    setNote(
      docName.trim() +
        " is stored and on the ingestion queue. It becomes answerable once chunking and embedding finish.",
    );
    advance(id);
    setOpen(false);
    setFile("");
    setDocName("");
    setPicked([]);
    setErrors({});
  };

  const retry = (d) => {
    setDocs(
      docs.map((x) => (x.id === d.id ? { ...x, status: "queued", error_message: undefined } : x)),
    );
    setNote("Put " + d.name + " back on the queue. Processing starts again from text extraction.");
    advance(d.id);
  };

  const remove = (d) => {
    setDocs(docs.filter((x) => x.id !== d.id));
    setConfirming(null);
    setNote("Deleted " + d.name + ". Its chunks are out of the index and cannot be cited again.");
  };

  const saveEdit = (d, values) => {
    const tags = ROLE_TEAMS.filter((r) => values[r.id]).map((r) => r.id);
    setDocs(docs.map((x) => (x.id === d.id ? { ...x, name: values.name || x.name, tags } : x)));
    setNote(
      tags.length
        ? "Saved " +
            (values.name || d.name) +
            ". Questions from the next message on use the new tags."
        : "Saved " +
            (values.name || d.name) +
            ". With no role or team tag, only admins can retrieve from it.",
    );
    timers.current.push(setTimeout(() => setEditing(null), 900));
  };

  const refresh = () => {
    setLoading(true);
    timers.current.push(
      setTimeout(() => {
        setLoading(false);
        setCheckedAt("just now");
      }, 900),
    );
  };

  const shown = docs.filter(
    (d) =>
      (filter === "all" || d.status === filter) &&
      (d.name + " " + d.original_filename + " " + d.uploaded_by)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  const chip = (active) => ({
    borderColor: active ? brand.accentColor : line,
    color: active ? brand.backgroundColor : brand.primaryColor,
    backgroundColor: active ? brand.accentColor : "transparent",
  });

  return (
    <div
      className="px-6 py-8 md:px-10"
      style={{
        fontFamily: brand.fontBody,
        color: brand.primaryColor,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <style>{`
        .vel *:focus-visible { outline: 2px solid ${brand.accentColor}; outline-offset: 2px; border-radius: ${brand.radius}; }
        @keyframes velIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        .vel-in { animation: velIn 220ms ease-out both; }
        @keyframes velPulse { 0%,100% { opacity: .35 } 50% { opacity: .9 } }
        .vel-live { animation: velPulse 1.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .vel-in, .vel-live { animation: none; } }
      `}</style>

      <div className="vel mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
              Manage documents
            </h1>
            <p className="text-[15px] leading-relaxed" style={{ color: muted }}>
              Every answer the assistant gives is drawn from this library and cited back to it. Tag
              each file to the roles and teams allowed to see it.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              className="min-h-[44px] px-3 text-sm"
              style={{ color: muted }}
              onClick={() => navigate("documents")}
            >
              <Icons.FileText size={15} aria-hidden="true" /> Staff view
            </Button>
            <Button
              className="min-h-[44px] px-5 text-sm font-medium"
              style={{
                backgroundColor: brand.accentColor,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
              }}
              aria-expanded={open}
              onClick={() => {
                setOpen(!open);
                setNote("");
              }}
            >
              <Icons.Plus size={16} aria-hidden="true" /> Upload document
            </Button>
          </div>
        </header>

        <div
          className="h-px w-full"
          style={{ backgroundColor: brand.accentColor, opacity: 0.45 }}
        />

        <section
          aria-label="Ingestion queue"
          className="flex flex-wrap items-center gap-y-6 border px-6 py-5"
          style={{ borderColor: line, backgroundColor: panel, borderRadius: brand.radius }}
        >
          <div className="grid flex-1 grid-cols-2 gap-y-6 sm:grid-cols-4">
            <div style={{ color: brand.accentColor }}>
              <Stat label="Queued" value={String(count("queued"))} />
            </div>
            <div style={{ color: brand.accentColor }}>
              <Stat
                label="Processing"
                value={String(count("processing"))}
                hint="worker 1 of 2 busy"
              />
            </div>
            <div style={{ color: count("failed") ? FAIL_TINT : brand.accentColor }}>
              <Stat
                label="Failed"
                value={String(count("failed"))}
                hint={count("failed") ? "needs a retry" : "nothing to clear"}
              />
            </div>
            <div style={{ color: brand.accentColor }}>
              <Stat
                label="Chunks indexed"
                value={chunksTotal.toLocaleString("en-GB")}
                hint="embedded and retrievable"
              />
            </div>
          </div>
          <div
            className="flex w-full items-center gap-3 pt-5 sm:w-auto sm:border-l sm:pl-6 sm:pt-0"
            style={{ borderColor: line }}
          >
            <span className="text-xs" style={{ color: muted }}>
              {loading ? "Reading the queue…" : "Counts from " + checkedAt}
            </span>
            <Button
              variant="secondary"
              className="min-h-[40px] border px-3 text-xs"
              style={{
                borderColor: line,
                backgroundColor: "transparent",
                color: brand.primaryColor,
                borderRadius: brand.radius,
              }}
              onClick={refresh}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        </section>

        {note ? (
          <p
            role="status"
            aria-live="polite"
            className="vel-in border-l-2 py-1 pl-4 text-sm"
            style={{ borderColor: brand.accentColor, color: brand.primaryColor }}
          >
            {note}
          </p>
        ) : null}

        {open ? (
          <Card
            className="vel-in border"
            style={{ borderColor: line, backgroundColor: panel, borderRadius: brand.radius }}
          >
            <CardHeader className="pb-2">
              <CardTitle
                className="text-xl"
                style={{ fontFamily: brand.fontHeading, color: brand.primaryColor }}
              >
                Upload a source document
              </CardTitle>
              <CardDescription className="text-sm" style={{ color: muted }}>
                The file is stored in Amazon S3, then split, embedded and indexed by the background
                worker.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitUpload} className="space-y-6" noValidate>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label
                      htmlFor="up-file"
                      className="text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      File
                    </Label>
                    <Select
                      id="up-file"
                      value={file}
                      aria-describedby={errors.file ? "up-file-err" : "up-file-help"}
                      onChange={(e) => {
                        setFile(e.target.value);
                        setErrors({ ...errors, file: "" });
                        if (e.target.value && !docName)
                          setDocName(
                            e.target.value
                              .replace(/[-_]/g, " ")
                              .replace(/\.[a-z]+$/, "")
                              .replace(/\b\w/g, (c) => c.toUpperCase()),
                          );
                      }}
                      options={STAGED_FILES}
                      className="min-h-[44px] w-full border"
                      style={{
                        borderColor: errors.file ? FAIL_TINT : line,
                        backgroundColor: "transparent",
                        color: brand.primaryColor,
                        borderRadius: brand.radius,
                      }}
                    />
                    {errors.file ? (
                      <p
                        id="up-file-err"
                        role="alert"
                        className="text-xs leading-relaxed"
                        style={{ color: FAIL_TINT }}
                      >
                        {errors.file}
                      </p>
                    ) : (
                      <p id="up-file-help" className="text-xs" style={{ color: muted }}>
                        PDF, Word (.doc, .docx) and plain text.
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="up-name"
                      className="text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      Document name
                    </Label>
                    <Input
                      id="up-name"
                      value={docName}
                      aria-describedby={errors.name ? "up-name-err" : undefined}
                      onChange={(e) => {
                        setDocName(e.target.value);
                        setErrors({ ...errors, name: "" });
                      }}
                      className="min-h-[44px] w-full border"
                      style={{
                        borderColor: errors.name ? FAIL_TINT : line,
                        backgroundColor: "transparent",
                        color: brand.primaryColor,
                        borderRadius: brand.radius,
                      }}
                    />
                    {errors.name ? (
                      <p
                        id="up-name-err"
                        role="alert"
                        className="text-xs"
                        style={{ color: FAIL_TINT }}
                      >
                        {errors.name}
                      </p>
                    ) : null}
                  </div>
                </div>

                <fieldset className="space-y-3">
                  <legend className="text-xs uppercase tracking-[0.14em]" style={{ color: muted }}>
                    Roles and teams that may be answered from it
                  </legend>
                  <div className="flex flex-wrap gap-x-8 gap-y-3">
                    {ROLE_TEAMS.map((r) => (
                      <span key={r.id} className="flex min-h-[44px] items-center gap-3">
                        <Checkbox
                          id={"up-" + r.id}
                          checked={picked.includes(r.id)}
                          onChange={(e) =>
                            setPicked(
                              e.target.checked
                                ? [...picked, r.id]
                                : picked.filter((x) => x !== r.id),
                            )
                          }
                        />
                        <Label htmlFor={"up-" + r.id} className="text-sm">
                          {r.name}
                        </Label>
                      </span>
                    ))}
                  </div>
                  <p className="text-xs" style={{ color: muted }}>
                    Leave all of these clear and only admins can retrieve from the file.
                  </p>
                </fieldset>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="submit"
                    className="min-h-[44px] px-5 text-sm font-medium"
                    style={{
                      backgroundColor: brand.accentColor,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    <Icons.Upload size={15} aria-hidden="true" /> Upload and queue
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-[44px] px-4 text-sm"
                    style={{ color: muted }}
                    onClick={() => {
                      setOpen(false);
                      setErrors({});
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl" style={{ fontFamily: brand.fontHeading }}>
              Library
              <span className="ml-3 text-sm" style={{ color: muted }}>
                {docs.length} documents
              </span>
            </h2>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Icons.Search size={15} aria-hidden="true" style={{ color: muted }} />
              <Label htmlFor="doc-search" className="sr-only">
                Search documents by name, file or uploader
              </Label>
              <Input
                id="doc-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, file or uploader"
                className="min-h-[44px] w-full border sm:w-72"
                style={{
                  borderColor: line,
                  backgroundColor: "transparent",
                  color: brand.primaryColor,
                  borderRadius: brand.radius,
                }}
              />
            </div>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by processing status"
          >
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                className="min-h-[40px] border px-4 text-xs tracking-wide transition-colors duration-150"
                style={{ ...chip(filter === f.key), borderRadius: brand.radius }}
              >
                {f.label}
                <span className="ml-2 opacity-70">
                  {f.key === "all" ? docs.length : count(f.key)}
                </span>
              </button>
            ))}
          </div>

          <div
            className="overflow-x-auto border"
            style={{ borderColor: line, backgroundColor: panel, borderRadius: brand.radius }}
          >
            {loading ? (
              <ul
                className="divide-y"
                style={{ borderColor: line }}
                aria-busy="true"
                aria-label="Loading documents"
              >
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} className="flex items-center gap-6 px-6 py-5">
                    <div
                      className="vel-live h-4 flex-1 rounded"
                      style={{ backgroundColor: line }}
                    />
                    <div className="vel-live h-4 w-28 rounded" style={{ backgroundColor: line }} />
                    <div className="vel-live h-4 w-20 rounded" style={{ backgroundColor: line }} />
                  </li>
                ))}
              </ul>
            ) : shown.length === 0 ? (
              <div className="px-6 py-12">
                {docs.length === 0 ? (
                  <Empty
                    title="Nothing to answer from yet"
                    description="Upload a procedure, manual or safety sheet. Once it is chunked and embedded, staff can ask about it and every answer will cite it."
                    action={
                      <Button
                        className="min-h-[44px] px-5 text-sm"
                        style={{
                          backgroundColor: brand.accentColor,
                          color: brand.backgroundColor,
                          borderRadius: brand.radius,
                        }}
                        onClick={() => setOpen(true)}
                      >
                        Upload document
                      </Button>
                    }
                  />
                ) : (
                  <Empty
                    title="No documents match"
                    description={
                      'Nothing in the library matches "' +
                      query +
                      '" under that status. Try the file name, or widen the status filter.'
                    }
                    action={
                      <Button
                        variant="secondary"
                        className="min-h-[44px] border px-4 text-sm"
                        style={{
                          borderColor: line,
                          backgroundColor: "transparent",
                          color: brand.primaryColor,
                          borderRadius: brand.radius,
                        }}
                        onClick={() => {
                          setQuery("");
                          setFilter("all");
                        }}
                      >
                        Clear search and filter
                      </Button>
                    }
                  />
                )}
              </div>
            ) : (
              <Table className="w-full text-sm">
                <THead>
                  <TR style={{ borderColor: line }}>
                    <TH
                      className="px-6 py-4 text-left text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      Document
                    </TH>
                    <TH
                      className="px-6 py-4 text-left text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      Roles and teams
                    </TH>
                    <TH
                      className="px-6 py-4 text-left text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      Status
                    </TH>
                    <TH
                      className="px-6 py-4 text-left text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      Uploaded
                    </TH>
                    <TH
                      className="px-6 py-4 text-right text-xs uppercase tracking-[0.14em]"
                      style={{ color: muted }}
                    >
                      Actions
                    </TH>
                  </TR>
                </THead>
                <TBody>
                  {shown.map((d) => {
                    const s = STATUS[d.status];
                    const Icon = s.Icon;
                    return (
                      <React.Fragment key={d.id}>
                        <TR className={d.fresh ? "vel-in" : ""} style={{ borderColor: line }}>
                          <TD className="px-6 py-5 align-top">
                            <span
                              className="block text-[15px]"
                              style={{ fontFamily: brand.fontHeading }}
                            >
                              {d.name}
                            </span>
                            <span className="mt-1 block text-xs" style={{ color: muted }}>
                              {d.original_filename} · {d.file_type} · v{d.version}
                              {d.chunks ? " · " + d.chunks + " chunks" : ""}
                            </span>
                            {d.status === "failed" && d.error_message ? (
                              <span
                                className="mt-2 block max-w-md text-xs leading-relaxed"
                                style={{ color: FAIL_TINT }}
                              >
                                {d.error_message}
                              </span>
                            ) : null}
                          </TD>
                          <TD className="px-6 py-5 align-top">
                            {d.tags.length ? (
                              <span className="flex flex-wrap gap-2">
                                {d.tags.map((t) => (
                                  <Badge
                                    key={t}
                                    className="border px-2 py-1 text-[11px]"
                                    style={{
                                      borderColor: line,
                                      backgroundColor: "transparent",
                                      color: brand.primaryColor,
                                      borderRadius: brand.radius,
                                    }}
                                  >
                                    {tagName(t)}
                                  </Badge>
                                ))}
                              </span>
                            ) : (
                              <span
                                className="flex items-center gap-2 text-xs"
                                style={{ color: FAIL_TINT }}
                              >
                                <Icons.AlertCircle size={14} aria-hidden="true" /> Not tagged,
                                admins only
                              </span>
                            )}
                          </TD>
                          <TD className="px-6 py-5 align-top">
                            <span
                              className="inline-flex items-center gap-2 border px-2.5 py-1 text-xs"
                              style={{
                                borderColor: s.tint,
                                color: s.tint,
                                borderRadius: brand.radius,
                              }}
                            >
                              <Icon
                                size={13}
                                aria-hidden="true"
                                className={d.status === "processing" ? "vel-live" : ""}
                              />{" "}
                              {s.label}
                            </span>
                          </TD>
                          <TD className="px-6 py-5 align-top text-xs" style={{ color: muted }}>
                            {d.upload_date}
                            <span className="mt-1 block">{d.uploaded_by}</span>
                          </TD>
                          <TD className="px-6 py-5 align-top">
                            <span className="flex justify-end gap-1">
                              {d.status === "failed" ? (
                                <Button
                                  variant="ghost"
                                  className="min-h-[40px] px-3 text-xs"
                                  style={{ color: brand.accentColor }}
                                  onClick={() => retry(d)}
                                >
                                  Retry
                                </Button>
                              ) : null}
                              <Button
                                variant="ghost"
                                className="min-h-[40px] px-3 text-xs"
                                style={{ color: brand.primaryColor }}
                                aria-expanded={editing === d.id}
                                onClick={() => {
                                  setConfirming(null);
                                  setEditing(editing === d.id ? null : d.id);
                                }}
                              >
                                <Icons.Edit size={14} aria-hidden="true" /> Edit
                              </Button>
                              <Button
                                variant="ghost"
                                className="min-h-[40px] px-3 text-xs"
                                style={{ color: muted }}
                                onClick={() => {
                                  setEditing(null);
                                  setConfirming(d.id);
                                }}
                              >
                                <Icons.Trash size={14} aria-hidden="true" /> Delete
                              </Button>
                            </span>
                          </TD>
                        </TR>

                        {confirming === d.id ? (
                          <TR className="vel-in" style={{ borderColor: line }}>
                            <TD colSpan={5} className="px-6 py-5">
                              <div
                                role="alertdialog"
                                aria-label={"Confirm deleting " + d.name}
                                className="flex flex-wrap items-center justify-between gap-4 border-l-2 pl-4"
                                style={{ borderColor: FAIL_TINT }}
                              >
                                <p className="max-w-xl text-sm leading-relaxed">
                                  Delete{" "}
                                  <span style={{ fontFamily: brand.fontHeading }}>{d.name}</span>?
                                  Its {d.chunks || 0} indexed chunks leave the index straight away
                                  and no future answer can cite it.
                                </p>
                                <span className="flex gap-2">
                                  <Button
                                    variant="secondary"
                                    className="min-h-[40px] border px-4 text-xs"
                                    style={{
                                      borderColor: line,
                                      backgroundColor: "transparent",
                                      color: brand.primaryColor,
                                      borderRadius: brand.radius,
                                    }}
                                    onClick={() => setConfirming(null)}
                                  >
                                    Keep it
                                  </Button>
                                  <Button
                                    className="min-h-[40px] px-4 text-xs"
                                    style={{
                                      backgroundColor: FAIL_TINT,
                                      color: brand.backgroundColor,
                                      borderRadius: brand.radius,
                                    }}
                                    onClick={() => remove(d)}
                                  >
                                    Delete document
                                  </Button>
                                </span>
                              </div>
                            </TD>
                          </TR>
                        ) : null}

                        {editing === d.id ? (
                          <TR className="vel-in" style={{ borderColor: line }}>
                            <TD colSpan={5} className="px-6 py-6">
                              <div className="max-w-xl space-y-4">
                                <h3 className="text-base" style={{ fontFamily: brand.fontHeading }}>
                                  Name and access for {d.name}
                                </h3>
                                <DataForm
                                  fields={[
                                    { key: "name", label: "Document name", required: true },
                                  ].concat(
                                    ROLE_TEAMS.map((r) => ({
                                      key: r.id,
                                      label: r.name,
                                      type: "checkbox",
                                    })),
                                  )}
                                  defaultValues={ROLE_TEAMS.reduce(
                                    (acc, r) => {
                                      acc[r.id] = d.tags.includes(r.id);
                                      return acc;
                                    },
                                    { name: d.name },
                                  )}
                                  submitLabel="Save changes"
                                  successMessage="Saved. The next question uses this name and these tags."
                                  onSubmit={(values) => saveEdit(d, values)}
                                />
                                <Button
                                  variant="ghost"
                                  className="min-h-[40px] px-3 text-xs"
                                  style={{ color: muted }}
                                  onClick={() => setEditing(null)}
                                >
                                  <Icons.X size={14} aria-hidden="true" /> Close without saving
                                </Button>
                              </div>
                            </TD>
                          </TR>
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </TBody>
              </Table>
            )}
          </div>

          <Separator className="opacity-20" />
          <p className="text-xs leading-relaxed" style={{ color: muted }}>
            Files live in Amazon S3. Chunking and embedding run on the background queue, so you can
            leave this page while a document processes.
          </p>
        </section>
      </div>
    </div>
  );
}
