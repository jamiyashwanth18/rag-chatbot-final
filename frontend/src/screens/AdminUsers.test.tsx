import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./AdminUsers";

const getMock = vi.fn();
const patchMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    PATCH: (...args: unknown[]) => patchMock(...args),
  },
}));

function user(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: crypto.randomUUID(),
    email: "priya.raman@example.com",
    roleTeams: ["Field Operations"],
    active: true,
    ...overrides,
  };
}

describe("AdminUsers", () => {
  beforeEach(() => {
    getMock.mockReset();
    patchMock.mockReset();
  });

  it("[AC-010] shows a loading state while the directory is being fetched", () => {
    getMock.mockReturnValue(new Promise(() => {}));

    render(<Screen />);

    expect(screen.getByTestId("users-loading")).toHaveTextContent("Loading users...");
  });

  it("[AC-010] shows an error and lets the admin retry when the directory fails to load", async () => {
    getMock.mockResolvedValueOnce({ data: undefined, error: { detail: "nope" } });

    render(<Screen />);

    const alert = await screen.findByTestId("users-load-error");
    expect(alert).toHaveTextContent("Could not load users. Try again.");

    getMock.mockResolvedValueOnce({ data: { users: [user()] }, error: undefined });
    fireEvent.click(screen.getByText("Retry"));

    await screen.findByTestId("users-list");
  });

  it("[AC-010] shows an empty state when there are no users", async () => {
    getMock.mockResolvedValueOnce({ data: { users: [] }, error: undefined });

    render(<Screen />);

    expect(await screen.findByTestId("users-empty")).toHaveTextContent("No users yet.");
  });

  it("[AC-010] lists users and lets the admin select one to edit their membership", async () => {
    const u = user({ roleTeams: ["Field Operations", "Safety and Compliance"] });
    getMock.mockResolvedValueOnce({ data: { users: [u] }, error: undefined });

    render(<Screen />);

    await screen.findByTestId("users-list");
    fireEvent.click(screen.getByTestId(`user-row-${u.id}`));

    const editor = screen.getByTestId("member-editor");
    expect(editor).toHaveTextContent(u.email);
    expect(screen.getByTestId("team-checkbox-Field Operations")).toBeChecked();
    expect(screen.getByTestId("team-checkbox-Safety and Compliance")).toBeChecked();
  });

  it("[AC-010] saves an updated role/team membership so it applies to the user's next question", async () => {
    const u = user({ roleTeams: ["Field Operations"] });
    getMock.mockResolvedValueOnce({ data: { users: [u] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("users-list");
    fireEvent.click(screen.getByTestId(`user-row-${u.id}`));

    fireEvent.click(screen.getByTestId("team-checkbox-Field Operations"));
    expect(screen.getByTestId("save-membership-btn")).not.toBeDisabled();

    const updated = { ...u, roleTeams: [] };
    patchMock.mockResolvedValueOnce({ data: updated, error: undefined });
    fireEvent.click(screen.getByTestId("save-membership-btn"));

    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith(
        "/admin/users/{id}",
        expect.objectContaining({
          params: { path: { id: u.id } },
          body: { roleTeams: [] },
        }),
      ),
    );
    const flash = await screen.findByTestId("save-flash");
    expect(flash).toHaveTextContent(
      "Saved. This user has no team, so their next question will return no sources.",
    );
  });

  it("[AC-010] shows an error when saving membership fails", async () => {
    const u = user({ roleTeams: ["Field Operations"] });
    getMock.mockResolvedValueOnce({ data: { users: [u] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("users-list");
    fireEvent.click(screen.getByTestId(`user-row-${u.id}`));
    fireEvent.click(screen.getByTestId("team-checkbox-Field Operations"));

    patchMock.mockResolvedValueOnce({ data: undefined, error: { detail: "nope" } });
    fireEvent.click(screen.getByTestId("save-membership-btn"));

    const alert = await screen.findByTestId("save-error");
    expect(alert).toHaveTextContent("Could not save that change. Try again.");
  });

  it("[AC-010] deactivates a user, revoking their access on the next question", async () => {
    const u = user({ active: true });
    getMock.mockResolvedValueOnce({ data: { users: [u] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("users-list");
    fireEvent.click(screen.getByTestId(`user-row-${u.id}`));

    const updated = { ...u, active: false };
    patchMock.mockResolvedValueOnce({ data: updated, error: undefined });
    fireEvent.click(screen.getByTestId("toggle-active-btn"));

    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith(
        "/admin/users/{id}",
        expect.objectContaining({
          params: { path: { id: u.id } },
          body: { active: false },
        }),
      ),
    );
    const flash = await screen.findByTestId("save-flash");
    expect(flash).toHaveTextContent("This user is deactivated. Their session is revoked.");
  });
});
