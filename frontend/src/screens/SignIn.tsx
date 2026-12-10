// Sign in: email/password against POST /auth/login, or SSO via the Entra ID redirect
// (GET /auth/sso/login). US-001 (AC-001, AC-002, AC-003).
import * as React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { API_BASE_URL, setSessionToken } from "@/lib/api";

const { AlertCircle } = Icons;

const PRODUCT = "RAG CHATBOT_Final";
const SCREEN = "Sign in";
const HAIRLINE = "1px solid rgba(255,255,255,0.10)";
const SSO_PROVIDER = "Microsoft Entra ID";

// NFR-002 / AC-002: one generic message for a wrong password or an email that does not
// exist, so the response never reveals which one happened.
const LOGIN_FAILED_MESSAGE = "Wrong email or password.";
const SSO_FAILED_MESSAGE = "Could not start sign-in with " + SSO_PROVIDER + ". Try again.";

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [ssoSubmitting, setSsoSubmitting] = React.useState(false);

  const field = {
    border: HAIRLINE,
    borderRadius: brand.radius,
    height: 46,
    backgroundColor: "rgba(0,0,0,0.25)",
    color: brand.primaryColor,
  };
  const label = { color: brand.neutralColor, letterSpacing: "0.18em" };
  const ring =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--vl-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--vl-canvas)]";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data, error: apiError } = await api.POST("/auth/login", {
        body: { email, password },
      });
      if (apiError || !data) {
        // AC-002 / NFR-002: a wrong password and an unregistered email look the same.
        setError(LOGIN_FAILED_MESSAGE);
        return;
      }
      setSessionToken(data.token);
      navigate("chat");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSso() {
    setError("");
    setSsoSubmitting(true);
    try {
      // AC-003: GET /auth/sso/login issues a 302 to the Microsoft authorize endpoint, so
      // this has to be a real browser navigation, not a fetch through the API client --
      // the client would follow the redirect itself and never move the user off this page.
      window.location.assign(`${API_BASE_URL.replace(/\/+$/, "")}/auth/sso/login`);
    } catch {
      setSsoSubmitting(false);
      setError(SSO_FAILED_MESSAGE);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-6"
      style={
        {
          color: brand.primaryColor,
          fontFamily: brand.fontBody,
          "--vl-ring": brand.accentColor,
          "--vl-canvas": brand.backgroundColor,
        } as React.CSSProperties
      }
    >
      <main
        className="w-full max-w-md p-10"
        style={{
          backgroundColor: "rgba(255,255,255,0.04)",
          border: HAIRLINE,
          borderRadius: brand.radius,
        }}
      >
        <h1 className="text-3xl" style={{ fontFamily: brand.fontHeading }}>
          {PRODUCT}
        </h1>
        <div
          aria-hidden
          className="mt-3 h-px w-12"
          style={{ backgroundColor: brand.accentColor }}
        />
        <p className="mt-3 text-xs uppercase" style={label}>
          {SCREEN}
        </p>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
          {error ? (
            <p
              role="alert"
              id="vl-error"
              className="flex items-start gap-2 p-3 text-xs leading-5"
              style={{
                border: "1px solid " + brand.accentColor,
                borderRadius: brand.radius,
                backgroundColor: "rgba(0,0,0,0.30)",
                color: brand.primaryColor,
              }}
            >
              <AlertCircle
                aria-hidden
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                style={{ color: brand.accentColor }}
              />
              <span>{error}</span>
            </p>
          ) : null}
          <div className="space-y-2">
            <label htmlFor="vl-email" className="block text-xs uppercase" style={label}>
              Work email
            </label>
            <input
              id="vl-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "vl-error" : undefined}
              className={"w-full px-3 text-sm outline-none " + ring}
              style={field}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="vl-password" className="block text-xs uppercase" style={label}>
              Password
            </label>
            <input
              id="vl-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "vl-error" : undefined}
              className={"w-full px-3 text-sm outline-none " + ring}
              style={field}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className={
              "h-12 w-full text-xs font-bold uppercase tracking-[0.25em] transition-opacity hover:opacity-90 disabled:opacity-60 " +
              ring
            }
            style={{
              backgroundColor: brand.accentColor,
              color: brand.backgroundColor,
              borderRadius: brand.radius,
            }}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
          <button
            type="button"
            onClick={handleSso}
            disabled={ssoSubmitting}
            className={
              "h-12 w-full text-xs uppercase tracking-[0.18em] transition-colors hover:bg-white/5 disabled:opacity-60 " +
              ring
            }
            style={{ border: HAIRLINE, borderRadius: brand.radius, color: brand.primaryColor }}
          >
            {ssoSubmitting ? "Redirecting..." : `Continue with ${SSO_PROVIDER}`}
          </button>
        </form>
      </main>
    </div>
  );
}
