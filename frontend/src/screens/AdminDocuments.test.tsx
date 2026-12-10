import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./AdminDocuments";

const getMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
  },
}));

function document(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: crypto.randomUUID(),
    name: "Confined space entry procedure.pdf",
    uploaded_at: "2026-12-08T09:30:00Z",
    status: "ready",
    role_teams: [],
    ...overrides,
  };
}

describe("AdminDocuments", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("[AC-013] shows a loading state while the documents are being fetched", () => {
    getMock.mockReturnValue(new Promise(() => {}));

    render(<Screen />);

    expect(screen.getByTestId("documents-loading")).toHaveTextContent("Loading documents...");
  });

  it("[AC-013] shows an error and lets the admin retry when the list fails to load", async () => {
    getMock.mockResolvedValueOnce({ data: undefined, error: { detail: "nope" } });

    render(<Screen />);

    const alert = await screen.findByTestId("documents-load-error");
    expect(alert).toHaveTextContent("Could not load documents. Try again.");

    getMock.mockResolvedValueOnce({ data: { documents: [document()] }, error: undefined });
    fireEvent.click(screen.getByText("Retry"));

    await screen.findByTestId("documents-list");
  });

  it("[AC-013] shows an empty state when there are no documents", async () => {
    getMock.mockResolvedValueOnce({ data: { documents: [] }, error: undefined });

    render(<Screen />);

    expect(await screen.findByTestId("documents-empty")).toHaveTextContent("No documents yet.");
  });

  it("[AC-013] lists each document's name, upload date and current processing status", async () => {
    const d = document({ name: "Hydrant flow test manual.docx", status: "processing" });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);

    const row = await screen.findByTestId(`document-row-${d.id}`);
    expect(row).toHaveTextContent("Hydrant flow test manual.docx");
    expect(row).toHaveTextContent("8 Dec 2026");
    expect(screen.getByTestId(`document-status-${d.id}`)).toHaveTextContent("processing");
  });
});
