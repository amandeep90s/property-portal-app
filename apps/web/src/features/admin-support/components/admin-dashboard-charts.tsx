"use client";

import { useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";

import type { AdminDashboardResponse } from "@repo/contracts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

import { dashboardChartData } from "../lib/dashboard-chart-data";

type ChartItem = { label: string; value: number };

export function AdminDashboardCharts({ dashboard }: { dashboard: AdminDashboardResponse }) {
  const t = useTranslations("AdminSupport");
  const groups = dashboardChartData(dashboard);

  if (!groups.length) return null;
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      {groups.map((group) => (
        <MetricChart
          key={group.title}
          title={t(group.title)}
          items={group.items.map((item) => ({ label: t(`metrics.${item.key}`), value: item.value }))}
        />
      ))}
    </div>
  );
}

function MetricChart({ title, items }: { title: string; items: ChartItem[] }) {
  const t = useTranslations("AdminSupport");
  const locale = useLocale();
  return (
    <Card className="min-w-0 border-border/70 bg-card shadow-none">
      <CardHeader>
        <CardTitle className="font-heading text-xl font-medium tracking-tight">{title}</CardTitle>
        <CardDescription>{t("chartDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ChartContainer
          config={{ value: { label: t("chartCount"), color: "var(--chart-1)" } }}
          className="h-52 w-full"
          aria-hidden="true"
        >
          <BarChart data={items} accessibilityLayer={false}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" hide />
            <YAxis allowDecimals={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {items.map((item, index) => (
                <Cell key={item.label} fill={`var(--chart-${index + 1})`} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
        <ul className="grid gap-2 sm:grid-cols-2">
          {items.map((item, index) => (
            <li key={item.label} className="flex items-start gap-2 text-sm">
              <span
                aria-hidden="true"
                className="mt-1.5 size-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: `var(--chart-${index + 1})` }}
              />
              <span className="flex-1 text-muted-foreground">{item.label}</span>
              <span className="font-mono font-medium tabular-nums">{item.value.toLocaleString(locale)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
