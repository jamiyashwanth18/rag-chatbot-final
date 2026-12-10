// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataTable } from "@/blocks";

const { Button, Table, Avatar, Tabs, Stat, Empty } = UI;

const { X, User, FileText, Clock, AlertCircle } = Icons;

const PANEL = {
  backgroundColor: "rgba(255,255,255,0.035)",
  border: "1px solid rgba(255,255,255,0.10)",
  borderRadius: brand.radius,
};

const HAIRLINE = "rgba(255,255,255,0.10)";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "d7", label: "Last 7 days" },
  { key: "d30", label: "Last 30 days" },
];

const COLUMNS = [
  { key: "time", label: "Recorded" },
  { key: "user", label: "User" },
  { key: "question", label: "Question" },
  { key: "team", label: "Team" },
  { key: "sources", label: "Sources cited" },
];

const ENTRIES = [
  {
    id: "AL-4821",
    days: 0,
    time: "10 Dec, 14:22",
    stamp: "10 December 2026, 14:22 GMT",
    user: "Marcus Oyelaran",
    team: "Field Operations",
    question: "What PPE is required to enter a live substation bay?",
    answer:
      "Arc-rated coveralls (minimum 12 cal/cm2), insulating gloves class 2 with leather overgloves, and a face shield with balaclava. A second competent person must witness entry and remain outside the bay.",
    sources: [
      { doc: "Substation Access Procedure v4", section: "3.2 Entry controls" },
      { doc: "HSE PPE Matrix 2026", section: "Table 2, High voltage" },
    ],
  },
  {
    id: "AL-4820",
    days: 0,
    time: "10 Dec, 13:58",
    stamp: "10 December 2026, 13:58 GMT",
    user: "Priya Raghunathan",
    team: "Compliance",
    question: "Which forms are countersigned before confined space entry?",
    answer:
      "Form CS-1 (entry permit) and Form CS-4 (gas test record) are both countersigned by the authorised person before the entry window opens.",
    sources: [{ doc: "Confined Space Permit Handbook", section: "Part B, Sign-off" }],
  },
  {
    id: "AL-4819",
    days: 0,
    time: "10 Dec, 11:04",
    stamp: "10 December 2026, 11:04 GMT",
    user: "Dermot Lynch",
    team: "Field Operations",
    question: "How long is a lockout tag valid after shift handover?",
    answer:
      "A lockout tag carries over one handover only. The incoming authorised person re-signs the tag within 30 minutes of taking the isolation, otherwise the isolation is re-applied from scratch.",
    sources: [
      { doc: "Isolation and Lockout Standard", section: "6.1 Handover" },
      {
        doc: "Depot Shift Handover Guide (2025)",
        section: "Section 4",
        note: "Removed from the library on 4 Dec. The citation shows the version used at the time.",
      },
    ],
  },
  {
    id: "AL-4817",
    days: 0,
    time: "10 Dec, 09:36",
    stamp: "10 December 2026, 09:36 GMT",
    user: "Hannah Bergstrom",
    team: "Field Operations",
    question: "Can the 11kV test set be used in rain?",
    answer:
      "No answer was returned. Nothing in the documents available to this user covered the question, so the chatbot said it could not find an answer rather than giving one.",
    sources: [],
  },
  {
    id: "AL-4812",
    days: 1,
    time: "9 Dec, 17:12",
    stamp: "9 December 2026, 17:12 GMT",
    user: "Tomas Ferreira",
    team: "Maintenance",
    question: "Torque spec for GV-220 flange bolts?",
    answer:
      "Tighten to 185 Nm in a star pattern over three passes at 60, 85 and 100 percent of final torque. Re-check after the first heat cycle.",
    sources: [
      { doc: "GV-220 Valve Manual", section: "5.4 Fasteners" },
      { doc: "Mechanical Torque Tables", section: "M20, grade 8.8" },
      { doc: "Maintenance Bulletin MB-114", section: "Revision note" },
    ],
  },
  {
    id: "AL-4809",
    days: 1,
    time: "9 Dec, 15:40",
    stamp: "9 December 2026, 15:40 GMT",
    user: "Priya Raghunathan",
    team: "Compliance",
    question: "Summarise the changes in the 2026 waste transfer policy",
    answer:
      "Transfer notes move from quarterly to per-consignment, and the carrier licence number is recorded on the note itself. Retention of notes rises from two to three years.",
    sources: [
      { doc: "Waste Transfer Policy 2026", section: "Change log" },
      { doc: "Waste Transfer Policy 2024", section: "4.2 Records" },
    ],
  },
  {
    id: "AL-4803",
    days: 2,
    time: "8 Dec, 08:21",
    stamp: "8 December 2026, 08:21 GMT",
    user: "Aoife Brennan",
    team: "Control Room",
    question: "Overnight escalation contact for a Category 2 gas release",
    answer:
      "Call the duty network controller on the on-call rota, then notify the regional incident officer within 20 minutes. The regulator notification is made by the incident officer, not the control room.",
    sources: [{ doc: "Gas Release Response Plan", section: "Annex C, Out of hours" }],
  },
  {
    id: "AL-4798",
    days: 2,
    time: "8 Dec, 16:55",
    stamp: "8 December 2026, 16:55 GMT",
    user: "Marcus Oyelaran",
    team: "Field Operations",
    question: "Where is the nearest spill kit at Ardmore depot?",
    answer:
      "Two kits at Ardmore: one by the fuel bay roller door, one inside the workshop beside the first aid station. Both are checked weekly.",
    sources: [{ doc: "Ardmore Depot Site Plan", section: "Sheet 2, Emergency equipment" }],
  },
];

const LIVE_ENTRY = {
  id: "AL-4823",
  days: 0,
  time: "10 Dec, 14:31",
  stamp: "10 December 2026, 14:31 GMT",
  user: "Dermot Lynch",
  team: "Field Operations",
  question: "Is a hot work permit needed for battery terminal cleaning?",
  answer:
    "Not for brush cleaning of terminals. A hot work permit is required only if a grinder, torch or heat gun is used within three metres of the cell bank.",
  sources: [
    { doc: "Hot Work Permit Standard", section: "2.3 Exclusions" },
    { doc: "Battery Room Safe Systems", section: "Cleaning" },
  ],
};

export default function Screen() {
  const navigate = useNavigate();
  const [range, setRange] = React.useState("d7");
  const [entries, setEntries] = React.useState(ENTRIES);
  const [status, setStatus] = React.useState("ready");
  const [selectedId, setSelectedId] = React.useState("AL-4821");
  const [synced, setSynced] = React.useState("14:24");
  const attempt = React.useRef(0);
  const timer = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const refresh = () => {
    if (status === "loading") return;
    setStatus("loading");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      attempt.current += 1;
      if (attempt.current === 2) {
        setStatus("error");
        return;
      }
      setEntries((prev) =>
        prev.some((e) => e.id === LIVE_ENTRY.id) ? prev : [LIVE_ENTRY, ...prev],
      );
      setSynced(attempt.current === 1 ? "14:31" : "14:36");
      setStatus("ready");
    }, 800);
  };

  const visible = entries.filter((e) =>
    range === "today" ? e.days === 0 : range === "d7" ? e.days < 7 : true,
  );
  const rows = visible.map((e) => ({
    id: e.id,
    time: e.time,
    user: e.user,
    question: e.question,
    team: e.team,
    sources:
      e.sources.length === 0
        ? "No sources"
        : e.sources.length + (e.sources.length === 1 ? " source" : " sources"),
  }));
  const selected = entries.find((e) => e.id === selectedId) || null;

  const muted = { color: brand.neutralColor };
  const labelCls = "text-[11px] uppercase tracking-[0.14em]";

  return (
    <div
      className="min-h-full p-6 sm:p-8"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{`
        @keyframes velvetRise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .velvet-rise { animation: velvetRise 220ms ease-out both; }
        .velvet-focus:focus-visible { outline: 2px solid ${brand.accentColor}; outline-offset: 2px; border-radius: ${brand.radius}; }
        @media (prefers-reduced-motion: reduce) { .velvet-rise { animation: none; } }
      `}</style>

      <div className="mx-auto max-w-[1180px]" style={{ fontVariantNumeric: "tabular-nums" }}>
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-[32px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
              Audit log
            </h1>
            <div className="mt-3 h-px w-16" style={{ backgroundColor: brand.accentColor }} />
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed" style={muted}>
              Every question put to the chatbot, the answer it returned and the documents it cited.
              Newest first.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-[13px]" style={muted}>
              {status === "error"
                ? "Stream paused. Last synced " + synced
                : "Synced " + synced + " GMT"}
            </p>
            <Button
              type="button"
              onClick={refresh}
              disabled={status === "loading"}
              className="velvet-focus min-h-[44px] px-5 text-[14px] font-medium transition-opacity duration-150"
              style={{
                backgroundColor: brand.accentColor,
                color: brand.backgroundColor,
                borderRadius: brand.radius,
                opacity: status === "loading" ? 0.6 : 1,
              }}
            >
              {status === "loading" ? "Reading the log…" : "Refresh log"}
            </Button>
          </div>
        </header>

        <section
          aria-label="Log summary"
          className="mt-8 grid gap-px sm:grid-cols-3"
          style={{ ...PANEL, overflow: "hidden" }}
        >
          <Stat
            label="Queries logged today"
            value="38"
            hint="4 returned no source"
            className="p-5"
          />
          <Stat
            label="People who asked this week"
            value="46"
            hint="Across 6 role teams"
            className="p-5 sm:border-l"
            style={undefined}
          />
          <Stat
            label="Most cited document"
            value="Substation Access Procedure v4"
            hint="31 citations this week"
            className="p-5 sm:border-l"
          />
        </section>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section aria-label="Recorded query activity">
            <h2 className="sr-only">Recorded query activity</h2>
            <Tabs tabs={RANGES} active={range} onChange={setRange} className="mb-5" />

            {status === "error" ? (
              <div
                className="mb-5 p-5 velvet-rise"
                style={{ ...PANEL, borderLeft: "2px solid " + brand.accentColor }}
              >
                <div className="flex items-start gap-3">
                  <AlertCircle
                    size={16}
                    aria-hidden="true"
                    style={{ color: brand.accentColor, marginTop: 2 }}
                  />
                  <div>
                    <p className="text-[15px] font-medium">The audit store did not answer</p>
                    <p className="mt-1 text-[14px] leading-relaxed" style={muted}>
                      The read timed out after 10 seconds. Your range and search are still set. Try
                      once more, and if it holds, check the queue workers.
                    </p>
                    <Button
                      type="button"
                      onClick={refresh}
                      className="velvet-focus mt-4 min-h-[44px] px-4 text-[14px]"
                      style={{
                        backgroundColor: "transparent",
                        color: brand.primaryColor,
                        border: "1px solid " + HAIRLINE,
                        borderRadius: brand.radius,
                      }}
                    >
                      Try the read again
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            <DataTable
              columns={COLUMNS}
              rows={rows}
              searchKeys={["question", "user"]}
              filterKey="team"
              pageSize={8}
              state={
                status === "loading"
                  ? "loading"
                  : status === "error"
                    ? "error"
                    : rows.length
                      ? "ready"
                      : "empty"
              }
              emptyText="No questions were recorded in this range. Widen the range or clear the search."
              onRowClick={(r) => setSelectedId(r.id)}
            />

            <div className="mt-6 flex items-start gap-3 p-4" style={{ ...PANEL }}>
              <Clock
                size={15}
                aria-hidden="true"
                style={{ color: brand.neutralColor, marginTop: 2 }}
              />
              <p className="text-[13px] leading-relaxed" style={muted}>
                Entries are kept for 30 days as an interim setting. The operating jurisdiction and
                its retention and reporting rules are still to be confirmed, so nothing is purged
                before that is settled.
              </p>
            </div>
          </section>

          <aside aria-label="Entry detail" className="lg:sticky lg:top-6">
            {selected ? (
              <div key={selected.id} className="velvet-rise" style={PANEL}>
                <div
                  className="flex items-start justify-between gap-4 p-5"
                  style={{ borderBottom: "1px solid " + HAIRLINE }}
                >
                  <div>
                    <p className={labelCls} style={muted}>
                      Audit entry
                    </p>
                    <p
                      className="mt-1 text-[18px]"
                      style={{ color: brand.accentColor, fontFamily: brand.fontHeading }}
                    >
                      {selected.id}
                    </p>
                  </div>
                  <Button
                    type="button"
                    aria-label="Close entry detail"
                    onClick={() => setSelectedId(null)}
                    className="velvet-focus flex h-11 w-11 items-center justify-center"
                    style={{
                      backgroundColor: "transparent",
                      color: brand.neutralColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </Button>
                </div>

                <div className="space-y-5 p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={selected.user} />
                    <div>
                      <p className="text-[14px] font-medium">{selected.user}</p>
                      <p className="text-[13px]" style={muted}>
                        {selected.team}
                      </p>
                    </div>
                  </div>
                  <p className="text-[13px]" style={muted}>
                    {selected.stamp}
                  </p>

                  <div>
                    <h3 className={labelCls + " mb-2"} style={muted}>
                      Question asked
                    </h3>
                    <p
                      className="text-[17px] leading-snug"
                      style={{ fontFamily: brand.fontHeading }}
                    >
                      {selected.question}
                    </p>
                  </div>

                  <div>
                    <h3 className={labelCls + " mb-2"} style={muted}>
                      Answer returned
                    </h3>
                    <p
                      className="text-[14px] leading-relaxed"
                      style={{ color: brand.primaryColor, opacity: 0.88 }}
                    >
                      {selected.answer}
                    </p>
                  </div>

                  <div>
                    <h3 className={labelCls + " mb-3"} style={muted}>
                      Sources cited
                    </h3>
                    {selected.sources.length === 0 ? (
                      <div
                        className="flex items-start gap-2 p-3"
                        style={{ border: "1px solid " + HAIRLINE, borderRadius: brand.radius }}
                      >
                        <AlertCircle
                          size={15}
                          aria-hidden="true"
                          style={{ color: brand.neutralColor, marginTop: 2 }}
                        />
                        <p className="text-[13px] leading-relaxed" style={muted}>
                          No sources. Retrieval found nothing in this user's permitted documents,
                          and the answer said so.
                        </p>
                      </div>
                    ) : (
                      <ol className="space-y-3">
                        {selected.sources.map((s, i) => (
                          <li
                            key={s.doc}
                            className="pl-3"
                            style={{ borderLeft: "1px solid " + brand.accentColor }}
                          >
                            <div className="flex gap-2">
                              <span className="text-[12px]" style={{ color: brand.accentColor }}>
                                {i + 1}
                              </span>
                              <div>
                                <p className="text-[14px] leading-snug">{s.doc}</p>
                                <p className="text-[13px]" style={muted}>
                                  {s.section}
                                </p>
                                {s.note ? (
                                  <p
                                    className="mt-1 text-[12px] leading-relaxed"
                                    style={{ color: brand.neutralColor }}
                                  >
                                    {s.note}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>

                <div className="p-5" style={{ borderTop: "1px solid " + HAIRLINE }}>
                  <Button
                    type="button"
                    onClick={() => navigate("admin-documents")}
                    className="velvet-focus min-h-[44px] w-full text-[14px]"
                    style={{
                      backgroundColor: "transparent",
                      color: brand.primaryColor,
                      border: "1px solid " + HAIRLINE,
                      borderRadius: brand.radius,
                    }}
                  >
                    <FileText size={15} aria-hidden="true" className="mr-2" />
                    Open these documents
                  </Button>
                </div>
              </div>
            ) : (
              <div style={PANEL} className="p-5">
                <Empty
                  title="No entry open"
                  description="Choose a row in the log to read the question, the answer it was given and the documents it cited."
                />
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
