import Link from "next/link";
import { LanguageToggle } from "@/components/language-toggle";
import { SearchDialog } from "@/components/search-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE_NAME } from "@/lib/site-config";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
        <Link
          href="/"
          className="inline-flex min-h-[44px] min-w-0 items-center truncate text-sm font-semibold sm:min-h-0 sm:text-base"
        >
          {SITE_NAME}
        </Link>
        <div className="flex items-center gap-[8px]">
          <SearchDialog />
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
