"use client";
import { useRef } from "react";
import { searchExamples } from "@/config/search-aliases";
import { Button } from "./ui/Button";

export default function SearchExamples({ onSelect, inputId }: { onSelect: (text: string) => void; inputId?: string }) {
  const details = useRef<HTMLDetailsElement>(null);
  return <details className="search-examples" ref={details}>
    <summary>Try an example</summary>
    <div className="actions">{searchExamples.map(example => <Button key={example.name} size="sm" onClick={() => {
      onSelect(example.text);
      if (details.current) details.current.open = false;
      if (inputId) document.getElementById(inputId)?.focus();
    }}>{example.name}</Button>)}</div>
    <p>Examples fill the search field. Select a suggestion to continue; nothing runs automatically.</p>
  </details>;
}
