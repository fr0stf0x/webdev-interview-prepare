import { LocalizedText } from "@/components/localized-text";

export function Footer() {
  return (
    <footer className="border-t py-6 text-center text-xs text-muted-foreground">
      <LocalizedText id="footer" />
    </footer>
  );
}
