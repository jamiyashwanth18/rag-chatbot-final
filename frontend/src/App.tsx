import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";

import SignIn from "@/screens/SignIn";
import Chat from "@/screens/Chat";
import Documents from "@/screens/Documents";
import AdminDocuments from "@/screens/AdminDocuments";
import AdminUsers from "@/screens/AdminUsers";
import AdminAuditLogs from "@/screens/AdminAuditLogs";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// The screens behind sign-in render inside the side menu. Login and the other
// screens shown before sign-in render on their own, with no menu around them.
function Shell() {
  return (
    <div className="flex min-h-screen">
      <aside
        className="w-56 shrink-0 border-r p-4"
        style={{
          backgroundColor: "var(--brand-surface)",
          borderColor: "var(--brand-border)",
        }}
      >
        <p
          className="mb-4 px-3 text-sm font-semibold"
          style={{ fontFamily: "var(--brand-font-heading)" }}
        >
          {"RAG CHATBOT_Final"}
        </p>
        <nav className="flex flex-col gap-1">
          <NavLink to="/chat" className={navLinkClass}>
            {"Chat"}
          </NavLink>
          <NavLink to="/documents" className={navLinkClass}>
            {"Document library"}
          </NavLink>
          <NavLink to="/admin-documents" className={navLinkClass}>
            {"Manage documents"}
          </NavLink>
          <NavLink to="/admin-users" className={navLinkClass}>
            {"Users and teams"}
          </NavLink>
          <NavLink to="/admin-audit-logs" className={navLinkClass}>
            {"Audit log"}
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignIn />} />
      <Route element={<Shell />}>
        <Route path="/chat" element={<Chat />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/admin-documents" element={<AdminDocuments />} />
        <Route path="/admin-users" element={<AdminUsers />} />
        <Route path="/admin-audit-logs" element={<AdminAuditLogs />} />
      </Route>
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
}
