// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ToolPage, { generateStaticParams } from "@/app/tools/[slug]/page";
import { getTool } from "./tools";
import { getStation } from "./stations";
import { createWebMcpToolForDefinition } from "@/lib/webmcp/registry";
vi.mock("@/components/ToolWorkspace", () => ({ default: () => null }));
vi.mock("@/components/StructuredData", () => ({ JsonLd: ({ schema }: { schema: unknown }) => <script data-testid="structured-data" type="application/ld+json">{JSON.stringify(schema)}</script> }));
afterEach(cleanup);
it("registers the HAR canonical route, station membership, factual sections and public structured data", async () => {
  const tool = getTool("har-analyzer")!; expect(tool.id).toBe(tool.slug); expect(getStation("api")?.toolList).toContain(tool.id); expect(generateStaticParams()).toContainEqual({ slug: tool.slug });
  expect(createWebMcpToolForDefinition(tool).name).toBe("codestation_har_analyzer");
  render(await ToolPage({ params: Promise.resolve({ slug: tool.slug }) }));
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("HAR Network Analyzer");
  expect(screen.getByRole("heading", { name: "What does this tool do?" })).toBeTruthy(); expect(screen.getByRole("heading", { name: "How to use it?" })).toBeTruthy();
  const schemas = JSON.parse(screen.getByTestId("structured-data").textContent!);
  expect(schemas.map((schema: { "@type": string }) => schema["@type"])).toEqual(expect.arrayContaining(["SoftwareApplication", "HowTo", "FAQPage"]));
  expect(schemas[0].url).toBe("https://codestation.in/tools/har-analyzer"); expect(schemas[0].offers.price).toBe("0");
});
