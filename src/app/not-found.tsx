import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LocalizedText } from "@/components/localized-text";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-5xl font-bold">404</p>
      <h1 className="text-lg font-semibold"><LocalizedText id="notFoundTitle" /></h1>
      <p className="text-sm text-muted-foreground">
        <LocalizedText id="notFoundDescription" />
      </p>
      <Button render={<Link href="/" />}><LocalizedText id="backHome" /></Button>
    </div>
  );
}
