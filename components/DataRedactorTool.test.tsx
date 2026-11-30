// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import DataRedactorTool from "./DataRedactorTool";
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null; onerror: (() => void) | null = null;
  postMessage = vi.fn(); terminate = vi.fn(); constructor() { FakeWorker.all.push(this); }
  reply(data: unknown) { this.onmessage?.({ data }); }
}
beforeEach(() => { localStorage.clear(); FakeWorker.all = []; vi.stubGlobal("Worker", FakeWorker); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("clears pending inspection and ignores late results after source edits", async () => {
  render(<DataRedactorTool />); fireEvent.change(screen.getByLabelText("Input for document-1"), { target: { value: '{"secret":"private-marker"}' } }); fireEvent.click(screen.getByRole("button", { name: "Inspect fields" }));
  await waitFor(() => expect(FakeWorker.all.length).toBe(1)); const request = FakeWorker.all[0].postMessage.mock.calls.find(call => call[0].action === "inspect")![0];
  fireEvent.change(screen.getByLabelText("Input for document-1"), { target: { value: '{"new":1}' } });
  FakeWorker.all[0].reply({ id: request.id, result: { documents: [{ id: "document-1", format: "json", fields: [{ path: ["secret"], count: 1, types: ["string"], suggested: true }] }] } });
  expect(screen.queryByRole("heading", { name: "Choose explicit field rules" })).toBeNull(); expect(JSON.stringify(localStorage)).not.toContain("private-marker");
});
it("terminates private alias state on Clear and on unmount", async () => {
  const view = render(<DataRedactorTool />); fireEvent.click(screen.getByRole("button", { name: "Load redaction example" })); fireEvent.click(screen.getByRole("button", { name: "Inspect fields" }));
  await waitFor(() => expect(FakeWorker.all.length).toBe(1)); fireEvent.click(screen.getByRole("button", { name: "Clear session" })); expect(FakeWorker.all[0].terminate).toHaveBeenCalled(); expect((screen.getByLabelText("Input for document-1") as HTMLTextAreaElement).value).toBe(""); view.unmount();
});
