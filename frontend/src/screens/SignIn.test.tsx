import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./SignIn";

const navigateMock = vi.fn();
const postMock = vi.fn();
const setSessionTokenMock = vi.fn();

vi.mock("@/lib/navigate", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("@/api/client", () => ({
  api: { POST: (...args: unknown[]) => postMock(...args) },
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, setSessionToken: (token: string) => setSessionTokenMock(token) };
});

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Work email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("SignIn", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    postMock.mockReset();
    setSessionTokenMock.mockClear();
  });

  it("[AC-001] signs in with a valid email and password and takes the user to the chat interface", async () => {
    const token = crypto.randomUUID();
    postMock.mockResolvedValueOnce({ data: { token }, error: undefined });

    render(<Screen />);
    fillAndSubmit("worker@example.com", crypto.randomUUID());

    await waitFor(() => expect(setSessionTokenMock).toHaveBeenCalledWith(token));
    expect(navigateMock).toHaveBeenCalledWith("chat");
    expect(postMock).toHaveBeenCalledWith(
      "/auth/login",
      expect.objectContaining({ body: expect.objectContaining({ email: "worker@example.com" }) }),
    );
  });

  it("[AC-002] shows a generic error on a wrong password that does not reveal whether the email exists", async () => {
    postMock.mockResolvedValueOnce({
      data: undefined,
      error: { detail: "Wrong email or password." },
    });

    render(<Screen />);
    fillAndSubmit("worker@example.com", crypto.randomUUID());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Wrong email or password.");
    expect(alert.textContent).not.toMatch(/exist|registered|no account|not found/i);
    expect(navigateMock).not.toHaveBeenCalled();
    expect(setSessionTokenMock).not.toHaveBeenCalled();
  });

  it("[AC-003] starts SSO sign-in by sending the browser to the Entra ID redirect endpoint", () => {
    const originalLocation = window.location;
    const assignSpy = vi.fn();
    // jsdom's window.location.assign is not implemented (it throws), so the whole
    // object is swapped for one this test can observe.
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, assign: assignSpy },
    });

    render(<Screen />);
    fireEvent.click(screen.getByRole("button", { name: /Continue with Microsoft Entra ID/ }));

    expect(assignSpy).toHaveBeenCalledWith(expect.stringContaining("/auth/sso/login"));

    Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
  });
});
