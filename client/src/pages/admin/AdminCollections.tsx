import { Layers } from "lucide-react";

export default function AdminCollections() {
  return (
    <div className="space-y-6">
      <div>
        <span className="eyebrow">MERCHANDISING</span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
          Collections
        </h2>
      </div>

      <section className="glass-card px-6 sm:px-10 py-14 text-center max-w-xl mx-auto space-y-3">
        <div
          className="w-12 h-12 mx-auto rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center"
          aria-hidden="true"
        >
          <Layers size={22} />
        </div>
        <h3 className="font-display text-xl font-bold tracking-tight text-foreground m-0">
          Collections come next
        </h3>
        <p className="text-sm text-muted-foreground m-0">
          Curated collection tools will be added in an upcoming step.
        </p>
      </section>
    </div>
  );
}
