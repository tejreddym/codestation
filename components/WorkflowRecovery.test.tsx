// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorkflowBuilder from "./WorkflowBuilder";
import { executeWorkflowStep } from "@/lib/workbench/workflows";
vi.mock("@/lib/workbench/workflows", async importOriginal => ({ ...await importOriginal<typeof import("@/lib/workbench/workflows")>(), executeWorkflowStep: vi.fn() }));
vi.mock("./BannerAd", () => ({ default: () => null }));
const execute = vi.mocked(executeWorkflowStep);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); execute.mockReset(); window.location.hash = `recipe=${encodeURIComponent(JSON.stringify({ version: 2, source: "json", steps: ["json-formatter", "json-minifier"] }))}`; });
afterEach(() => { cleanup(); window.location.hash = ""; });
describe("Workflow checkpoint recovery", () => {
  it("retries only failed and later steps, preserving successful results in memory", async () => {
    execute.mockResolvedValueOnce('{"a":1}').mockRejectedValueOnce(new Error("Temporary local failure")).mockResolvedValueOnce('{"a":1}');
    render(<WorkflowBuilder />);
    fireEvent.click(screen.getByRole("button", { name: /Run All Steps/ }));
    const retry = await screen.findByRole("button", { name: "Retry / resume from step 2" });
    expect(screen.getByText(/Pipeline stopped: Step 2/)).toBeTruthy();
    fireEvent.click(retry);
    await waitFor(() => expect(screen.getByText(/Pipeline complete in/)).toBeTruthy());
    expect(execute.mock.calls.map(call => call[0])).toEqual(["json-formatter", "json-minifier", "json-minifier"]);
    expect(execute.mock.calls[2][1]).toBe('{"a":1}');
    expect(screen.queryByRole("button", { name: /Retry \/ resume/ })).toBeNull();
    expect(JSON.stringify(sessionStorage)).not.toContain('"a"');
  });
  it("clears a checkpoint when original input changes", async () => {
    execute.mockResolvedValueOnce('{"a":1}').mockRejectedValueOnce(new Error("Local failure"));
    render(<WorkflowBuilder />); fireEvent.click(screen.getByRole("button", { name: /Run All Steps/ }));
    await screen.findByRole("button", { name: "Retry / resume from step 2" });
    fireEvent.change(screen.getByLabelText("JSON Input Data"), { target: { value: '{"changed":true}' } });
    expect(screen.queryByRole("button", { name: /Retry \/ resume/ })).toBeNull();
  });
  it("keeps a valid prefix when importing a replacement for the failed step", async () => {
    execute.mockResolvedValueOnce('{"a":1}').mockRejectedValueOnce(new Error("Local failure")).mockResolvedValueOnce('{"a":1}');
    render(<WorkflowBuilder />); fireEvent.click(screen.getByRole("button", { name: /Run All Steps/ }));
    await screen.findByRole("button", { name: "Retry / resume from step 2" });
    fireEvent.change(screen.getByLabelText("Paste Recipe JSON"), { target: { value: JSON.stringify({ version: 2, source: "json", steps: ["json-formatter", "json-key-sorter"] }) } });
    fireEvent.click(screen.getByRole("button", { name: "Import Recipe JSON" }));
    fireEvent.click(screen.getByRole("button", { name: "Retry / resume from step 2" }));
    await waitFor(() => expect(execute).toHaveBeenCalledTimes(3));
    expect(execute.mock.calls[2][0]).toBe("json-key-sorter");
  });
});
