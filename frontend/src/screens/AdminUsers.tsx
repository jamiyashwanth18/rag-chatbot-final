// Users and teams: admin view of every user with their role/team membership and active
// status, and admin edits to either. US-003 (AC-008, AC-009, AC-010, NFR-004): a change
// made here takes effect on that user's next question, with no re-indexing.
import * as React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { api } from "@/api/client";
import type { components } from "@/api/schema";

const { AlertCircle, Check, X, CheckCircle } = Icons;

type AdminUser = components["schemas"]["AdminUserRead"];

const LOAD_FAILED_MESSAGE = "Could not load users. Try again.";
const SAVE_FAILED_MESSAGE = "Could not save that change. Try again.";

const HAIRLINE = "1px solid rgba(233,237,229,0.12)";
const PANEL = "rgba(233,237,229,0.035)";

export default function Screen() {
  const [users, setUsers] = React.useState<AdminUser[] | null>(null);
  const [loadError, setLoadError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<string[]>([]);
  const [newTeam, setNewTeam] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");
  const [flash, setFlash] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const { data, error } = await api.GET("/admin/users");
    setLoading(false);
    if (error || !data) {
      setLoadError(LOAD_FAILED_MESSAGE);
      return;
    }
    setUsers(data.users);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const selected = users?.find((u) => u.id === selectedId) ?? null;

  const knownTeams = React.useMemo(() => {
    const names = new Set<string>();
    for (const u of users ?? []) for (const t of u.roleTeams) names.add(t);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [users]);

  function selectUser(user: AdminUser) {
    setSelectedId(user.id);
    setDraft(user.roleTeams);
    setNewTeam("");
    setSaveError("");
    setFlash("");
  }

  function toggleTeam(name: string) {
    setFlash("");
    setDraft((d) => (d.includes(name) ? d.filter((x) => x !== name) : d.concat(name)));
  }

  function addTeam() {
    const name = newTeam.trim();
    if (!name) return;
    setFlash("");
    setDraft((d) => (d.includes(name) ? d : d.concat(name)));
    setNewTeam("");
  }

  const changed =
    !!selected &&
    (draft.length !== selected.roleTeams.length ||
      draft.some((t) => !selected.roleTeams.includes(t)));

  async function saveMembership() {
    if (!selected) return;
    setSaving(true);
    setSaveError("");
    const { data, error } = await api.PATCH("/admin/users/{id}", {
      params: { path: { id: selected.id } },
      body: { roleTeams: draft },
    });
    setSaving(false);
    if (error || !data) {
      setSaveError(SAVE_FAILED_MESSAGE);
      return;
    }
    setUsers((list) => (list ? list.map((u) => (u.id === data.id ? data : u)) : list));
    setFlash(
      draft.length === 0
        ? "Saved. This user has no team, so their next question will return no sources."
        : "Saved. This takes effect on their next question.",
    );
  }

  async function toggleActive() {
    if (!selected) return;
    setSaving(true);
    setSaveError("");
    const nextActive = !selected.active;
    const { data, error } = await api.PATCH("/admin/users/{id}", {
      params: { path: { id: selected.id } },
      body: { active: nextActive },
    });
    setSaving(false);
    if (error || !data) {
      setSaveError(SAVE_FAILED_MESSAGE);
      return;
    }
    setUsers((list) => (list ? list.map((u) => (u.id === data.id ? data : u)) : list));
    setFlash(
      nextActive
        ? "This user has access again, scoped to their teams."
        : "This user is deactivated. Their session is revoked.",
    );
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
      <header className="max-w-3xl">
        <h1 className="text-[34px] leading-tight" style={{ fontFamily: brand.fontHeading }}>
          Users and teams
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: brand.neutralColor }}>
          Membership decides which documents a person's questions can reach. A change takes effect
          on their next question.
        </p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section aria-labelledby="dir-h">
          <h2 id="dir-h" className="text-[21px]" style={{ fontFamily: brand.fontHeading }}>
            Directory
          </h2>

          {loading ? (
            <p
              data-testid="users-loading"
              className="mt-5 text-sm"
              style={{ color: brand.neutralColor }}
            >
              Loading users...
            </p>
          ) : loadError ? (
            <div
              data-testid="users-load-error"
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-md border px-4 py-3 text-sm"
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
          ) : !users || users.length === 0 ? (
            <p
              data-testid="users-empty"
              className="mt-5 text-sm"
              style={{ color: brand.neutralColor }}
            >
              No users yet.
            </p>
          ) : (
            <ul
              data-testid="users-list"
              className="mt-5 divide-y rounded-md border"
              style={{ borderColor: "rgba(233,237,229,0.12)", backgroundColor: PANEL }}
            >
              {users.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    data-testid={`user-row-${u.id}`}
                    onClick={() => selectUser(u)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
                    style={{
                      backgroundColor:
                        u.id === selectedId ? "rgba(143,174,139,0.1)" : "transparent",
                    }}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px]">{u.email}</span>
                      <span className="block text-sm" style={{ color: brand.neutralColor }}>
                        {u.roleTeams.length ? u.roleTeams.join(", ") : "No team yet"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm" style={{ color: brand.neutralColor }}>
                      {u.active ? "Active" : "Deactivated"}
                    </span>
                  </button>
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
              <p className="text-sm font-medium">No one selected</p>
              <p className="mt-2 text-sm" style={{ color: brand.neutralColor }}>
                Pick a person in the directory to change their team membership or active status.
              </p>
            </div>
          ) : (
            <div
              key={selected.id}
              data-testid="member-editor"
              className="rounded-md border"
              style={{ border: HAIRLINE, backgroundColor: PANEL, borderRadius: brand.radius }}
            >
              <div className="p-6">
                <h2 className="truncate text-[22px]" style={{ fontFamily: brand.fontHeading }}>
                  {selected.email}
                </h2>
                <p className="mt-1 text-sm" style={{ color: brand.neutralColor }}>
                  {selected.active ? "Active" : "Deactivated"}
                </p>
              </div>

              <div className="px-6 pb-6">
                <p style={label}>Role and team membership</p>
                <ul className="mt-3 space-y-2">
                  {knownTeams.map((name) => {
                    const on = draft.includes(name);
                    const id = `team-${name}`;
                    return (
                      <li key={name} className="flex items-center gap-3">
                        <input
                          id={id}
                          type="checkbox"
                          data-testid={`team-checkbox-${name}`}
                          checked={on}
                          onChange={() => toggleTeam(name)}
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
                    data-testid="new-team-input"
                    value={newTeam}
                    onChange={(e) => setNewTeam(e.target.value)}
                    placeholder="Add a team by name"
                    className="h-9 flex-1 rounded-md border bg-transparent px-3 text-sm"
                    style={{ border: HAIRLINE, borderRadius: brand.radius }}
                  />
                  <button
                    type="button"
                    data-testid="add-team-btn"
                    onClick={addTeam}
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
                    data-testid="save-membership-btn"
                    onClick={() => void saveMembership()}
                    disabled={!changed || saving}
                    className="h-11 rounded-md px-5 text-sm font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: brand.accentColor,
                      color: brand.backgroundColor,
                      borderRadius: brand.radius,
                    }}
                  >
                    {saving ? "Saving..." : "Save membership"}
                  </button>
                  <button
                    type="button"
                    data-testid="discard-btn"
                    onClick={() => {
                      setDraft(selected.roleTeams);
                      setNewTeam("");
                      setFlash("");
                    }}
                    disabled={!changed}
                    className="h-11 rounded-md border px-4 text-sm disabled:opacity-40"
                    style={{ border: HAIRLINE, borderRadius: brand.radius }}
                  >
                    Discard changes
                  </button>
                </div>
              </div>

              <div className="border-t p-6" style={{ borderColor: "rgba(233,237,229,0.12)" }}>
                <p style={label}>Account access</p>
                <div className="mt-3 flex items-center gap-4">
                  <button
                    type="button"
                    data-testid="toggle-active-btn"
                    onClick={() => void toggleActive()}
                    disabled={saving}
                    className="h-11 rounded-md border px-4 text-sm disabled:opacity-40"
                    style={{ border: HAIRLINE, borderRadius: brand.radius }}
                  >
                    {selected.active ? (
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" /> Deactivate
                        account
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <X className="h-3.5 w-3.5" aria-hidden="true" /> Restore access
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
