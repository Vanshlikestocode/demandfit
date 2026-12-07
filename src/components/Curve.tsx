"use client";
import { useEffect, useRef } from "react";
import type { Analysis } from "@/lib/engine";
import { FORCED_AT } from "@/lib/tariff";
import { inr, kva, short } from "@/lib/format";

export function Curve({ a, current }: { a: Analysis; current: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dead = false;
    let stop = () => {};
    Promise.all([import("echarts/core"), import("echarts/charts"), import("echarts/components"), import("echarts/renderers")]).then(([core, charts, parts, renderers]) => {
      if (dead || !box.current) return;
      core.use([charts.LineChart, parts.GridComponent, parts.TooltipComponent, parts.MarkLineComponent, parts.MarkAreaComponent, renderers.SVGRenderer]);
      const css = getComputedStyle(document.documentElement);
      const v = (n: string) => css.getPropertyValue(n).trim();
      const chart = core.init(box.current, null, { renderer: "svg" });
      // Show the part worth reading: figures up to 35% dearer than the best.
      const shown = a.options.filter((o) => o.cost <= Math.max(a.cheapest.cost + 0.35 * a.cheapest.demand, a.now.cost + 0.03 * a.now.demand) || o.contract === current);
      const lowest = shown[0].contract;
      const safe = a.options.find((o) => o.over < FORCED_AT)!.contract;
      const font = getComputedStyle(document.body).fontFamily;
      const pick = a.pick.contract;
      const narrow = box.current.clientWidth < 520;
      chart.setOption({
        animation: !matchMedia("(prefers-reduced-motion: reduce)").matches,
        animationDuration: 700,
        textStyle: { fontFamily: font, color: v("--ink") },
        grid: { left: 8, right: 20, top: 44, bottom: 28, containLabel: true },
        tooltip: { trigger: "axis", backgroundColor: v("--ink"), borderWidth: 0, textStyle: { color: v("--ivory") }, formatter: (p: { data: [number, number] }[]) => `${kva(p[0].data[0])}<br><b>${inr(p[0].data[1])}</b> a year` },
        xAxis: { type: "value", min: lowest, max: shown.at(-1)!.contract, name: "Contract demand, kVA", nameLocation: "middle", nameGap: 28, nameTextStyle: { color: v("--muted") }, splitNumber: narrow ? 4 : 8, splitLine: { show: false }, axisLine: { lineStyle: { color: v("--ink") } }, axisLabel: { color: v("--muted"), showMaxLabel: false, showMinLabel: false, formatter: (n: number) => n.toLocaleString("en-IN") } },
        yAxis: { type: "value", scale: true, splitNumber: 4, splitLine: { lineStyle: { color: v("--line") } }, axisLabel: { color: v("--muted"), formatter: short } },
        series: [{
          type: "line", data: shown.map((o) => [o.contract, o.cost]), showSymbol: false, lineStyle: { color: v("--ink"), width: 3 }, itemStyle: { color: v("--ink") },
          markArea: safe > lowest ? { silent: true, itemStyle: { color: v("--red"), opacity: 0.13 }, label: { color: v("--red"), position: "insideBottom", fontWeight: 600 }, data: [[{ name: narrow ? "" : "over 3+ times", xAxis: lowest }, { xAxis: safe }]] } : undefined,
          markLine: { silent: true, symbol: "none", label: { fontWeight: 700, fontSize: 13, color: v("--ink") }, data: [
            { xAxis: current, lineStyle: { color: v("--muted"), type: "dashed", width: 2 }, label: { formatter: pick === current ? `now and best ${current.toLocaleString("en-IN")}` : `now ${current.toLocaleString("en-IN")}` } },
            ...(pick === current ? [] : [{ xAxis: pick, lineStyle: { color: v("--cobalt"), type: "solid" as const, width: 2 }, label: { formatter: `best ${pick.toLocaleString("en-IN")}`, color: v("--cobalt"), distance: Math.abs(pick - current) < (shown.at(-1)!.contract - lowest) * 0.2 ? 22 : 5 } }]),
          ] },
        }],
      });
      // ECharts writes fixed pixels; a viewBox lets the print sheet scale it.
      const fit = () => { chart.resize(); box.current?.querySelector("svg")?.setAttribute("viewBox", `0 0 ${chart.getWidth()} ${chart.getHeight()}`); };
      const ro = new ResizeObserver(() => { if (!matchMedia("print").matches) fit(); });
      ro.observe(box.current);
      stop = () => { ro.disconnect(); chart.dispose(); };
    });
    return () => { dead = true; stop(); };
  }, [a, current]);
  return <div ref={box} className="curve" role="img" aria-label={`Yearly cost at each contract demand. Now, ${kva(current)}: ${inr(a.now.cost)}. Best, ${kva(a.pick.contract)}: ${inr(a.pick.cost)}.`} />;
}
