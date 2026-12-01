import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LocalizedText } from "@/components/localized-text";
import { LocalizedValue } from "@/components/localized-value";
import { translate, type TranslationKey } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site-config";

export interface BreadcrumbItem {
  href: string;
  label?: string;
  labelEn?: string;
  labelKey?: TranslationKey;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label ?? (item.labelKey ? translate("vi", item.labelKey) : ""),
      item: new URL(item.href, SITE_URL).toString(),
    })),
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-x-1">
          {items.map((item, index) => (
            <li key={`${item.href}-${index}`} className="flex items-center gap-x-1">
              {index > 0 && <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />}
              <Link
                href={item.href}
                aria-current={index === items.length - 1 ? "page" : undefined}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-1 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-0 sm:min-w-0 sm:justify-start"
              >
                {item.labelKey ? (
                  <LocalizedText id={item.labelKey} />
                ) : (
                  <LocalizedValue vi={item.label ?? ""} en={item.labelEn ?? item.label ?? ""} />
                )}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replaceAll("<", "\\u003c") }}
      />
    </>
  );
}
