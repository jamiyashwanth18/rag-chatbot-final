// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { DataTable } from "@/blocks";

const { Button, Label, Select, Checkbox, Badge, Avatar, Separator, Empty } = UI;

const { Check, X, Users, AlertCircle, CheckCircle } = Icons;

// Users and teams (admin-users) - US-003 only: role/team membership governing retrieval access.
const TEAMS = [
  {
    id: "rt-field",
    name: "Field Operations",
    description: "Site crews, lineworkers, vehicle checks",
    docs: 41,
  },
  {
    id: "rt-safety",
    name: "Safety and Compliance",
    description: "Permits, isolation, incident procedure",
    docs: 28,
  },
  {
    id: "rt-maint",
    name: "Maintenance Engineering",
    description: "Asset manuals and service bulletins",
    docs: 33,
  },
  {
    id: "rt-control",
    name: "Control Room",
    description: "Switching and dispatch runbooks",
    docs: 17,
  },
  {
    id: "rt-proc",
    name: "Procurement",
    description: "Supplier contracts, purchasing policy",
    docs: 12,
  },
  {
    id: "rt-people",
    name: "People and HR",
    description: "Employment policy and onboarding",
    docs: 9,
  },
];

const INDEXED_TOTAL = 140;

const USERS = [
  {
    id: "u-hema",
    display_name: "Hema Suresh",
    email: "hema.suresh@northmoor-energy.com",
    auth_provider: "Microsoft Entra ID",
    is_admin: true,
    is_active: true,
    seen: "Today, 09:14",
    teams: ["rt-safety", "rt-control", "rt-people"],
  },
  {
    id: "u-priya",
    display_name: "Priya Raman",
    email: "priya.raman@northmoor-energy.com",
    auth_provider: "Microsoft Entra ID",
    is_admin: false,
    is_active: true,
    seen: "Today, 08:02",
    teams: ["rt-field", "rt-safety"],
  },
  {
    id: "u-jonas",
    display_name: "Jonas Weber",
    email: "jonas.weber@northmoor-energy.com",
    auth_provider: "Email and password",
    is_admin: false,
    is_active: true,
    seen: "Today, 07:35",
    teams: ["rt-field"],
  },
  {
    id: "u-daniel",
    display_name: "Daniel Okonkwo",
    email: "daniel.okonkwo@northmoor-energy.com",
    auth_provider: "Microsoft Entra ID",
    is_admin: false,
    is_active: true,
    seen: "Yesterday, 17:40",
    teams: ["rt-maint", "rt-field"],
  },
  {
    id: "u-marta",
    display_name: "Marta Kowalczyk",
    email: "marta.kowalczyk@northmoor-energy.com",
    auth_provider: "Email and password",
    is_admin: false,
    is_active: true,
    seen: "Yesterday, 11:26",
    teams: ["rt-control"],
  },
  {
    id: "u-sophie",
    display_name: "Sophie Lemaire",
    email: "sophie.lemaire@northmoor-energy.com",
    auth_provider: "Microsoft Entra ID",
    is_admin: true,
    is_active: true,
    seen: "9 Dec, 15:12",
    teams: ["rt-safety", "rt-maint", "rt-field"],
  },
  {
    id: "u-callum",
    display_name: "Callum Fraser",
    email: "callum.fraser@northmoor-energy.com",
    auth_provider: "Email and password",
    is_admin: false,
    is_active: true,
    seen: "8 Dec, 16:05",
    teams: [],
  },
  {
    id: "u-aisha",
    display_name: "Aisha Bello",
    email: "aisha.bello@northmoor-energy.com",
    auth_provider: "Email and password",
    is_admin: false,
    is_active: false,
    seen: "2 Dec, 09:48",
    teams: ["rt-proc", "rt-people"],
  },
];

const COLUMNS = [
  { key: "name", label: "Person" },
  { key: "email", label: "Email" },
  { key: "teams", label: "Role and teams" },
  { key: "status", label: "Status" },
  { key: "seen", label: "Last active" },
];

export default function Screen() {
  const navigate = useNavigate();
  const [users, setUsers] = React.useState(USERS);
  const [selectedId, setSelectedId] = React.useState("u-priya");
  const [draft, setDraft] = React.useState(USERS[1].teams);
  const [tableState, setTableState] = React.useState("ready");
  const [synced, setSynced] = React.useState("4 minutes ago");
  const [flash, setFlash] = React.useState(null);
  const [blocked, setBlocked] = React.useState(null);
  const [confirming, setConfirming] = React.useState(false);
  const timer = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const line = "rgba(233,237,233,0.11)";
  const panel = "rgba(233,237,233,0.035)";
  const selected = users.find((u) => u.id === selectedId) || null;

  const rows = React.useMemo(
    () =>
      users.map((u) => ({
        id: u.id,
        name: u.display_name + (u.is_admin ? " (admin)" : ""),
        email: u.email,
        teams: u.teams.length
          ? u.teams.map((t) => TEAMS.find((x) => x.id === t).name).join(", ")
          : "No team yet",
        status: u.is_active ? "Active" : "Deactivated",
        seen: u.seen,
      })),
    [users],
  );

  const activeCount = users.filter((u) => u.is_active).length;
  const untagged = users.filter((u) => u.is_active && u.teams.length === 0).length;
  const reach = draft.reduce(
    (n, id) => n + (TEAMS.find((t) => t.id === id) || { docs: 0 }).docs,
    0,
  );
  const changed =
    selected &&
    (draft.length !== selected.teams.length || draft.some((t) => !selected.teams.includes(t)));

  function pick(row) {
    const u = users.find((x) => x.id === row.id);
    setSelectedId(u.id);
    setDraft(u.teams);
    setFlash(null);
    setBlocked(null);
    setConfirming(false);
  }

  function toggleTeam(id) {
    setFlash(null);
    setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : d.concat(id)));
  }

  function save() {
    setUsers((list) => list.map((u) => (u.id === selectedId ? { ...u, teams: draft } : u)));
    setFlash(
      draft.length === 0
        ? selected.display_name.split(" ")[0] +
            " now has no team. Questions will return no sources until a team is added."
        : "Saved. " +
            selected.display_name.split(" ")[0] +
            " can be answered from " +
            reach +
            " documents, starting with the next question.",
    );
  }

  function askDeactivate() {
    const lastAdmin =
      selected.is_admin &&
      selected.is_active &&
      users.filter((u) => u.is_admin && u.is_active).length === 1;
    if (lastAdmin) {
      setBlocked(
        selected.display_name +
          " is the only active administrator. Give another person admin access before deactivating this account.",
      );
      return;
    }
    setBlocked(null);
    setConfirming(true);
  }

  function applyActive() {
    setUsers((list) =>
      list.map((u) => (u.id === selectedId ? { ...u, is_active: !u.is_active } : u)),
    );
    setFlash(
      selected.is_active
        ? selected.display_name +
            " is deactivated. Their session is revoked and the chatbot will not answer for them."
        : selected.display_name + " has access again, scoped to their teams.",
    );
    setConfirming(false);
  }

  function resync() {
    setTableState("loading");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setTableState("ready");
      setSynced("just now");
    }, 700);
  }

  const css =
    "@keyframes vtRise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" +
    ".vtRise{animation:vtRise 200ms ease-out}" +
    ".vtFocus:focus-visible{outline:2px solid " +
    brand.accentColor +
    ";outline-offset:2px}" +
    "@media (prefers-reduced-motion: reduce){.vtRise{animation:none}}";

  const label = {
    fontSize: "11px",
    letterSpacing: "0.14em",
    textTransform: "uppercase",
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
      <style>{css}</style>

      <header className="max-w-3xl">
        <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
          Users and teams
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: brand.neutralColor }}>
          Membership decides which documents a person's questions can reach. A change takes effect
          on their next question, with no re-indexing.
        </p>
      </header>

      <div
        className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4 border-y py-5"
        style={{ borderColor: line, fontVariantNumeric: "tabular-nums" }}
      >
        <Figure
          value={activeCount}
          suffix={"of " + users.length}
          text="Active accounts"
          accent={brand.accentColor}
          labelStyle={label}
        />
        <Figure
          value={TEAMS.length}
          suffix="role teams"
          text="Retrieval scopes"
          accent={brand.accentColor}
          labelStyle={label}
        />
        <Figure
          value={untagged}
          suffix="active people"
          text="Waiting for a team"
          accent={brand.accentColor}
          labelStyle={label}
        />
        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm" style={{ color: brand.neutralColor }}>
            {tableState === "loading" ? "Checking the directory" : "Directory synced " + synced}
          </span>
          <Button
            type="button"
            onClick={resync}
            disabled={tableState === "loading"}
            className="vtFocus h-11 rounded-md border bg-transparent px-4 text-sm disabled:opacity-50"
            style={{ borderColor: line, color: brand.primaryColor, borderRadius: brand.radius }}
          >
            Re-check now
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section aria-labelledby="dir-h">
          <h2 id="dir-h" className="text-[21px]" style={{ fontFamily: brand.fontHeading }}>
            Directory
          </h2>
          <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
            Select a person to edit their membership.
          </p>
          <div
            className="mt-5 rounded-md border p-2 sm:p-3"
            style={{
              borderColor: line,
              backgroundColor: panel,
              borderRadius: brand.radius,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <DataTable
              columns={COLUMNS}
              rows={rows}
              searchKeys={["name", "email", "teams"]}
              filterKey="status"
              pageSize={8}
              state={tableState}
              emptyText="No one matches that name, email or team. Try a surname or a team name."
              onRowClick={pick}
            />
          </div>
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          {!selected ? (
            <div
              className="rounded-md border p-6"
              style={{ borderColor: line, backgroundColor: panel, borderRadius: brand.radius }}
            >
              <Empty
                title="No one selected"
                description="Pick a person in the directory to see the documents their questions can reach, and to change which teams they belong to."
              />
            </div>
          ) : (
            <div
              key={selected.id}
              className="vtRise rounded-md border"
              style={{ borderColor: line, backgroundColor: panel, borderRadius: brand.radius }}
            >
              <div className="flex items-start gap-4 p-6">
                <Avatar name={selected.display_name} />
                <div className="min-w-0 flex-1">
                  <h2
                    className="truncate text-[22px] leading-snug"
                    style={{ fontFamily: brand.fontHeading }}
                  >
                    {selected.display_name}
                  </h2>
                  <p className="mt-1 truncate text-sm" style={{ color: brand.neutralColor }}>
                    {selected.email}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge
                      className="inline-flex items-center gap-1.5 border bg-transparent text-xs"
                      style={{ borderColor: line, color: brand.primaryColor }}
                    >
                      {selected.is_active ? (
                        <CheckCircle
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                          style={{ color: brand.accentColor }}
                        />
                      ) : (
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {selected.is_active ? "Active" : "Deactivated"}
                    </Badge>
                    <Badge
                      className="border bg-transparent text-xs"
                      style={{ borderColor: line, color: brand.neutralColor }}
                    >
                      {selected.is_admin ? "Administrator" : "Staff"}
                    </Badge>
                    <Badge
                      className="border bg-transparent text-xs"
                      style={{ borderColor: line, color: brand.neutralColor }}
                    >
                      {selected.auth_provider}
                    </Badge>
                  </div>
                </div>
                <Button
                  type="button"
                  aria-label="Close membership editor"
                  onClick={() => setSelectedId(null)}
                  className="vtFocus h-11 w-11 shrink-0 rounded-md border bg-transparent"
                  style={{
                    borderColor: line,
                    color: brand.neutralColor,
                    borderRadius: brand.radius,
                  }}
                >
                  <X className="mx-auto h-4 w-4" aria-hidden="true" />
                </Button>
              </div>

              <div style={{ backgroundColor: line }}>
                <Separator className="h-px border-0 bg-transparent" />
              </div>

              <div className="px-6 py-5" style={{ fontVariantNumeric: "tabular-nums" }}>
                <p style={label}>Retrieval scope</p>
                <p className="mt-3 flex items-baseline gap-3">
                  <span
                    className="text-[40px] leading-none"
                    style={{ fontFamily: brand.fontHeading, color: brand.accentColor }}
                  >
                    {reach}
                  </span>
                  <span className="text-sm" style={{ color: brand.neutralColor }}>
                    of {INDEXED_TOTAL} indexed documents
                  </span>
                </p>
                <div
                  className="mt-4 h-[3px] w-full"
                  style={{ backgroundColor: "rgba(233,237,233,0.08)" }}
                >
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: Math.max(2, Math.round((reach / INDEXED_TOTAL) * 100)) + "%",
                      backgroundColor: brand.accentColor,
                    }}
                  />
                </div>
                <p className="mt-3 text-sm leading-relaxed" style={{ color: brand.neutralColor }}>
                  Answers and citations for {selected.display_name.split(" ")[0]} can only be drawn
                  from these documents.
                </p>
              </div>

              <div style={{ backgroundColor: line }}>
                <Separator className="h-px border-0 bg-transparent" />
              </div>

              <div className="p-6">
                <h3 className="text-[18px]" style={{ fontFamily: brand.fontHeading }}>
                  Role and team membership
                </h3>
                <ul className="mt-4 space-y-1">
                  {TEAMS.map((t) => {
                    const id = "team-" + t.id;
                    const on = draft.includes(t.id);
                    return (
                      <li
                        key={t.id}
                        className="flex items-start gap-3 rounded-md px-2 py-3"
                        style={{ backgroundColor: on ? "rgba(143,174,139,0.08)" : "transparent" }}
                      >
                        <Checkbox
                          id={id}
                          className="vtFocus mt-1 h-5 w-5 shrink-0"
                          checked={on}
                          onChange={() => toggleTeam(t.id)}
                          onCheckedChange={() => toggleTeam(t.id)}
                        />
                        <div className="min-w-0">
                          <Label
                            htmlFor={id}
                            className="block cursor-pointer text-[15px]"
                            style={{ color: brand.primaryColor }}
                          >
                            {t.name}
                          </Label>
                          <p className="mt-0.5 text-sm" style={{ color: brand.neutralColor }}>
                            {t.description}
                          </p>
                          <p
                            className="mt-0.5 text-sm"
                            style={{
                              color: brand.neutralColor,
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            {t.docs} documents tagged
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {flash && (
                  <p
                    role="status"
                    className="vtRise mt-5 flex items-start gap-2 rounded-md border px-4 py-3 text-sm leading-relaxed"
                    style={{
                      borderColor: "rgba(143,174,139,0.45)",
                      backgroundColor: "rgba(143,174,139,0.1)",
                      color: brand.primaryColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                      style={{ color: brand.accentColor }}
                    />
                    {flash}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={save}
                    disabled={!changed}
                    className="vtFocus h-11 rounded-md px-5 text-sm font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: brand.accentColor,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    Save membership
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setDraft(selected.teams);
                      setFlash(null);
                    }}
                    disabled={!changed}
                    className="vtFocus h-11 rounded-md border bg-transparent px-4 text-sm disabled:opacity-40"
                    style={{
                      borderColor: line,
                      color: brand.primaryColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    Discard changes
                  </Button>
                  {changed && (
                    <span className="text-sm" style={{ color: brand.neutralColor }}>
                      Unsaved
                    </span>
                  )}
                </div>

                {selected.is_admin && (
                  <p className="mt-5 text-sm leading-relaxed" style={{ color: brand.neutralColor }}>
                    As an administrator, {selected.display_name.split(" ")[0]} can also review
                    untagged files in{" "}
                    <button
                      type="button"
                      onClick={() => navigate("admin-documents")}
                      className="vtFocus underline underline-offset-4"
                      style={{ color: brand.accentColor }}
                    >
                      Manage documents
                    </button>
                    .
                  </p>
                )}
              </div>

              <div style={{ backgroundColor: line }}>
                <Separator className="h-px border-0 bg-transparent" />
              </div>

              <div className="p-6">
                <p style={label}>Account access</p>
                {blocked && (
                  <div
                    className="vtRise mt-3 flex items-start gap-3 rounded-md border px-4 py-3"
                    style={{
                      borderColor: line,
                      backgroundColor: "rgba(233,237,233,0.05)",
                      borderRadius: brand.radius,
                    }}
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                      style={{ color: brand.primaryColor }}
                    />
                    <div>
                      <p className="text-sm font-semibold">Last administrator</p>
                      <p
                        className="mt-1 text-sm leading-relaxed"
                        style={{ color: brand.neutralColor }}
                      >
                        {blocked}
                      </p>
                    </div>
                  </div>
                )}
                {confirming ? (
                  <div className="vtRise mt-3">
                    <p className="text-sm leading-relaxed" style={{ color: brand.primaryColor }}>
                      {selected.is_active
                        ? "Deactivate " +
                          selected.display_name +
                          "? Their session ends now and the chatbot stops answering for them."
                        : "Give " +
                          selected.display_name +
                          " access again? They will sign in and be answered from their teams only."}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button
                        type="button"
                        onClick={applyActive}
                        className="vtFocus h-11 rounded-md px-5 text-sm font-semibold"
                        style={{
                          backgroundColor: brand.accentColor,
                          color: brand.backgroundColor,
                          borderRadius: brand.radius,
                        }}
                      >
                        {selected.is_active ? "Deactivate account" : "Restore access"}
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setConfirming(false)}
                        className="vtFocus h-11 rounded-md border bg-transparent px-4 text-sm"
                        style={{
                          borderColor: line,
                          color: brand.primaryColor,
                          borderRadius: brand.radius,
                        }}
                      >
                        Keep as is
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Button
                      type="button"
                      onClick={askDeactivate}
                      className="vtFocus h-11 rounded-md border bg-transparent px-4 text-sm"
                      style={{
                        borderColor: line,
                        color: brand.primaryColor,
                        borderRadius: brand.radius,
                      }}
                    >
                      {selected.is_active ? "Deactivate account" : "Restore access"}
                    </Button>
                    <span className="text-sm" style={{ color: brand.neutralColor }}>
                      Last active {selected.seen}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Figure({ value, suffix, text, accent, labelStyle }) {
  return (
    <div>
      <p className="flex items-baseline gap-2">
        <span
          className="text-[28px] leading-none"
          style={{ fontFamily: brand.fontHeading, color: accent }}
        >
          {value}
        </span>
        <span className="text-sm" style={{ color: brand.neutralColor }}>
          {suffix}
        </span>
      </p>
      <p className="mt-2" style={labelStyle}>
        {text}
      </p>
    </div>
  );
}
