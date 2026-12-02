"use client";

import { create, insertMultiple, search as oramaSearch, type Orama } from "@orama/orama";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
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
import { useLanguage } from "@/components/providers/language-provider";

interface SearchDoc {
  id: string;
  kind: "interview" | "algo";
  url: string;
  sectionTitleVi: string;
  sectionTitleEn: string;
  titleVi: string;
  titleEn: string;
  snippetVi: string;
  snippetEn: string;
  tags: string[];
  level: string;
}

const SCHEMA = {
  id: "string",
  kind: "string",
  url: "string",
  sectionTitleVi: "string",
  sectionTitleEn: "string",
  titleVi: "string",
  titleEn: "string",
  snippetVi: "string",
  snippetEn: "string",
  tags: "string[]",
  level: "string",
} as const;

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<SearchDoc[]>([]);
  const [db, setDb] = useState<Orama<typeof SCHEMA> | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const loadPromiseRef = useRef<Promise<void> | null>(null);
  const router = useRouter();
  const { lang, t } = useLanguage();

  // router.push() đổi hash trên cùng pathname bằng history.pushState nên không phát "hashchange";
  // khi đích nằm ở trang hiện tại thì điều hướng hash gốc để card follow-up tự mở và cuộn tới.
  const openResult = useCallback(
    (url: string) => {
      const target = new URL(url, window.location.href);
      if (target.pathname !== window.location.pathname || !target.hash) {
        router.push(url);
        return;
      }
      if (window.location.hash === target.hash) {
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      } else {
        window.location.hash = target.hash;
      }
    },
    [router],
  );

  const loadIndex = useCallback(() => {
    if (db || loadPromiseRef.current) return loadPromiseRef.current ?? Promise.resolve();

    setStatus("loading");
    const promise = (async () => {
      try {
        const nextDb = create({ schema: SCHEMA });
        const res = await fetch("/search-index.json");
        if (!res.ok) throw new Error(`Search index returned ${res.status}`);
        const docs: SearchDoc[] = await res.json();
        await insertMultiple(nextDb, docs);
        setDb(nextDb);
        setStatus("ready");
      } catch {
        setStatus("error");
      } finally {
        loadPromiseRef.current = null;
      }
    })();
    loadPromiseRef.current = promise;
    return promise;
  }, [db]);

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
    if (!open || db) return;
    void loadIndex();
  }, [db, loadIndex, open]);

  useEffect(() => {
    if (!db) return;
    if (!term.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing results when the search term is emptied, not derivable without the effect
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await oramaSearch(db, {
        term,
        properties: ["titleVi", "titleEn", "snippetVi", "snippetEn", "tags", "sectionTitleVi", "sectionTitleEn"],
        limit: 20,
      });
      setResults(res.hits.map((h) => h.document as SearchDoc));
    }, 120);
    return () => clearTimeout(timer);
  }, [db, term]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="gap-2 text-muted-foreground"
        onClick={() => setOpen(true)}
        onMouseEnter={() => void loadIndex()}
        onFocus={() => void loadIndex()}
        aria-label={t("search")}
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">{t("search")}</span>
      </Button>
      <CommandSearchDialog open={open} onOpenChange={setOpen} title={t("search")} description={t("searchDescription")}>
        <Command shouldFilter={false}>
          <CommandInput placeholder={t("searchPlaceholder")} value={term} onValueChange={setTerm} />
          <CommandList>
            <CommandEmpty>
              {status === "loading" || status === "idle"
                ? t("searchLoading")
                : status === "error"
                  ? t("searchError")
                  : term.trim()
                    ? t("searchEmpty")
                    : t("searchPrompt")}
            </CommandEmpty>
            <CommandGroup>
              {results.map((doc) => (
                <CommandItem
                  key={doc.id}
                  value={doc.id}
                  onSelect={() => {
                    setOpen(false);
                    openResult(doc.url);
                  }}
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate">{lang === "vi" ? doc.titleVi : doc.titleEn}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {lang === "vi" ? doc.sectionTitleVi : doc.sectionTitleEn} · {doc.level}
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
