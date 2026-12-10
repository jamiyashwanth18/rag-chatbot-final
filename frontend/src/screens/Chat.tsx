// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataList } from "@/blocks";
import { api } from "@/api/client";
import { clearSessionToken, isUnauthorizedResponse } from "@/lib/api";

const { Button, Textarea, Label, Table, Avatar, Empty } = UI;

const { Plus, FileText, Clock, AlertCircle, CheckCircle } = Icons;

// Chat: grounded Q&A with source citations, plus the conversation history rail.
// Stories: US-002 (session end / sign out), US-009, US-010, US-011, US-013.

const alpha = (hex, a) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const SUGGESTION = "What are the gas test limits before entering a confined space?";

const CONVERSATIONS = [
  {
    id: "c-4821",
    title: "Confined space entry, gas test limits",
    subtitle: "Last answer 09:42",
    meta: "4 messages",
    badge: "Today",
    messages: [
      {
        id: "m1",
        role: "user",
        content: "What are the gas test limits before entering a confined space?",
      },
      {
        id: "m2",
        role: "assistant",
        content:
          "Entry is permitted only when the atmosphere tests inside all four limits: oxygen between 19.5 and 23.5 percent [1], flammable gas below 5 percent LEL [1], carbon monoxide below 30 ppm [2], and hydrogen sulphide below 10 ppm [2]. Test from outside the space, top to bottom, and repeat the test every 30 minutes while anyone is inside [1].",
        citations: [
          {
            n: 1,
            doc: "Confined Space Entry Procedure v4.2",
            sec: "Section 6.3, Atmospheric testing, page 14",
          },
          {
            n: 2,
            doc: "Gas Detection Standard, Hale Water",
            sec: "Table 2, Exposure limits, page 7",
          },
        ],
      },
      { id: "m3", role: "user", content: "How often must the detector be bump tested?" },
      {
        id: "m4",
        role: "assistant",
        content:
          "Bump test before every shift the detector is used on, and record the result in the site log [1]. Full calibration is due every 180 days, or straight away if a bump test fails [1].",
        citations: [
          {
            n: 1,
            doc: "Gas Detection Standard, Hale Water",
            sec: "Section 4.1, Bump testing, page 5",
          },
        ],
      },
    ],
  },
  {
    id: "c-4815",
    title: "Re-energising after a pole top rescue",
    subtitle: "Yesterday 16:08",
    meta: "2 messages",
    badge: "Yesterday",
    messages: [
      {
        id: "m1",
        role: "user",
        content: "Can we re-energise the line once a pole top rescue is finished?",
      },
      {
        id: "m2",
        role: "assistant",
        content:
          "No. The circuit stays isolated and earthed until the rescue is closed out and the responsible person issues a new access permit [1]. The original permit is void the moment emergency access is taken [2].",
        citations: [
          {
            n: 1,
            doc: "Pole Top Rescue Bulletin 2026-03",
            sec: "Section 3, After the rescue, page 2",
          },
          {
            n: 2,
            doc: "LV and HV Switching Manual, revision 9",
            sec: "Clause 11.4, Permit cancellation, page 62",
          },
        ],
      },
    ],
  },
  {
    id: "c-4802",
    title: "PPE for switching an 11 kV ring main unit",
    subtitle: "Mon 07:55",
    meta: "2 messages",
    badge: "Mon",
    messages: [
      {
        id: "m1",
        role: "user",
        content: "What PPE do I need for switching an 11 kV ring main unit?",
      },
      {
        id: "m2",
        role: "assistant",
        content:
          "Arc rated coverall at 12 cal/cm2 or above, Class 2 insulating gloves worn with leather overgloves, a face shield rated to the same arc level, and switching boots [1]. Gloves must carry an electrical test date inside the last 6 months, or they are taken out of service [2].",
        citations: [
          {
            n: 1,
            doc: "LV and HV Switching Manual, revision 9",
            sec: "Clause 7.2, Personal protective equipment, page 41",
          },
          { n: 2, doc: "PPE Standard, Hale Water", sec: "Section 9, Insulating gloves, page 22" },
        ],
      },
    ],
  },
  {
    id: "c-4790",
    title: "Ladder tie-off on soft ground",
    subtitle: "Fri 14:20",
    meta: "2 messages",
    badge: "Fri",
    messages: [
      { id: "m1", role: "user", content: "How do I foot a ladder on soft verge ground?" },
      {
        id: "m2",
        role: "assistant",
        content:
          "Use a proprietary ladder mat or a timber sole plate at least 300 mm wide, then tie off at the stiles before climbing above 3 m [1]. A second worker footing the ladder is not a substitute for tying off on soft ground [1].",
        citations: [
          {
            n: 1,
            doc: "Working at Height Procedure v3.1",
            sec: "Section 5.4, Ladder footing, page 11",
          },
        ],
      },
    ],
  },
  {
    id: "c-4771",
    title: "Overtime rate for a midnight callout",
    subtitle: "Thu 22:11",
    meta: "2 messages",
    badge: "Thu",
    messages: [
      {
        id: "m1",
        role: "user",
        content: "What is the overtime rate for a callout after midnight?",
      },
      {
        id: "m2",
        role: "assistant",
        grounded: false,
        content:
          "I could not find an answer in the documents available to you. Your teams are cleared for 42 procedures, manuals and bulletins, and none of them cover pay or overtime rates. Ask your supervisor, or request access from the document owner.",
      },
    ],
  },
  {
    id: "c-4760",
    title: "Trench depth that triggers shoring",
    subtitle: "Wed 11:03",
    meta: "2 messages",
    badge: "Wed",
    messages: [
      { id: "m1", role: "user", content: "At what depth does a trench need shoring?" },
      {
        id: "m2",
        role: "assistant",
        content:
          "Shoring, benching or a trench box is required at 1.5 m or deeper, and at any depth where the face shows loose backfill, water seepage or nearby traffic loading [1].",
        citations: [
          {
            n: 1,
            doc: "Excavation and Ground Works Procedure v2.6",
            sec: "Section 4.2, Support of excavations, page 9",
          },
        ],
      },
    ],
  },
];

const ANSWERS = [
  {
    match: /gas|oxygen|atmos|confined|lel/i,
    content:
      "Oxygen must read between 19.5 and 23.5 percent, flammable gas below 5 percent LEL, and the space must be re-tested every 30 minutes while occupied [1]. If any reading sits outside those limits, withdraw and ventilate before a further test [2].",
    citations: [
      {
        n: 1,
        doc: "Confined Space Entry Procedure v4.2",
        sec: "Section 6.3, Atmospheric testing, page 14",
      },
      {
        n: 2,
        doc: "Gas Detection Standard, Hale Water",
        sec: "Section 5.2, Failed readings, page 8",
      },
    ],
  },
  {
    match: /ppe|glove|arc|switch/i,
    content:
      "Arc rated coverall at 12 cal/cm2 or above, Class 2 insulating gloves with leather overgloves, and a matching face shield [1]. Gloves need an electrical test date inside the last 6 months [2].",
    citations: [
      {
        n: 1,
        doc: "LV and HV Switching Manual, revision 9",
        sec: "Clause 7.2, Personal protective equipment, page 41",
      },
      { n: 2, doc: "PPE Standard, Hale Water", sec: "Section 9, Insulating gloves, page 22" },
    ],
  },
  {
    match: /ladder|height|harness|fall/i,
    content:
      "Tie off at the stiles before climbing above 3 m, and use a sole plate on soft ground [1]. A harness is required on any platform without a guard rail [1].",
    citations: [
      {
        n: 1,
        doc: "Working at Height Procedure v3.1",
        sec: "Section 5.4, Ladder footing, page 11",
      },
    ],
  },
];

function Sources({ citations }) {
  return (
    <div className="mt-4 pl-4" style={{ borderLeft: `2px solid ${brand.accentColor}` }}>
      <h3
        className="text-[11px] font-semibold uppercase tracking-[0.14em]"
        style={{ color: brand.accentColor }}
      >
        Sources
      </h3>
      <ol className="mt-2 space-y-2">
        {citations.map((c) => (
          <li key={c.n} className="flex gap-3 text-sm leading-6">
            <span
              className="shrink-0 font-semibold"
              style={{ color: brand.accentColor, fontVariantNumeric: "tabular-nums" }}
            >
              [{c.n}]
            </span>
            <span>
              <span className="block">{c.doc}</span>
              <span className="block text-[13px]" style={{ color: brand.neutralColor }}>
                {c.sec}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <Button
        variant="ghost"
        size="sm"
        className="v-focus mt-2 -ml-2 h-11 text-[13px]"
        style={{ color: brand.primaryColor }}
        onClick={() => navigate("documents")}
      >
        <FileText size={14} aria-hidden="true" /> Open in document library
      </Button>
    </div>
  );
}

function Body({ content }) {
  return (
    <p className="text-[15px] leading-7">
      {content.split(/(\[\d\])/g).map((part, i) =>
        /^\[\d\]$/.test(part) ? (
          <sup
            key={i}
            className="px-[2px] font-semibold"
            style={{ color: brand.accentColor, fontVariantNumeric: "tabular-nums" }}
          >
            {part}
          </sup>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </p>
  );
}

export default function Screen() {
  const navigate = useNavigate();
  const line = alpha(brand.neutralColor, 0.26);
  const panel = alpha(brand.primaryColor, 0.04);

  const [activeId, setActiveId] = React.useState("c-4821");
  const [messages, setMessages] = React.useState(CONVERSATIONS[0].messages);
  const [draft, setDraft] = React.useState("");
  const [fieldError, setFieldError] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [state, setState] = React.useState("ready"); // ready | loading | error | empty
  const [confirmSignOut, setConfirmSignOut] = React.useState(false);

  const timers = React.useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // AC-006/AC-007: a session can go bad between page loads -- inactivity timeout or an
  // admin deactivating the account -- so the next request the user makes (here, loading
  // the chatbot) has to notice and send them back to sign in rather than show a working
  // screen against a session the server has already ended.
  React.useEffect(() => {
    let cancelled = false;
    api.GET("/auth/me").then(({ response }) => {
      if (cancelled) return;
      if (isUnauthorizedResponse(response)) {
        clearSessionToken();
        navigate("sign-in");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // AC-005: signing out ends the session server-side, not just on this device, so it is
  // no longer valid for anyone who might still have the token.
  const signOut = React.useCallback(async () => {
    try {
      await api.POST("/auth/logout");
    } finally {
      clearSessionToken();
      navigate("sign-in");
    }
  }, [navigate]);

  const active = CONVERSATIONS.find((c) => c.id === activeId);
  const title = state === "empty" ? "New question" : active ? active.title : "New question";

  const openConversation = (id) => {
    setState("loading");
    setActiveId(id);
    setPending(false);
    setFieldError("");
    later(() => {
      setMessages(CONVERSATIONS.find((c) => c.id === id).messages);
      setState("ready");
    }, 650);
  };

  const startNew = () => {
    setMessages([]);
    setActiveId(null);
    setPending(false);
    setFieldError("");
    setState("empty");
  };

  const ask = (text) => {
    const q = text.trim();
    if (!q) {
      setFieldError("Type a question before you send it.");
      return;
    }
    setFieldError("");
    setState("ready");
    const stamp = Date.now();
    setMessages((prev) => [...prev, { id: "u" + stamp, role: "user", content: q }]);
    setDraft("");
    setPending(true);
    later(() => {
      const hit = ANSWERS.find((a) => a.match.test(q));
      setMessages((prev) => [
        ...prev,
        hit
          ? { id: "a" + stamp, role: "assistant", content: hit.content, citations: hit.citations }
          : {
              id: "a" + stamp,
              role: "assistant",
              grounded: false,
              content:
                "I could not find an answer in the documents available to you. Nothing in the 42 procedures, manuals and bulletins cleared for Field Operations and Safety covers this. Try different wording, or ask the document owner for access.",
            },
      ]);
      setPending(false);
    }, 1100);
  };

  const css = `
    .v-focus:focus-visible{outline:2px solid ${brand.accentColor};outline-offset:2px;border-radius:${brand.radius}}
    .v-enter{animation:v-rise .3s ease-out both}
    @keyframes v-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
    .v-dot{animation:v-fade 1.2s ease-in-out infinite}
    .v-dot:nth-child(2){animation-delay:.18s}.v-dot:nth-child(3){animation-delay:.36s}
    @keyframes v-fade{0%,100%{opacity:.25}50%{opacity:1}}
    @media (prefers-reduced-motion: reduce){.v-enter,.v-dot{animation:none}}
  `;

  const label = "text-[11px] font-semibold uppercase tracking-[0.14em]";

  return (
    <div
      className="min-h-full p-6 lg:p-8"
      style={{
        backgroundColor: brand.backgroundColor,
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
      }}
    >
      <style>{css}</style>

      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
            Chat
          </h1>
          <p className="mt-1 max-w-xl text-[15px] leading-6" style={{ color: brand.neutralColor }}>
            Answers are written only from documents cleared for your teams: Field Operations and
            Safety.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="flex h-11 items-center gap-2 px-3 text-[13px]"
            style={{
              border: `1px solid ${line}`,
              borderRadius: brand.radius,
              color: brand.neutralColor,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <Clock size={14} aria-hidden="true" /> Session ends in 24 min of no activity
          </span>
          {confirmSignOut ? (
            <span className="flex items-center gap-2">
              <span className="text-[13px]" style={{ color: brand.neutralColor }}>
                End this session?
              </span>
              <Button
                size="sm"
                className="v-focus h-11"
                style={{
                  backgroundColor: brand.accentColor,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                }}
                onClick={signOut}
              >
                Sign out
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="v-focus h-11"
                style={{ color: brand.primaryColor }}
                onClick={() => setConfirmSignOut(false)}
              >
                Stay signed in
              </Button>
            </span>
          ) : (
            <Button
              variant="ghost"
              className="v-focus h-11"
              style={{
                border: `1px solid ${line}`,
                borderRadius: brand.radius,
                color: brand.primaryColor,
              }}
              onClick={() => setConfirmSignOut(true)}
            >
              Sign out
            </Button>
          )}
        </div>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Thread */}
        <section
          aria-labelledby="thread-heading"
          style={{
            border: `1px solid ${line}`,
            borderRadius: brand.radius,
            backgroundColor: panel,
          }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
            style={{ borderBottom: `1px solid ${line}` }}
          >
            <h2
              id="thread-heading"
              className="text-[20px]"
              style={{ fontFamily: brand.fontHeading }}
            >
              {title}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              className="v-focus h-11"
              style={{
                border: `1px solid ${line}`,
                borderRadius: brand.radius,
                color: brand.primaryColor,
              }}
              onClick={startNew}
            >
              <Plus size={14} aria-hidden="true" /> New question
            </Button>
          </div>

          <div className="max-h-[54vh] min-h-[300px] overflow-y-auto px-6 py-6">
            {state === "loading" ? (
              <div aria-busy="true" className="space-y-5">
                <span className="sr-only">Opening the conversation</span>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="space-y-2">
                    <div
                      className="h-4 w-1/3 animate-pulse"
                      style={{
                        backgroundColor: alpha(brand.neutralColor, 0.18),
                        borderRadius: brand.radius,
                      }}
                    />
                    <div
                      className="h-4 w-full animate-pulse"
                      style={{
                        backgroundColor: alpha(brand.neutralColor, 0.12),
                        borderRadius: brand.radius,
                      }}
                    />
                    <div
                      className="h-4 w-4/5 animate-pulse"
                      style={{
                        backgroundColor: alpha(brand.neutralColor, 0.12),
                        borderRadius: brand.radius,
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : state === "error" ? (
              <div
                className="py-6"
                style={{ borderLeft: `2px solid ${brand.accentColor}`, paddingLeft: 16 }}
              >
                <h3
                  className="flex items-center gap-2 text-[17px]"
                  style={{ fontFamily: brand.fontHeading }}
                >
                  <AlertCircle size={16} aria-hidden="true" /> Retrieval timed out
                </h3>
                <p
                  className="mt-2 max-w-md text-[15px] leading-7"
                  style={{ color: brand.neutralColor }}
                >
                  The search over your permitted documents did not come back in time. Your question
                  is still in the box below, so you can send it again.
                </p>
                <Button
                  className="v-focus mt-4 h-11"
                  style={{
                    backgroundColor: brand.accentColor,
                    color: brand.backgroundColor,
                    borderRadius: brand.radius,
                  }}
                  onClick={() => {
                    setDraft(SUGGESTION);
                    setState("ready");
                  }}
                >
                  Ask that question again
                </Button>
              </div>
            ) : messages.length === 0 ? (
              <Empty
                title="Ask the first question"
                description="Answers come only from the procedures, manuals and bulletins your teams are cleared for, with the document and section shown under each reply."
                action={
                  <Button
                    className="v-focus h-11"
                    style={{
                      backgroundColor: brand.accentColor,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                    onClick={() => ask(SUGGESTION)}
                  >
                    Try: gas test limits
                  </Button>
                }
              />
            ) : (
              <ol className="space-y-7" role="log" aria-live="polite" aria-label="Conversation">
                {messages.map((m) => (
                  <li key={m.id} className="v-enter">
                    {m.role === "user" ? (
                      <div className="flex gap-3">
                        <Avatar name="Dara Okonjo" className="mt-1 h-8 w-8 shrink-0" />
                        <div>
                          <p className={label} style={{ color: brand.neutralColor }}>
                            You asked
                          </p>
                          <p className="mt-1 text-[15px] leading-7">{m.content}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="pl-11">
                        <p
                          className={`${label} flex items-center gap-2`}
                          style={{ color: brand.neutralColor }}
                        >
                          {m.grounded === false ? (
                            <>
                              <AlertCircle size={13} aria-hidden="true" /> No source found
                            </>
                          ) : (
                            <>
                              <CheckCircle size={13} aria-hidden="true" /> Grounded in{" "}
                              {m.citations.length}{" "}
                              {m.citations.length === 1 ? "document" : "documents"}
                            </>
                          )}
                        </p>
                        <div className="mt-2">
                          <Body content={m.content} />
                        </div>
                        {m.citations ? <Sources citations={m.citations} /> : null}
                      </div>
                    )}
                  </li>
                ))}
                {pending ? (
                  <li className="pl-11" aria-live="polite">
                    <p
                      className={`${label} flex items-center gap-2`}
                      style={{ color: brand.neutralColor }}
                    >
                      Reading your permitted documents
                      <span aria-hidden="true" className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="v-dot h-1 w-1 rounded-full"
                            style={{ backgroundColor: brand.accentColor }}
                          />
                        ))}
                      </span>
                    </p>
                    <div className="mt-3 space-y-2">
                      <div
                        className="h-4 w-full animate-pulse"
                        style={{
                          backgroundColor: alpha(brand.neutralColor, 0.14),
                          borderRadius: brand.radius,
                        }}
                      />
                      <div
                        className="h-4 w-3/4 animate-pulse"
                        style={{
                          backgroundColor: alpha(brand.neutralColor, 0.1),
                          borderRadius: brand.radius,
                        }}
                      />
                    </div>
                  </li>
                ) : null}
              </ol>
            )}
          </div>

          {/* Composer */}
          <form
            className="px-6 py-5"
            style={{ borderTop: `1px solid ${line}` }}
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
            }}
          >
            <Label htmlFor="question" className={label} style={{ color: brand.neutralColor }}>
              Your question
            </Label>
            <p
              id="question-help"
              className="mt-1 text-[13px]"
              style={{ color: brand.neutralColor }}
            >
              Press Enter to send, Shift and Enter for a new line.
            </p>
            <Textarea
              id="question"
              rows={2}
              value={draft}
              aria-describedby="question-help"
              aria-invalid={fieldError ? "true" : undefined}
              placeholder="How often must a gas detector be bump tested?"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask(draft);
                }
              }}
              className="v-focus mt-2 w-full resize-none px-3 py-3 text-[15px]"
              style={{
                backgroundColor: alpha(brand.primaryColor, 0.05),
                border: `1px solid ${fieldError ? brand.accentColor : line}`,
                borderRadius: brand.radius,
                color: brand.primaryColor,
              }}
            />
            {fieldError ? (
              <p
                className="mt-2 flex items-center gap-2 text-[13px]"
                style={{ color: brand.accentColor }}
              >
                <AlertCircle size={14} aria-hidden="true" /> {fieldError}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px]" style={{ color: brand.neutralColor }}>
                42 documents cleared for you
              </p>
              <Button
                type="submit"
                disabled={pending}
                className="v-focus h-11 px-6 text-[15px] disabled:opacity-50"
                style={{
                  backgroundColor: brand.accentColor,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                  fontWeight: 600,
                }}
              >
                {pending ? "Finding an answer" : "Ask question"}
              </Button>
            </div>
          </form>
        </section>

        {/* History rail */}
        <aside aria-labelledby="history-heading" className="space-y-4">
          <div
            className="px-1 py-3 text-[13px] leading-6"
            style={{
              borderTop: `1px solid ${line}`,
              borderBottom: `1px solid ${line}`,
              color: brand.neutralColor,
            }}
          >
            <span className="flex items-start gap-2">
              <Clock size={14} className="mt-[3px] shrink-0" aria-hidden="true" />
              Index refreshed 11 minutes ago. 2 documents are still processing, so their content is
              not answerable yet.
            </span>
          </div>

          <div>
            <h2
              id="history-heading"
              className="text-[20px]"
              style={{ fontFamily: brand.fontHeading }}
            >
              Your conversations
            </h2>
            <p className="mt-1 text-[13px]" style={{ color: brand.neutralColor }}>
              Only yours, with the citations each answer carried.
            </p>
          </div>

          <DataList
            items={CONVERSATIONS.map(({ id, title, subtitle, meta, badge }) => ({
              id,
              title,
              subtitle,
              meta,
              badge,
            }))}
            searchable
            state="ready"
            emptyText="No conversation matches that wording. Try a word from the question you asked."
            onItemClick={(item) => openConversation(item.id)}
          />
        </aside>
      </div>

      <div
        className="mt-8 flex flex-wrap items-center gap-3 text-[13px]"
        style={{ color: brand.neutralColor }}
      >
        <span className={label}>Preview states</span>
        {["ready", "loading", "error", "empty"].map((s) => (
          <button
            key={s}
            type="button"
            className="v-focus h-11 px-2 underline underline-offset-4"
            onClick={() => {
              if (s === "empty") startNew();
              else if (s === "ready") openConversation("c-4821");
              else {
                setPending(false);
                setState(s);
              }
            }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
