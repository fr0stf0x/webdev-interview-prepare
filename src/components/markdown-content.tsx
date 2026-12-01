import { renderMarkdown } from "@/lib/content/render-markdown";

export async function MarkdownContent({ markdown }: { markdown: string }) {
  const html = await renderMarkdown(markdown);
  return (
    <div
      className="prose prose-sm dark:prose-invert max-w-none [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:p-4 [&_ul]:list-disc [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
