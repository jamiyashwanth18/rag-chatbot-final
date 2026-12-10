import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import Screen from "./Documents";

const postMock = vi.fn();

vi.mock("@/api/client", () => ({
  api: {
    POST: (...args: unknown[]) => postMock(...args),
  },
}));

function pickFile(name: string, type: string) {
  const file = new File(["contents"], name, { type });
  fireEvent.change(screen.getByTestId("file-input"), { target: { files: [file] } });
  return file;
}

describe("Documents", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("[AC-011] uploads a supported file and shows an immediate confirmation", async () => {
    const doc = {
      id: crypto.randomUUID(),
      name: "safety-manual.pdf",
      uploaded_at: "2026-12-10T12:00:00Z",
      status: "queued",
      role_teams: [],
    };
    postMock.mockResolvedValueOnce({ data: doc, error: undefined });

    render(<Screen />);
    pickFile("safety-manual.pdf", "application/pdf");
    expect(screen.getByTestId("upload-btn")).not.toBeDisabled();

    fireEvent.click(screen.getByTestId("upload-btn"));

    await waitFor(() => expect(postMock).toHaveBeenCalledTimes(1));
    expect(postMock).toHaveBeenCalledWith(
      "/documents",
      expect.objectContaining({ body: expect.objectContaining({ file: expect.any(File) }) }),
    );

    const success = await screen.findByTestId("upload-success");
    expect(success).toHaveTextContent("safety-manual.pdf is stored and queued for ingestion.");
  });

  it("[AC-012] shows the unsupported-format rejection naming the supported formats", async () => {
    postMock.mockResolvedValueOnce({
      data: undefined,
      error: {
        detail:
          "Unsupported file type. Supported formats are PDF, Word (.doc/.docx) and plain text.",
      },
    });

    render(<Screen />);
    pickFile("notes.pptx", "application/vnd.ms-powerpoint");
    fireEvent.click(screen.getByTestId("upload-btn"));

    const alert = await screen.findByTestId("upload-error");
    expect(alert).toHaveTextContent(
      "Unsupported file type. Supported formats are PDF, Word (.doc/.docx) and plain text.",
    );
    expect(screen.queryByTestId("upload-success")).not.toBeInTheDocument();
  });

  it("[AC-011] disables the upload button until a file is chosen", () => {
    render(<Screen />);
    expect(screen.getByTestId("upload-btn")).toBeDisabled();
  });
});
