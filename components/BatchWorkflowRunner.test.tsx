// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import BatchWorkflowRunner from "./BatchWorkflowRunner";
const recipe = { version: 2 as const, source: "json" as const, steps: ["json-formatter"] };
class LocalWorker {
  static all: LocalWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null; onerror: (() => void) | null = null;
  terminate = vi.fn(); postMessage = vi.fn();
  constructor() { LocalWorker.all.push(this); }
  reply(data: unknown) { this.onmessage?.({ data }); }
}
beforeEach(() => { localStorage.clear(); LocalWorker.all = []; vi.stubGlobal("Worker", LocalWorker); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("keeps successful files while retrying a failed file independently", async () => {
  render(<BatchWorkflowRunner recipe={recipe} onRecipeChange={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Batch input files"), { target: { files: [new File(['{"a":1}'], "a.json"), new File(["{"], "b.json")] } });
  fireEvent.click(screen.getByRole("button", { name: "Run batch" }));
  await waitFor(() => expect(LocalWorker.all.length).toBe(1));
  LocalWorker.all[0].reply({ result: { output: '{"a":1}', format: "json", bytes: 7, durationMs: 1 } });
  await waitFor(() => expect(LocalWorker.all.length).toBe(2)); LocalWorker.all[1].reply({ error: "Step 1: Invalid JSON" });
  await screen.findByText("1 of 2 files succeeded.");
  const first = screen.getByRole("listitem", { name: "Batch file 1: a.json" }); expect(within(first).getByText("success")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Replace input for file 2"), { target: { files: [new File(['{"b":2}'], "fixed.json")] } });
  fireEvent.click(screen.getByRole("button", { name: "Retry file 2" }));
  await waitFor(() => expect(LocalWorker.all.length).toBe(3)); LocalWorker.all[2].reply({ result: { output: '{"b":2}', format: "json", bytes: 7, durationMs: 1 } });
  await screen.findByText("2 of 2 files succeeded."); expect(LocalWorker.all[0].postMessage).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(localStorage)).not.toContain('"a"');
});
it("cancels work and ignores late worker completion after Clear", async () => {
  render(<BatchWorkflowRunner recipe={recipe} onRecipeChange={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Batch input files"), { target: { files: [new File(["{}"], "a.json")] } }); fireEvent.click(screen.getByRole("button", { name: "Run batch" }));
  await waitFor(() => expect(LocalWorker.all.length).toBe(1)); fireEvent.click(screen.getByRole("button", { name: "Clear batch" }));
  LocalWorker.all[0].reply({ result: { output: "stale-private-result", format: "text", bytes: 20, durationMs: 1 } });
  expect(LocalWorker.all[0].terminate).toHaveBeenCalled(); expect(screen.queryByRole("listitem")).toBeNull(); expect(screen.queryByText(/stale-private/)).toBeNull();
});
