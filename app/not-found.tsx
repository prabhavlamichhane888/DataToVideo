import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <span className="text-brand text-sm font-semibold tracking-widest uppercase">
        404
      </span>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
        Page not found
      </h1>
      <p className="text-muted-foreground mt-4 max-w-md text-base">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg" className="bg-brand hover:bg-brand-dark text-white">
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="border-brand-border text-brand hover:bg-brand-muted">
          <Link href="/templates">Browse templates</Link>
        </Button>
      </div>
    </main>
  );
}
