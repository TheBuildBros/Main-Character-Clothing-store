import type { ReactNode } from "react";
import { Redirect } from "wouter";
import { trpc } from "@/lib/trpc";

export function AdminGuard({ children }: { children: ReactNode }) {
  const adminMeQuery = trpc.adminAuth.me.useQuery(undefined, {
    retry: false,
  });

  if (adminMeQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <div
          className="glass-card px-8 py-10 text-center max-w-sm w-full flex flex-col items-center gap-4"
          role="status"
          aria-live="polite"
        >
          <span
            className="w-8 h-8 rounded-full border-[3px] border-[#0057ff]/25 border-t-[#0057ff] animate-spin"
            aria-hidden="true"
          />
          <p className="font-display text-sm font-bold tracking-wide uppercase text-foreground m-0">
            Checking access...
          </p>
        </div>
      </div>
    );
  }

  if (adminMeQuery.isError || !adminMeQuery.data) {
    return <Redirect to="/admin/login" />;
  }

  return <>{children}</>;
}
