import Link from "next/link";
import { TrendingUp } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
          <TrendingUp className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold tracking-tight">Singleton</span>
      </Link>
      <div className="w-full max-w-md">{children}</div>
      <p className="mt-8 text-center text-xs text-muted-foreground">
        Market data and AI insights are informational only and not financial
        advice.
      </p>
    </div>
  );
}
