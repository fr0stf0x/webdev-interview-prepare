"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/components/providers/language-provider";
import type { InterviewQuestion } from "@/lib/content/types";

export function InterviewQuestionList({
  sectionSlug,
  questions,
}: {
  sectionSlug: string;
  questions: InterviewQuestion[];
}) {
  const { lang } = useLanguage();
  const [level, setLevel] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) for (const t of q.tags) set.add(t);
    return Array.from(set).sort();
  }, [questions]);

  const filtered = questions.filter((q) => {
    if (level !== "all" && q.level !== level) return false;
    if (tag !== "all" && !q.tags.includes(tag)) return false;
    return true;
  });

  if (questions.length === 0) {
    return (
      <EmptyState title="Mục này chưa có câu hỏi" description="Nội dung đang được chuẩn hoá, quay lại sau." />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Select value={level} onValueChange={(v) => setLevel(v ?? "all")}>
          <SelectTrigger className="w-[120px]" size="sm">
            <SelectValue placeholder="Level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi level</SelectItem>
            <SelectItem value="mid">Mid</SelectItem>
            <SelectItem value="senior">Senior</SelectItem>
            <SelectItem value="staff">Staff</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tag} onValueChange={(v) => setTag(v ?? "all")}>
          <SelectTrigger className="w-[140px]" size="sm">
            <SelectValue placeholder="Tag" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi tag</SelectItem>
            {allTags.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Không có câu phù hợp" description="Thử bỏ bớt điều kiện lọc." />
      ) : (
        <ul className="space-y-2">
          {filtered.map((q) => (
            <li key={q.id}>
              <Link
                href={`/interview/${sectionSlug}/${q.id}`}
                className="block rounded-lg border px-4 py-3 transition-colors hover:border-foreground/30 active:bg-muted/50"
              >
                <p className="font-medium">{lang === "vi" ? q.vi : q.en}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{q.level}</Badge>
                  {q.tags.map((t) => (
                    <Badge key={t} variant="outline">
                      {t}
                    </Badge>
                  ))}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
