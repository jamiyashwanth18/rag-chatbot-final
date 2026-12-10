import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-sm text-red-600",
    field: "flex flex-col gap-2",
    form: "flex flex-col gap-5",
    input:
      "w-full rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2.5 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)]",
    label: "text-[11px] uppercase tracking-[0.12em] text-[var(--brand-fg-muted)]",
    link: "text-sm text-[var(--brand-accent)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] rounded-[var(--brand-radius)]",
    notice:
      "mt-4 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2 text-xs text-[var(--brand-fg-muted)]",
    root: "mx-auto w-full max-w-md rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-surface)] p-8 text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)]",
    sso: "mt-6 flex flex-col gap-3 border-t border-[var(--brand-border)] pt-6",
    ssoButton:
      "inline-flex w-full items-center justify-center gap-2 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-4 py-2.5 text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    submit:
      "mt-2 inline-flex w-full items-center justify-center rounded-[var(--brand-radius)] bg-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium text-[var(--brand-bg)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    title: "mb-6 text-3xl text-[var(--brand-primary)] font-[family-name:var(--brand-font-heading)]",
  },
  DataForm: {
    actions: "flex items-center justify-end gap-3 border-t border-[var(--brand-border)] pt-6",
    checkbox:
      "h-4 w-4 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] accent-[var(--brand-accent)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    error: "text-sm text-red-600",
    field: "flex flex-col gap-2",
    input:
      "w-full rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2.5 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)]",
    label: "text-[11px] uppercase tracking-[0.12em] text-[var(--brand-fg-muted)]",
    notice:
      "rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2 text-xs text-[var(--brand-fg-muted)]",
    root: "w-full rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-surface)] p-8 text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)] flex flex-col gap-6",
    select:
      "w-full rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2.5 text-sm text-[var(--brand-fg)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)]",
    submit:
      "inline-flex items-center justify-center rounded-[var(--brand-radius)] bg-[var(--brand-accent)] px-5 py-2.5 text-sm font-medium text-[var(--brand-bg)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-surface)]",
    textarea:
      "w-full min-h-28 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2.5 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)]",
  },
  DataList: {
    action:
      "inline-flex items-center justify-center rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-1.5 text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    badge:
      "inline-flex items-center rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-2 py-0.5 text-[11px] uppercase tracking-[0.12em] text-[var(--brand-fg-muted)]",
    empty: "px-6 py-16 text-center text-sm text-[var(--brand-fg-muted)]",
    error: "px-6 py-10 text-center text-sm text-red-600",
    image:
      "h-12 w-12 shrink-0 rounded-[var(--brand-radius)] border border-[var(--brand-border)] object-cover bg-[var(--brand-bg)]",
    item: "flex items-center gap-4 px-6 py-4 transition-colors hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    itemMeta: "ml-auto text-xs uppercase tracking-[0.12em] text-[var(--brand-accent)]",
    itemSubtitle: "text-sm text-[var(--brand-fg-muted)]",
    itemTitle: "text-base text-[var(--brand-primary)] font-[family-name:var(--brand-font-heading)]",
    list: "divide-y divide-[var(--brand-border)] border-t border-[var(--brand-border)]",
    root: "w-full rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)] overflow-hidden",
    search:
      "w-full max-w-sm m-6 rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)]",
    skeleton: "mx-6 my-4 h-12 animate-pulse rounded-[var(--brand-radius)] bg-[var(--brand-hover)]",
  },
  DataTable: {
    cell: "px-6 py-4 align-middle text-[var(--brand-fg)]",
    empty: "px-6 py-16 text-center text-sm text-[var(--brand-fg-muted)]",
    error: "px-6 py-10 text-center text-sm text-red-600",
    filter:
      "rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2 text-sm text-[var(--brand-fg)] hover:border-[var(--brand-accent)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    head: "border-b border-[var(--brand-border)] bg-[var(--brand-bg)]",
    headCell:
      "px-6 py-3 text-left text-[11px] uppercase tracking-[0.12em] text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    pageButton:
      "inline-flex h-9 min-w-9 items-center justify-center rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] disabled:opacity-40",
    pagination:
      "flex items-center justify-between gap-4 px-6 py-4 border-t border-[var(--brand-border)] text-sm text-[var(--brand-fg-muted)]",
    root: "w-full rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)] overflow-hidden",
    row: "border-b border-[var(--brand-border)] transition-colors hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]",
    search:
      "w-full max-w-xs rounded-[var(--brand-radius)] border border-[var(--brand-border)] bg-[var(--brand-bg)] px-3 py-2 text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:border-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:border-[var(--brand-accent)]",
    skeleton: "h-4 w-full animate-pulse rounded-[var(--brand-radius)] bg-[var(--brand-hover)]",
    table: "w-full border-collapse text-sm",
    toolbar:
      "flex flex-wrap items-center justify-between gap-4 px-6 py-5 border-b border-[var(--brand-border)]",
  },
};
