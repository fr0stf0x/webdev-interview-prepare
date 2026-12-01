"use client";

import { create, insertMultiple, search as oramaSearch, type Orama } from "@orama/orama";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandDialog as CommandSearchDialog,
  CommandInput,
  CommandList,
} from "@/components/ui/command";
import { Search } from "lucide-react";

interface SearchDoc {
  id: string;
  kind: "interview" | "algo";
  url: string;
  sectionTitle: string;
  title: string;
  snippet: string;
  tags: string[];
  level: string;
}

const SCHEMA = {
  id: "string",
  kind: "string",
  url: "string",
  sectionTitle: "string",
  title: "string",
  snippet: "string",
  tags: "string[]",
  level: "string",
} as const;

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<SearchDoc[]>([]);
  const dbRef = useRef<Orama<typeof SCHEMA> | null>(null);
  const router = useRouter();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        const target = e.target as HTMLElement | null;
        if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!open || dbRef.current) return;
    (async () => {
      const db = create({ schema: SCHEMA });
      const res = await fetch("/search-index.json");
      const docs: SearchDoc[] = await res.json();
      await insertMultiple(db, docs);
      dbRef.current = db;
    })();
  }, [open]);

  useEffect(() => {
    if (!dbRef.current) return;
    if (!term.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing results when the search term is emptied, not derivable without the effect
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const db = dbRef.current;
      if (!db) return;
      const res = await oramaSearch(db, {
        term,
        properties: ["title", "snippet", "tags", "sectionTitle"],
        limit: 20,
      });
      setResults(res.hits.map((h) => h.document as SearchDoc));
    }, 120);
    return () => clearTimeout(timer);
  }, [term]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-2 text-muted-foreground"
        onClick={() => setOpen(true)}
        aria-label="Tìm kiếm"
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">Tìm kiếm</span>
      </Button>
      <CommandSearchDialog open={open} onOpenChange={setOpen} title="Tìm kiếm" description="Tìm câu hỏi phỏng vấn hoặc bài thuật toán">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Tìm câu hỏi, tag, bài thuật toán..." value={term} onValueChange={setTerm} />
          <CommandList>
            <CommandEmpty>{term.trim() ? "Không tìm thấy kết quả." : "Gõ để tìm kiếm."}</CommandEmpty>
            <CommandGroup>
              {results.map((doc) => (
                <CommandItem
                  key={doc.id}
                  value={doc.id}
                  onSelect={() => {
                    setOpen(false);
                    router.push(doc.url);
                  }}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate">{doc.title}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {doc.sectionTitle} · {doc.level}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandSearchDialog>
    </>
  );
}
