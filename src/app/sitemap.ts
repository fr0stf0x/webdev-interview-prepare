import type { MetadataRoute } from "next";
import { getAlgoSections, getInterviewSections } from "@/lib/content/loader";
import { SITE_URL } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const interviewSections = getInterviewSections();
  const algoSections = getAlgoSections();

  const entries: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/interview`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/algo`, changeFrequency: "weekly", priority: 0.8 },
  ];

  for (const section of interviewSections) {
    entries.push({ url: `${SITE_URL}/interview/${section.slug}`, changeFrequency: "weekly", priority: 0.7 });
    for (const q of section.questions) {
      entries.push({ url: `${SITE_URL}/interview/${section.slug}/${q.id}`, changeFrequency: "monthly", priority: 0.5 });
    }
  }

  for (const section of algoSections) {
    entries.push({ url: `${SITE_URL}/algo/${section.slug}`, changeFrequency: "weekly", priority: 0.7 });
    for (const q of section.questions) {
      entries.push({ url: `${SITE_URL}/algo/${section.slug}/${q.id}`, changeFrequency: "monthly", priority: 0.5 });
    }
  }

  return entries;
}
