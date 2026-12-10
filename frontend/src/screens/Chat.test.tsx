import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./Chat";

const navigateMock = vi.fn();
const getMock = vi.fn();
const postMock = vi.fn();
const clearSessionTokenMock = vi.fn();

vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
  },
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, clearSessionToken: () => clearSessionTokenMock() };
});

describe("Chat", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    getMock.mockReset();
    postMock.mockReset();
    clearSessionTokenMock.mockClear();
    // A good session by default, so tests that are not about session expiry do not
    // also exercise the redirect.
    getMock.mockResolvedValue({ data: { email: "worker@example.com" }, response: { status: 200 } });
  });

  it("[AC-005] signing out ends the session on the server, clears it locally and returns to sign in", async () => {
    postMock.mockResolvedValueOnce({ data: {}, error: undefined });

    render(<Screen />);

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(postMock).toHaveBeenCalledWith("/auth/logout"));
    await waitFor(() => expect(clearSessionTokenMock).toHaveBeenCalled());
    expect(navigateMock).toHaveBeenCalledWith("sign-in");
  });

  it("[AC-006] a session that has gone past its inactivity lifetime sends the user back to sign in", async () => {
    getMock.mockReset();
    getMock.mockResolvedValueOnce({ data: undefined, error: {}, response: { status: 401 } });

    render(<Screen />);

    await waitFor(() => expect(clearSessionTokenMock).toHaveBeenCalled());
    expect(navigateMock).toHaveBeenCalledWith("sign-in");
    expect(getMock).toHaveBeenCalledWith("/auth/me");
  });

  it("[AC-007] a deactivated account's existing session is rejected on the next request and the user is sent back to sign in", async () => {
    getMock.mockReset();
    getMock.mockResolvedValueOnce({ data: undefined, error: {}, response: { status: 401 } });

    render(<Screen />);

    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith("sign-in"));
    expect(clearSessionTokenMock).toHaveBeenCalled();
  });

  it("[AC-006] a still-valid session is left alone and the chatbot stays usable", async () => {
    render(<Screen />);

    await waitFor(() => expect(getMock).toHaveBeenCalledWith("/auth/me"));
    expect(navigateMock).not.toHaveBeenCalled();
    expect(clearSessionTokenMock).not.toHaveBeenCalled();
  });
});
