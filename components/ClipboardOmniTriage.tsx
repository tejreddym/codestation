"use client";

import { tools } from "@/config/tools";
import ToolCatalog from "./ToolCatalog";

/** The workbench uses the same native search and memory-only suggestions as stations. */
export default function ClipboardOmniTriage() {
  return <ToolCatalog name="Workbench" heading="Find a tool" tools={tools} searchOnly
    description="Search by name or paste structured text to find a compatible tool. Select a suggestion to fill its input; nothing runs automatically." />;
}
