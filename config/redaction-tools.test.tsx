// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import ToolPage, { generateMetadata, generateStaticParams } from "@/app/tools/[slug]/page";
import { getTool } from "./tools";
import { getStation } from "./stations";
import { createWebMcpToolForDefinition } from "@/lib/webmcp/registry";
vi.mock("@/components/ToolWorkspace", () => ({ default: () => null }));
vi.mock("@/components/StructuredData", () => ({ JsonLd: ({ schema }: { schema: unknown }) => <script data-testid="schema" type="application/ld+json">{JSON.stringify(schema)}</script> }));
afterEach(cleanup);
it("exposes the canonical redaction route, JSON station membership and agent/SEO contracts", async () => {
  const tool = getTool("data-redactor")!; expect(tool.id).toBe(tool.slug); expect(getStation("json-data")?.toolList).toContain(tool.id); expect(getStation("json-data")?.toolCount).toBe(48); expect(generateStaticParams()).toContainEqual({ slug: tool.slug });
  expect(await generateMetadata({ params: Promise.resolve({ slug: tool.slug }) })).toMatchObject({ title: tool.seo?.title, alternates: { canonical: "/tools/data-redactor" } });
  const agent = createWebMcpToolForDefinition(tool); expect(agent.name).toBe("codestation_data_redactor"); expect(JSON.stringify(agent.inputSchema)).toContain("rules");
  render(await ToolPage({ params: Promise.resolve({ slug: tool.slug }) })); expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Reviewed Data Redactor");
  expect(screen.getByRole("heading", { name: "What does this tool do?" })).toBeTruthy(); expect(screen.getByRole("heading", { name: "How to use it?" })).toBeTruthy();
  const schemas = JSON.parse(screen.getByTestId("schema").textContent!); expect(schemas.map((schema: { "@type": string }) => schema["@type"])).toEqual(expect.arrayContaining(["SoftwareApplication", "FAQPage", "HowTo"]));
});
