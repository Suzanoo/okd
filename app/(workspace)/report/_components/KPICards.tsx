import type { KpiResult } from "@/types/report";

function Card({
  title,
  value,
  tone = "neutral",
}: {
  title: string;
  value: string;
  tone?: "neutral" | "good" | "bad" | "blue" | "green";
}) {
  const color =
    tone === "blue"
      ? "text-accent"
      : tone === "green"
        ? "text-success"
        : tone === "good"
          ? "text-success"
          : tone === "bad"
            ? "text-danger"
            : "text-foreground";

  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-card md:p-5">
      <div className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground md:text-sm md:tracking-[0.22em]">
        {title}
      </div>
      <div
        className={`mt-3 text-2xl font-black tabular-nums md:mt-4 md:text-3xl ${color}`}
      >
        {value}
      </div>
    </div>
  );
}

export function KPICards({ kpi }: { kpi: KpiResult | null }) {
  const isGood = (kpi?.variance ?? 0) >= 0;
  const tone = kpi?.variance == null ? "neutral" : isGood ? "good" : "bad";

  return (
    <section className="grid gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
      <Card
        title="Planned Progress"
        value={kpi?.plan != null ? `${kpi.plan.toFixed(2)}%` : "—"}
        tone={kpi?.plan == null ? "neutral" : "blue"}
      />
      <Card
        title="Actual Progress"
        value={kpi?.actual != null ? `${kpi.actual.toFixed(2)}%` : "—"}
        tone={kpi?.actual == null ? "neutral" : "green"}
      />
      <Card
        title="Progress Variance"
        value={kpi?.variance != null ? `${kpi.variance > 0 ? "+" : ""}${kpi.variance.toFixed(2)} pp` : "—"}
        tone={tone}
      />
      <Card
        title="Schedule variance · SV(t)"
        value={kpi?.days != null ? `${kpi.days > 0 ? "+" : ""}${(Math.sign(kpi.days) * Math.ceil(Math.abs(kpi.days)))} days` : "—"}
        tone={kpi?.days == null ? "neutral" : kpi.days < 0 ? "bad" : "good"}
      />
    </section>
  );
}
