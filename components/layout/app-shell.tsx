import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";

interface AppShellProps {
  user: {
    name: string;
    email: string;
  };
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar user={user} />
      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 px-4 py-6 pb-20 sm:px-6 md:pb-8">
          {children}
          <footer className="mt-12 border-t border-border/60 pt-5 text-xs text-muted-foreground">
            <p>
              Market quotes and charts may be delayed; timestamps indicate the
              latest quote update. AI summaries and alerts are informational
              only and do not constitute financial advice.
            </p>
          </footer>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
