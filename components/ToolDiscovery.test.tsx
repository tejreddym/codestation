// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tools } from "@/config/tools";
import HomeSearch from "./HomeSearch";
import ToolCatalog from "./ToolCatalog";
import DirectoryBrowser from "./DirectoryBrowser";
import { WorkbenchProvider, useWorkbench } from "./WorkbenchProvider";
import CommandPalette from "./CommandPalette";
import DateTimeStation from "./DateTimeStation";
import CronStation from "./CronStation";
import SqlDatabaseStation from "./SqlDatabaseStation";
import MarkdownStation from "./MarkdownStation";
import NetworkStation from "./NetworkStation";
import ExtendedStation from "./ExtendedStation";
import { ConverterSessionProvider } from "./ConverterSession";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("./useSafeNavigation", () => ({ useSafePathname: () => "/", useSafeRouter: () => ({ push }) }));
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); push.mockClear(); });
afterEach(cleanup);

function Pending() {
  const { pending } = useWorkbench();
  return <output data-testid="queued-input">{pending ? JSON.stringify({ slug: pending.slug, text: pending.text }) : ""}</output>;
}
function Queue({ slug, text }: { slug: string; text: string }) {
  const { queueInput } = useWorkbench();
  return <button onClick={() => queueInput(slug, text)}>Queue input</button>;
}

describe("Native search and detection", () => {
  it.each(["home", "directory", "station", "palette"])("%s carries multiline pasted input exactly in memory", async surface => {
    const text = '  {\n "secret": "private-test-value",\n "lines": [1, 2]\n}\n';
    const component = surface === "home" ? <HomeSearch tools={tools} /> : surface === "directory" ? <DirectoryBrowser tools={[...tools]} />
      : surface === "station" ? <ToolCatalog name="JSON" tools={tools.filter(tool => tool.category === "JSON & Data")} /> : <CommandPalette />;
    render(<WorkbenchProvider>{component}<Pending /></WorkbenchProvider>);
    if (surface === "palette") fireEvent.click(screen.getByRole("button", { name: /open command palette/i }));
    const field = surface === "home" || surface === "palette" ? await screen.findByRole("combobox")
      : surface === "directory" ? screen.getByRole("searchbox") : screen.getByRole("textbox");
    fireEvent.paste(field, { clipboardData: { getData: () => text } });
    expect(screen.getByText(/Looks like JSON/)).toBeTruthy();
    if (surface === "palette") fireEvent.click(screen.getByRole("option", { name: /JSON Formatter/ }));
    else if (surface === "home") fireEvent.keyDown(field, { key: "Enter" });
    else fireEvent.click(screen.getByRole("link", { name: /JSON Formatter/ }));
    await waitFor(() => expect(JSON.parse(screen.getByTestId("queued-input").textContent!)).toEqual({ slug: "json-formatter", text }));
    expect(push).toHaveBeenCalledWith("/tools/json-formatter");
    expect(sessionStorage.length).toBe(0);
    expect(JSON.stringify(localStorage)).not.toContain("private-test-value");
  });
  it("bounds detection, clears stale suggestions, and does not intercept normal paste shortcuts", () => {
    render(<WorkbenchProvider><HomeSearch tools={tools} /><Pending /></WorkbenchProvider>);
    const field = screen.getByRole("combobox");
    fireEvent.change(field, { target: { value: "#abc" } });
    expect(screen.getByText(/Looks like Hex Color/)).toBeTruthy();
    fireEvent.change(field, { target: { value: "x".repeat(200001) } });
    expect(screen.getByText(/support up to 200,000/)).toBeTruthy();
    expect(screen.queryByText(/Looks like/)).toBeNull();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.queryByRole("listbox")).toBeNull();
    const event = new KeyboardEvent("keydown", { key: "v", ctrlKey: true, shiftKey: true, cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
  it("retires old content-bearing session history without storing new input", () => {
    sessionStorage.setItem("codestation_pending_input", "old private input");
    sessionStorage.setItem("codestation_triage_history", "old private history");
    render(<WorkbenchProvider><Pending /></WorkbenchProvider>);
    expect(sessionStorage.length).toBe(0);
  });
});

describe("Suggested tool handoff adapters", () => {
  const fixtures = [
    { slug: "unix-milliseconds-converter", text: "1728000000000", field: "Timestamp in milliseconds", component: <DateTimeStation toolId="unix-milliseconds-converter" /> },
    { slug: "cron-explainer", text: "*/5 * * * *", field: "Cron expression", component: <CronStation toolId="cron-explainer" /> },
    { slug: "sql-formatter", text: "SELECT id FROM users", field: "SQL text", component: <SqlDatabaseStation toolId="sql-formatter" /> },
    { slug: "markdown-preview", text: "# Heading\n\n```js\nlet x=1;\n```", field: "Markdown text", component: <MarkdownStation toolId="markdown-preview" /> },
    { slug: "conflict-parse", text: "<<<<<<< HEAD\na\n=======\nb\n>>>>>>> branch", field: "Conflict File Content", component: <ExtendedStation toolId="conflict-parse" /> },
    { slug: "cidr-calculator", text: "10.10.0.0/24", field: "IPv4 Address & CIDR Prefix", component: <NetworkStation toolId="cidr-calculator" /> },
  ];
  it.each(fixtures)("$slug fills its actual input without auto-running", async ({ slug, text, field, component }) => {
    render(<ConverterSessionProvider><WorkbenchProvider><Queue slug={slug} text={text} />{component}</WorkbenchProvider></ConverterSessionProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Queue input" }));
    const input = screen.getByLabelText(field) as HTMLInputElement;
    await waitFor(() => expect(input.value).toBe(text));
    expect(screen.queryByText("Result ready.")).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });
});
