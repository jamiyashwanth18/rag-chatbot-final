// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataTable } from "@/blocks";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Button, Badge, Empty } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Check, FileText, Clock, CheckCircle } = Icons;

const MY_TEAMS = ["Field Operations", "Safety and Compliance"];

const DOCS = [
  {
    id: "doc-101",
    name: "Lockout/tagout procedure, LV switchgear",
    original_filename: "loto-procedure-rev3.pdf",
    file_type: "PDF",
    team: "Safety and Compliance",
    status: "Ready",
    version: 3,
    upload_date: "8 Dec 2026",
    uploaded_by: "Marta Olsen",
    chunks: 42,
    sections: [
      { ref: "2.1", title: "Isolation points for LV switchgear" },
      { ref: "4.3", title: "Applying and recording personal locks" },
      { ref: "9.2", title: "Removing a lock when the owner is off site" },
    ],
  },
  {
    id: "doc-102",
    name: "Confined space entry permit guide",
    original_filename: "confined-space-entry.pdf",
    file_type: "PDF",
    team: "Safety and Compliance",
    status: "Ready",
    version: 1,
    upload_date: "2 Dec 2026",
    uploaded_by: "Marta Olsen",
    chunks: 18,
    sections: [
      { ref: "1.4", title: "Who may sign a permit" },
      { ref: "3.0", title: "Atmospheric testing before entry" },
      { ref: "5.1", title: "Standby person duties" },
    ],
  },
  {
    id: "doc-103",
    name: "Hydrant flow test field manual",
    original_filename: "hydrant-flow-test.docx",
    file_type: "Word",
    team: "Field Operations",
    status: "Ready",
    version: 2,
    upload_date: "27 Nov 2026",
    uploaded_by: "Dev Patel",
    chunks: 65,
    sections: [
      { ref: "6.2", title: "Pitot gauge readings and correction" },
      { ref: "7.5", title: "Recording residual pressure" },
      { ref: "11.0", title: "Reporting a failed hydrant" },
    ],
  },
  {
    id: "doc-104",
    name: "Winter standby and callout rules",
    original_filename: "winter-standby-2026.txt",
    file_type: "Text",
    team: "Field Operations",
    status: "Indexing",
    version: 4,
    upload_date: "9 Dec 2026",
    uploaded_by: "Dev Patel",
    chunks: 0,
    sections: [],
  },
  {
    id: "doc-105",
    name: "Van stock and parts catalogue, Q4",
    original_filename: "van-stock-q4.pdf",
    file_type: "PDF",
    team: "Field Operations",
    status: "Ready",
    version: 6,
    upload_date: "21 Nov 2026",
    uploaded_by: "Rosa Jimenez",
    chunks: 120,
    sections: [
      { ref: "A.2", title: "Compression fittings, 15 mm to 28 mm" },
      { ref: "C.7", title: "Restricted items needing a store request" },
    ],
  },
  {
    id: "doc-106",
    name: "Incident reporting, the first 24 hours",
    original_filename: "incident-first-24h.docx",
    file_type: "Word",
    team: "Safety and Compliance",
    status: "Ready",
    version: 2,
    upload_date: "14 Nov 2026",
    uploaded_by: "Marta Olsen",
    chunks: 11,
    sections: [
      { ref: "1.1", title: "What counts as a reportable incident" },
      { ref: "2.3", title: "Who to call out of hours" },
    ],
  },
  {
    id: "doc-107",
    name: "Gas leak response flowchart",
    original_filename: "gas-leak-response.pdf",
    file_type: "PDF",
    team: "Safety and Compliance",
    status: "Ready",
    version: 5,
    upload_date: "5 Dec 2026",
    uploaded_by: "Alan Whitcombe",
    chunks: 9,
    sections: [
      { ref: "Step 3", title: "Evacuation distance by pipe diameter" },
      { ref: "Step 6", title: "Handover to the emergency crew" },
    ],
  },
];

const ARRIVED = {
  id: "doc-108",
  name: "Fleet fuel card policy",
  original_filename: "fleet-fuel-card-policy.txt",
  file_type: "Text",
  team: "Field Operations",
  status: "Queued",
  version: 1,
  upload_date: "10 Dec 2026",
  uploaded_by: "Rosa Jimenez",
  chunks: 0,
  sections: [],
};

const COLUMNS = [
  { key: "name", label: "Document" },
  { key: "team", label: "Tagged to" },
  { key: "file_type", label: "Format" },
  { key: "status", label: "Status" },
  { key: "upload_date", label: "Added" },
];

export default function Screen() {
  const navigate = useNavigate();
  const [docs, setDocs] = React.useState(DOCS);
  const [selectedId, setSelectedId] = React.useState("doc-101");
  const [tableState, setTableState] = React.useState("ready");
  const [syncedAt, setSyncedAt] = React.useState("14:32");
  const [stale, setStale] = React.useState(true);
  const [arrivedNote, setArrivedNote] = React.useState(false);
  const timer = React.useRef(null);

  React.useEffect(function () {
    return function () {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const ink = brand.primaryColor;
  const muted = brand.neutralColor;
  const accent = brand.accentColor;
  const hairline = "rgba(233,237,233,0.11)";
  const panel = {
    backgroundColor: "rgba(233,237,233,0.03)",
    border: "1px solid " + hairline,
    borderRadius: brand.radius,
  };
  const focus =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

  const refresh = function () {
    if (tableState === "loading") return;
    setTableState("loading");
    timer.current = setTimeout(function () {
      setDocs(function (list) {
        return list.some(function (d) {
          return d.id === ARRIVED.id;
        })
          ? list
          : [ARRIVED].concat(list);
      });
      setSyncedAt("14:41");
      setStale(false);
      setArrivedNote(true);
      setTableState("ready");
    }, 900);
  };

  const selected = docs.find(function (d) {
    return d.id === selectedId;
  });
  const readyCount = docs.filter(function (d) {
    return d.status === "Ready";
  }).length;
  const sectionCount = docs.reduce(function (n, d) {
    return n + d.chunks;
  }, 0);

  const label = "text-[11px] uppercase tracking-[0.14em]";

  return (
    <div
      className="min-h-full px-6 py-8 lg:px-10"
      style={{ fontFamily: brand.fontBody, color: ink }}
    >
      <style>
        {"@keyframes velvetRise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}" +
          ".velvet-rise{animation:velvetRise .28s ease-out both}" +
          "@media (prefers-reduced-motion:reduce){.velvet-rise{animation:none}}"}
      </style>

      <header className="mx-auto max-w-6xl">
        <p className={label} style={{ color: accent }}>
          Grounded sources
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h1
              className="text-[34px] leading-tight"
              style={{ fontFamily: brand.fontHeading, color: ink }}
            >
              Document library
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed" style={{ color: muted }}>
              Everything the assistant is allowed to answer from for you. Nothing
              outside this list is quoted, cited or used.
            </p>
          </div>
          <Button
            className={focus + " h-11 px-5 text-[15px] font-medium"}
            style={{
              backgroundColor: accent,
              color: brand.backgroundColor,
              borderRadius: brand.radius,
              outlineColor: accent,
            }}
            onClick={function () {
              navigate("chat");
            }}
          >
            Ask the assistant
          </Button>
        </div>

        <div
          className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3"
          style={panel}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={label} style={{ color: muted }}>
              Your teams
            </span>
            {MY_TEAMS.map(function (t) {
              return (
                <Badge
                  key={t}
                  className="text-[12px]"
                  style={{
                    backgroundColor: "rgba(143,174,139,0.12)",
                    color: accent,
                    border: "1px solid rgba(143,174,139,0.3)",
                    borderRadius: brand.radius,
                  }}
                >
                  {t}
                </Badge>
              );
            })}
          </div>
          <div className="ml-auto flex items-center gap-3 text-[13px]">
            <Clock size={14} aria-hidden="true" style={{ color: muted }} />
            <span style={{ color: muted }}>
              {stale
                ? "Synced " + syncedAt + ". Uploads since then are not listed yet."
                : "Synced " + syncedAt + ", up to date."}
            </span>
            <Button
              variant="ghost"
              className={focus + " h-11 px-3 text-[13px]"}
              style={{ color: ink, outlineColor: accent, borderRadius: brand.radius }}
              onClick={refresh}
            >
              {tableState === "loading" ? "Checking." : "Check for new documents"}
            </Button>
          </div>
        </div>
        {arrivedNote ? (
          <p
            className="velvet-rise mt-3 flex items-center gap-2 text-[13px]"
            role="status"
            style={{ color: accent }}
          >
            <CheckCircle size={14} aria-hidden="true" />
            Fleet fuel card policy was added by Rosa Jimenez. It is queued for
            indexing and cannot be cited yet.
          </p>
        ) : null}
      </header>

      <div className="mx-auto mt-8 grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="library-heading">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="library-heading"
              className="text-[20px]"
              style={{ fontFamily: brand.fontHeading }}
            >
              Available to you
            </h2>
            <p
              className="text-[13px]"
              style={{ color: muted, fontVariantNumeric: "tabular-nums" }}
            >
              {readyCount} searchable of {docs.length}, {sectionCount} sections
              indexed
            </p>
          </div>
          <div className="mt-4" style={panel}>
            <DataTable
              columns={COLUMNS}
              rows={docs}
              searchKeys={["name", "original_filename", "uploaded_by"]}
              filterKey="team"
              pageSize={8}
              state={tableState}
              emptyText="No document in your teams matches that. Try the title, the file name or the person who added it."
              onRowClick={function (r) {
                setSelectedId(r.id);
              }}
            />
          </div>
          <p className="mt-4 text-[13px] leading-relaxed" style={{ color: muted }}>
            Documents tagged only to teams you are not in never appear here, and the
            assistant will not quote them. To widen your access, ask your
            administrator to add you to the team.
          </p>
        </section>

        <aside aria-labelledby="detail-heading">
          <h2
            id="detail-heading"
            className="text-[20px]"
            style={{ fontFamily: brand.fontHeading }}
          >
            Document details
          </h2>
          <div className="mt-4">
            {selected ? (
              <div key={selected.id} className="velvet-rise p-5" style={panel}>
                <div className="flex items-start gap-3">
                  <FileText
                    size={18}
                    aria-hidden="true"
                    style={{ color: accent, marginTop: 2 }}
                  />
                  <div>
                    <h3
                      className="text-[18px] leading-snug"
                      style={{ fontFamily: brand.fontHeading }}
                    >
                      {selected.name}
                    </h3>
                    <p className="mt-1 text-[13px]" style={{ color: muted }}>
                      {selected.original_filename}
                    </p>
                  </div>
                </div>

                <div className="my-5" style={{ borderTop: "1px solid " + hairline }} />

                <dl
                  className="grid grid-cols-2 gap-y-4 text-[14px]"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  <div>
                    <dt className={label} style={{ color: muted }}>
                      Status
                    </dt>
                    <dd className="mt-1 flex items-center gap-2">
                      {selected.status === "Ready" ? (
                        <Check size={14} aria-hidden="true" style={{ color: accent }} />
                      ) : (
                        <Clock size={14} aria-hidden="true" style={{ color: muted }} />
                      )}
                      {selected.status}
                    </dd>
                  </div>
                  <div>
                    <dt className={label} style={{ color: muted }}>
                      Version
                    </dt>
                    <dd className="mt-1">v{selected.version}</dd>
                  </div>
                  <div>
                    <dt className={label} style={{ color: muted }}>
                      Added
                    </dt>
                    <dd className="mt-1">{selected.upload_date}</dd>
                  </div>
                  <div>
                    <dt className={label} style={{ color: muted }}>
                      Added by
                    </dt>
                    <dd className="mt-1">{selected.uploaded_by}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className={label} style={{ color: muted }}>
                      Tagged to
                    </dt>
                    <dd className="mt-1">{selected.team}</dd>
                  </div>
                </dl>

                <div className="my-5" style={{ borderTop: "1px solid " + hairline }} />

                <h4 className={label} style={{ color: muted }}>
                  Sections the assistant can cite
                </h4>
                {selected.sections.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {selected.sections.map(function (s) {
                      return (
                        <li key={s.ref} className="flex gap-3 text-[14px] leading-snug">
                          <span
                            className="shrink-0"
                            style={{ color: accent, fontVariantNumeric: "tabular-nums" }}
                          >
                            &sect; {s.ref}
                          </span>
                          <span>{s.title}</span>
                        </li>
                      );
                    })}
                    <li className="text-[13px]" style={{ color: muted }}>
                      and {selected.chunks - selected.sections.length} more sections
                      indexed.
                    </li>
                  </ul>
                ) : (
                  <p className="mt-3 text-[14px] leading-relaxed" style={{ color: muted }}>
                    Still being prepared. Answers will not draw on this document until
                    indexing finishes, usually within a few minutes of upload.
                  </p>
                )}

                <Button
                  className={focus + " mt-6 h-11 w-full text-[15px] font-medium"}
                  disabled={selected.status !== "Ready"}
                  style={
                    selected.status === "Ready"
                      ? {
                          backgroundColor: "transparent",
                          color: ink,
                          border: "1px solid " + accent,
                          borderRadius: brand.radius,
                          outlineColor: accent,
                        }
                      : {
                          backgroundColor: "transparent",
                          color: muted,
                          border: "1px solid " + hairline,
                          borderRadius: brand.radius,
                          opacity: 0.7,
                          cursor: "not-allowed",
                        }
                  }
                  onClick={function () {
                    if (selected.status === "Ready") navigate("chat");
                  }}
                >
                  Ask about this document
                </Button>
              </div>
            ) : (
              <Empty
                title="Nothing selected"
                description="Pick a document from the list to see its version, who added it and the sections the assistant can cite."
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
