import { Activity, Settings } from "lucide-react";
import { formatIstDateTime } from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";

export default function AdminSettings() {
  const activityQuery = trpc.adminInventory.activityLog.useQuery();
  const entries = activityQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <span className="eyebrow">ADMINISTRATION</span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
          Settings &amp; activity log
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground m-0">
          Review recent administrative actions recorded across the studio (IST).
        </p>
      </div>

      {/* Store Settings Note */}
      <section className="glass-card p-5 flex items-start gap-3.5">
        <div
          className="w-10 h-10 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <Settings size={18} />
        </div>
        <div>
          <h3 className="font-display text-base font-bold tracking-tight text-foreground m-0">
            Store settings
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 mb-0">
            Store settings come later.
          </p>
        </div>
      </section>

      {activityQuery.isError && (
        <div className="form-alert error" role="alert">
          {activityQuery.error.message || "Unable to load activity log."}
        </div>
      )}

      {/* Read-only Activity Log */}
      <section className="glass-card overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line)] flex items-center gap-2.5">
          <Activity size={17} className="text-[#0057ff]" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-bold tracking-tight m-0">
              Activity log
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-0">
              Last 100 admin audit entries (read-only).
            </p>
          </div>
        </div>

        {activityQuery.isLoading ? (
          <div className="p-6 space-y-3" aria-label="Loading activity log">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-line !h-10 !w-full" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-muted-foreground m-0">
              No admin activity recorded yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 text-[11px] font-display font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Target type</th>
                  <th className="py-3.5 px-4">Target ID</th>
                  <th className="py-3.5 px-4">Date (IST)</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-[var(--line)]/60"
                  >
                    <td className="py-3 px-4 font-display font-semibold text-foreground whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="py-3 px-4 text-xs uppercase font-display tracking-wider text-muted-foreground whitespace-nowrap">
                      {entry.targetType}
                    </td>
                    <td className="py-3 px-4 text-xs text-foreground whitespace-nowrap">
                      <code>{entry.targetId}</code>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatIstDateTime(entry.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
