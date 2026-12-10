import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./AdminDocuments";

const getMock = vi.fn();
const patchMock = vi.fn();
const postMock = vi.fn();
const deleteMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    GET: (...args: unknown[]) => getMock(...args),
    PATCH: (...args: unknown[]) => patchMock(...args),
    POST: (...args: unknown[]) => postMock(...args),
    DELETE: (...args: unknown[]) => deleteMock(...args),
  },
}));

function document(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: crypto.randomUUID(),
    name: "Confined space entry procedure.pdf",
    uploadedAt: "2026-12-08T09:30:00Z",
    status: "ready",
    roleTeams: [],
    ...overrides,
  };
}

describe("AdminDocuments", () => {
  beforeEach(() => {
    getMock.mockReset();
    patchMock.mockReset();
    postMock.mockReset();
    deleteMock.mockReset();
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

  it("[AC-014] shows an untagged document as having no team tagged", async () => {
    const d = document({ roleTeams: [] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);

    expect(await screen.findByTestId(`document-tags-${d.id}`)).toHaveTextContent("No team tagged");
  });

  it("[AC-014] selecting a document opens an editor with its current tags checked", async () => {
    const d = document({ roleTeams: ["Field Operations", "Safety and Compliance"] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));

    const editor = screen.getByTestId("tag-editor");
    expect(editor).toHaveTextContent(d.name);
    expect(screen.getByTestId("tag-checkbox-Field Operations")).toBeChecked();
    expect(screen.getByTestId("tag-checkbox-Safety and Compliance")).toBeChecked();
  });

  it("[AC-014] assigns a new role/team tag to a document and saves it via the API", async () => {
    const d = document({ roleTeams: [] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));

    fireEvent.change(screen.getByTestId("new-tag-input"), {
      target: { value: "Field Operations" },
    });
    fireEvent.click(screen.getByTestId("add-tag-btn"));
    expect(screen.getByTestId("tag-checkbox-Field Operations")).toBeChecked();
    expect(screen.getByTestId("save-tags-btn")).not.toBeDisabled();

    const updated = { ...d, roleTeams: ["Field Operations"] };
    patchMock.mockResolvedValueOnce({ data: updated, error: undefined });
    fireEvent.click(screen.getByTestId("save-tags-btn"));

    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith(
        "/admin/documents/{id}",
        expect.objectContaining({
          params: { path: { id: d.id } },
          body: { roleTeams: ["Field Operations"] },
        }),
      ),
    );
    const flash = await screen.findByTestId("save-flash");
    expect(flash).toHaveTextContent("Saved. This takes effect on the next query.");
  });

  it("[AC-016] updates a document's tags and saves the change so later queries respect it", async () => {
    const d = document({ roleTeams: ["Field Operations"] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));

    fireEvent.click(screen.getByTestId("tag-checkbox-Field Operations"));
    expect(screen.getByTestId("save-tags-btn")).not.toBeDisabled();

    const updated = { ...d, roleTeams: [] };
    patchMock.mockResolvedValueOnce({ data: updated, error: undefined });
    fireEvent.click(screen.getByTestId("save-tags-btn"));

    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith(
        "/admin/documents/{id}",
        expect.objectContaining({
          params: { path: { id: d.id } },
          body: { roleTeams: [] },
        }),
      ),
    );
    const flash = await screen.findByTestId("save-flash");
    expect(flash).toHaveTextContent(
      "Saved. This document has no team tag, so it will not be retrievable until it is tagged.",
    );
  });

  it("[AC-016] shows an error and leaves the editor open when saving tags fails", async () => {
    const d = document({ roleTeams: ["Field Operations"] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));
    fireEvent.click(screen.getByTestId("tag-checkbox-Field Operations"));

    patchMock.mockResolvedValueOnce({ data: undefined, error: { detail: "nope" } });
    fireEvent.click(screen.getByTestId("save-tags-btn"));

    const alert = await screen.findByTestId("save-error");
    expect(alert).toHaveTextContent("Could not save that change. Try again.");
  });

  it("[AC-020] shows each document's processing status such as queued, processing, ready or failed", async () => {
    const queued = document({ status: "queued" });
    const processing = document({ status: "processing" });
    const ready = document({ status: "ready" });
    const failed = document({ status: "failed" });
    getMock.mockResolvedValueOnce({
      data: { documents: [queued, processing, ready, failed] },
      error: undefined,
    });

    render(<Screen />);

    await screen.findByTestId("documents-list");
    expect(screen.getByTestId(`document-status-${queued.id}`)).toHaveTextContent("queued");
    expect(screen.getByTestId(`document-status-${processing.id}`)).toHaveTextContent("processing");
    expect(screen.getByTestId(`document-status-${ready.id}`)).toHaveTextContent("ready");
    expect(screen.getByTestId(`document-status-${failed.id}`)).toHaveTextContent("failed");
  });

  it("[AC-021] a failed document shows a retry control that is absent for other statuses", async () => {
    const ready = document({ status: "ready" });
    const failed = document({ status: "failed" });
    getMock.mockResolvedValueOnce({ data: { documents: [ready, failed] }, error: undefined });

    render(<Screen />);

    await screen.findByTestId("documents-list");
    expect(screen.getByTestId(`retry-btn-${failed.id}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`retry-btn-${ready.id}`)).not.toBeInTheDocument();
  });

  it("[AC-021] retrying a failed document calls the retry endpoint and updates its status", async () => {
    const failed = document({ status: "failed" });
    getMock.mockResolvedValueOnce({ data: { documents: [failed] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");

    const updated = { ...failed, status: "queued" };
    postMock.mockResolvedValueOnce({ data: updated, error: undefined });
    fireEvent.click(screen.getByTestId(`retry-btn-${failed.id}`));

    await waitFor(() =>
      expect(postMock).toHaveBeenCalledWith(
        "/admin/documents/{id}/retry",
        expect.objectContaining({ params: { path: { id: failed.id } } }),
      ),
    );
    await waitFor(() =>
      expect(screen.getByTestId(`document-status-${failed.id}`)).toHaveTextContent("queued"),
    );
  });

  it("[AC-021] shows an error when retrying a failed document fails", async () => {
    const failed = document({ status: "failed" });
    getMock.mockResolvedValueOnce({ data: { documents: [failed] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");

    postMock.mockResolvedValueOnce({ data: undefined, error: { detail: "nope" } });
    fireEvent.click(screen.getByTestId(`retry-btn-${failed.id}`));

    const alert = await screen.findByTestId("retry-error");
    expect(alert).toHaveTextContent("Could not retry that document. Try again.");
  });

  it("[AC-016] discarding changes restores the document's last saved tags", async () => {
    const d = document({ roleTeams: ["Field Operations"] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));
    fireEvent.click(screen.getByTestId("tag-checkbox-Field Operations"));
    expect(screen.getByTestId("tag-checkbox-Field Operations")).not.toBeChecked();

    fireEvent.click(screen.getByTestId("discard-tags-btn"));
    expect(screen.getByTestId("tag-checkbox-Field Operations")).toBeChecked();
    expect(screen.getByTestId("save-tags-btn")).toBeDisabled();
  });

  it("[AC-017] deleting a document asks for confirmation before calling the delete endpoint", async () => {
    const d = document();
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));

    fireEvent.click(screen.getByTestId(`delete-btn-${d.id}`));
    expect(screen.getByTestId("confirm-delete-btn")).toBeInTheDocument();
    expect(deleteMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("cancel-delete-btn"));
    expect(screen.queryByTestId("confirm-delete-btn")).not.toBeInTheDocument();
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("[AC-017] confirming delete removes the document from the library and it is no longer listed", async () => {
    const d = document();
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));
    fireEvent.click(screen.getByTestId(`delete-btn-${d.id}`));

    deleteMock.mockResolvedValueOnce({ data: { deleted: true }, error: undefined });
    fireEvent.click(screen.getByTestId("confirm-delete-btn"));

    await waitFor(() =>
      expect(deleteMock).toHaveBeenCalledWith(
        "/admin/documents/{id}",
        expect.objectContaining({ params: { path: { id: d.id } } }),
      ),
    );
    const flash = await screen.findByTestId("delete-flash");
    expect(flash).toHaveTextContent(
      "Document deleted. It has been removed from the library and is no longer eligible for retrieval.",
    );
    expect(screen.queryByTestId(`document-row-${d.id}`)).not.toBeInTheDocument();
  });

  it("[AC-017] shows an error and keeps the document listed when deletion fails", async () => {
    const d = document();
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));
    fireEvent.click(screen.getByTestId(`delete-btn-${d.id}`));

    deleteMock.mockResolvedValueOnce({ data: undefined, error: { detail: "nope" } });
    fireEvent.click(screen.getByTestId("confirm-delete-btn"));

    const alert = await screen.findByTestId("delete-error");
    expect(alert).toHaveTextContent("Could not delete that document. Try again.");
    expect(screen.getByTestId(`document-row-${d.id}`)).toBeInTheDocument();
  });

  it("[AC-017] editing a document's name and saving sends the new name to the API", async () => {
    const d = document({ name: "Old procedure.pdf", roleTeams: [] });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    fireEvent.click(screen.getByTestId(`document-row-${d.id}`));

    fireEvent.change(screen.getByTestId("document-name-input"), {
      target: { value: "Updated procedure.pdf" },
    });
    expect(screen.getByTestId("save-tags-btn")).not.toBeDisabled();

    const updated = { ...d, name: "Updated procedure.pdf" };
    patchMock.mockResolvedValueOnce({ data: updated, error: undefined });
    fireEvent.click(screen.getByTestId("save-tags-btn"));

    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith(
        "/admin/documents/{id}",
        expect.objectContaining({
          params: { path: { id: d.id } },
          body: { roleTeams: [], name: "Updated procedure.pdf" },
        }),
      ),
    );
  });

  it("[AC-018] refreshing the list reflects the latest indexed version after a re-upload completes", async () => {
    const d = document({ status: "processing", uploadedAt: "2026-12-08T09:30:00Z" });
    getMock.mockResolvedValueOnce({ data: { documents: [d] }, error: undefined });

    render(<Screen />);
    await screen.findByTestId("documents-list");
    expect(screen.getByTestId(`document-status-${d.id}`)).toHaveTextContent("processing");

    const reIndexed = { ...d, status: "ready", uploadedAt: "2026-12-10T10:00:00Z" };
    getMock.mockResolvedValueOnce({ data: { documents: [reIndexed] }, error: undefined });
    fireEvent.click(screen.getByTestId("refresh-documents-btn"));

    await waitFor(() =>
      expect(screen.getByTestId(`document-status-${d.id}`)).toHaveTextContent("ready"),
    );
    expect(screen.getByTestId(`document-row-${d.id}`)).toHaveTextContent("10 Dec 2026");
  });
});
