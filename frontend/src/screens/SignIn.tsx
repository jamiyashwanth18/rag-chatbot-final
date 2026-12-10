// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Check, Clock, AlertCircle, CheckCircle } = Icons;

const PRODUCT = "RAG CHATBOT_Final";
const SCREEN = "Sign in";
const HAIRLINE = "1px solid rgba(255,255,255,0.10)";
const SSO_PROVIDER = "Microsoft Entra ID";
const SESSION_NOTICE = "Your session ended after 30 minutes without activity. Sign in again to return to the chat.";
const ACCESS_NOTE =
  "Accounts are created by a knowledge base administrator. Ask your supervisor to request one, naming the teams whose procedures and manuals you need to search.";

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [method, setMethod] = React.useState("password");
  const [showAccess, setShowAccess] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const field = { border: HAIRLINE, borderRadius: brand.radius, height: 46, backgroundColor: "rgba(0,0,0,0.25)", color: brand.primaryColor };
  const label = { color: brand.neutralColor, letterSpacing: "0.18em" };
  const ring =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--vl-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--vl-canvas)]";

  function handleSubmit(e) {
    e.preventDefault();
    if (password.trim().length < 8) {
      setError("Email or password not recognised. Check both and try again.");
      return;
    }
    setError("");
    setMethod("password");
    setDone(true);
  }

  function handleSso() {
    setError("");
    setMethod("sso");
    setDone(true);
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-6"
      style={{
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        "--vl-ring": brand.accentColor,
        "--vl-canvas": brand.backgroundColor,
      }}
    >
      <style>{`
        @keyframes vlReveal { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
        .vl-reveal { animation: vlReveal 180ms ease-out both; }
        @media (prefers-reduced-motion: reduce) { .vl-reveal { animation: none; } }
      `}</style>
      <main className="w-full max-w-md p-10" style={{ backgroundColor: "rgba(255,255,255,0.04)", border: HAIRLINE, borderRadius: brand.radius }}>
        <h1 className="text-3xl" style={{ fontFamily: brand.fontHeading }}>{PRODUCT}</h1>
        <div aria-hidden className="mt-3 h-px w-12" style={{ backgroundColor: brand.accentColor }} />
        <p className="mt-3 text-xs uppercase" style={label}>{SCREEN}</p>
        {done ? (
          <div>
            <p role="status" className="mt-8 flex items-start gap-2 text-xl" style={{ fontFamily: brand.fontHeading }}>
              <CheckCircle aria-hidden className="mt-1 h-4 w-4 shrink-0" style={{ color: brand.accentColor }} />
              <span>You are signed in.</span>
            </p>
            <p className="mt-3 text-sm" style={{ color: brand.neutralColor }}>
              {method === "sso"
                ? "Verified through " + SSO_PROVIDER + ". Answers are drawn only from documents tagged to your teams."
                : "Signed in as " + email + ". Answers are drawn only from documents tagged to your teams."}
            </p>
            <button
              type="button"
              onClick={() => navigate("chat")}
              className={"mt-8 h-12 w-full text-xs font-bold uppercase tracking-[0.25em] transition-opacity hover:opacity-90 " + ring}
              style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor, borderRadius: brand.radius }}
            >
              Open the chat
            </button>
          </div>
        ) : (
          <div>
            <p className="mt-6 flex items-start gap-2 p-3 text-xs leading-5" style={{ border: HAIRLINE, borderRadius: brand.radius, color: brand.neutralColor, backgroundColor: "rgba(0,0,0,0.20)", fontVariantNumeric: "tabular-nums" }}>
              <Clock aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{SESSION_NOTICE}</span>
            </p>
            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              {error ? (
                <p
                  role="alert"
                  id="vl-error"
                  className="vl-reveal flex items-start gap-2 p-3 text-xs leading-5"
                  style={{ border: "1px solid " + brand.accentColor, borderRadius: brand.radius, backgroundColor: "rgba(0,0,0,0.30)", color: brand.primaryColor }}
                >
                  <AlertCircle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: brand.accentColor }} />
                  <span>{error}</span>
                </p>
              ) : null}
              <div className="space-y-2">
                <label htmlFor="vl-email" className="block text-xs uppercase" style={label}>Work email</label>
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
                <label htmlFor="vl-password" className="block text-xs uppercase" style={label}>Password</label>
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
                className={"h-12 w-full text-xs font-bold uppercase tracking-[0.25em] transition-opacity hover:opacity-90 " + ring}
                style={{ backgroundColor: brand.accentColor, color: brand.backgroundColor, borderRadius: brand.radius }}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={handleSso}
                className={"h-12 w-full text-xs uppercase tracking-[0.18em] transition-colors hover:bg-white/5 " + ring}
                style={{ border: HAIRLINE, borderRadius: brand.radius, color: brand.primaryColor }}
              >
                Continue with {SSO_PROVIDER}
              </button>
            </form>
          </div>
        )}
        <p className="mt-8 text-xs uppercase" style={label}>
          No account?{" "}
          <button
            type="button"
            onClick={() => setShowAccess(!showAccess)}
            aria-expanded={showAccess}
            aria-controls="vl-access"
            className={"underline underline-offset-4 " + ring}
            style={{ color: brand.accentColor }}
          >
            How to request access
          </button>
        </p>
        {showAccess ? (
          <p id="vl-access" className="vl-reveal mt-3 text-xs leading-5 normal-case" style={{ color: brand.neutralColor }}>
            {ACCESS_NOTE}
          </p>
        ) : null}
      </main>
    </div>
  );
}
