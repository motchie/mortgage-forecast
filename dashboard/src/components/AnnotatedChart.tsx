import { useEffect, useMemo, useRef, useState } from "react";
import { AgCharts } from "ag-charts-react";
import { LineSeriesModule, NumberAxisModule, LocaleModule, ModuleRegistry, type AgCartesianChartOptions } from "ag-charts-community";
import { formatTenThousandYen, formatYen } from "../formatters";

ModuleRegistry.registerModules([LineSeriesModule, NumberAxisModule, LocaleModule]);
export interface ChartPoint { x: number; y: number; description: string }
export interface ChartSeries { id: string; label: string; points: ChartPoint[] }
export interface Highlight { label: string; series: string; point: ChartPoint }
export function selectHighlights(series: ChartSeries[]): Highlight[] {
  const populated = series.filter((item) => item.points.length);
  if (!populated.length) return [];
  const first = populated[0];
  const start: Highlight = { label: "開始時", series: first.label, point: first.points[0] };
  let peak = start;
  let end: Highlight = { label: "最終時点", series: first.label, point: first.points.at(-1)! };
  for (const item of populated) {
    for (const point of item.points) if (point.y > peak.point.y) peak = { label: "最大値", series: item.label, point };
    const last = item.points.at(-1)!;
    if (last.y > end.point.y) end = { label: "最終時点", series: item.label, point: last };
  }
  return peak === start ? [start, end] : [start, peak, end];
}
const light = ["#176447", "#195f9b", "#825900", "#814b85"];
const dark = ["#85e0ba", "#8fcaff", "#ffda80", "#e5b5ef"];
const dash = [[], [8, 4], [3, 3], [12, 4, 2, 4]];
// Fixed public axis thickness and padding keep the SVG leaders on the same
// linear scale as AG Charts, including after container/font/theme changes.
const layout = { top: 114, right: 24, bottom: 12, left: 12, axisY: 80, axisX: 64, height: 430 };

export function AnnotatedChart({ title, series, xLabel, step = false }: { title: string; series: ChartSeries[]; xLabel: (value: number) => string; step?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [appearance, setAppearance] = useState({ dark: document.documentElement.dataset.theme === "dark", forced: false });
  useEffect(() => {
    const media = window.matchMedia("(forced-colors: active)");
    const update = () => setAppearance({ dark: document.documentElement.dataset.theme === "dark", forced: media.matches });
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    media.addEventListener("change", update); update();
    return () => { observer.disconnect(); media.removeEventListener("change", update); };
  }, []);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    if (host.current) observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const points = series.flatMap((item) => item.points);
  const minX = points.length ? Math.min(...points.map((point) => point.x)) : 0;
  const maxX = Math.max(minX + 1, ...points.map((point) => point.x));
  const maxY = Math.max(1, ...points.map((point) => point.y)) * 1.08;
  const highlights = selectHighlights(series);
  const colors = appearance.forced ? ["#000", "#000", "#000", "#000"] : appearance.dark ? dark : light;
  const foreground = appearance.forced ? "#000" : appearance.dark ? "#f1f5f9" : "#1a1a1a";
  const background = appearance.forced ? "#fff" : appearance.dark ? "#1b2633" : "#fff";
  const options = useMemo<AgCartesianChartOptions<ChartPoint>>(() => ({
    height: layout.height, minWidth: 0,
    theme: {
      baseTheme: appearance.dark && !appearance.forced ? "ag-default-dark" : "ag-default",
      params: { fontFamily: ["Gen Interface JP", "Noto Sans JP", "sans-serif"] },
    },
    background: { fill: background },
    padding: { top: layout.top, right: layout.right, bottom: layout.bottom, left: layout.left },
    seriesArea: { padding: 0 },
    legend: { enabled: false },
    axes: {
      x: { type: "number", position: "bottom", min: minX, max: maxX, nice: false, thickness: layout.axisX, label: { color: foreground, formatter: ({ value }) => xLabel(Number(value)) } },
      y: { type: "number", position: "left", min: 0, max: maxY, nice: false, thickness: layout.axisY, label: { color: foreground, formatter: ({ value }) => formatTenThousandYen(Number(value)) } },
    },
    series: series.map((item, index) => ({
      type: "line", data: item.points, xKey: "x", yKey: "y", xName: "時点・金利", yName: item.label,
      stroke: colors[index % colors.length], strokeWidth: 2.5, lineDash: dash[index % dash.length],
      marker: { enabled: false },
      interpolation: step ? { type: "step", position: "end" } : { type: "linear" },
      tooltip: { renderer: ({ datum }) => ({ heading: datum.description, title: item.label, data: [{ label: "金額", value: formatYen(datum.y) }] }) },
    })),
    formatter: { x: ({ datum, value }) => datum?.description ?? xLabel(Number(value)), y: ({ value }) => formatYen(Number(value)) },
    locale: { localeText: { ariaInitSeriesArea: "操作可能なグラフ", ariaAnnounceChart: title + "、${seriesCount}系列", ariaAnnounceStandaloneChart: "グラフ、${caption}", ariaAnnounceHoverDatum: "${datum}" } },
  }), [series, minX, maxX, maxY, appearance, xLabel, step]);
  const plotLeft = layout.left + layout.axisY;
  const plotWidth = width - plotLeft - layout.right;
  const plotHeight = layout.height - layout.top - layout.bottom - layout.axisX;
  return <>
    <p className="chart-axis-unit">縦軸単位：万円。Tabでグラフに入り、矢印キーで値を確認できます。</p>
    <div className="annotated-chart-scroll" role="region" aria-label={`${title}のグラフ（横スクロール可能）`} tabIndex={0}>
      <div className="annotated-chart" ref={host}>
        <AgCharts options={options} style={{ width: "100%", height: layout.height }} />
        <svg className="chart-callouts" width="100%" height={layout.height} aria-hidden="true">
          {highlights.map((item, index) => {
            const x = plotLeft + (item.point.x - minX) / (maxX - minX) * plotWidth;
            const y = layout.top + (1 - item.point.y / maxY) * plotHeight;
            const labelX = 110 + index * (width - 220) / Math.max(1, highlights.length - 1);
            return <g key={index}>
              <path d={`M ${labelX} 88 L ${labelX} 99 L ${x} ${y}`} fill="none" stroke={foreground} strokeWidth="1.5" />
              <circle cx={x} cy={y} r="4" fill={background} stroke={foreground} strokeWidth="2" />
              <rect x={labelX - 98} y="14" width="196" height="74" rx="4" fill={background} stroke={foreground} />
              <text x={labelX} y="34" textAnchor="middle" fill={foreground} fontSize="13">
                <tspan x={labelX}>{item.label} · {item.series}</tspan>
                <tspan x={labelX} dy="21">{item.point.description}</tspan>
                <tspan x={labelX} dy="21" fontWeight="700">{formatYen(item.point.y)}</tspan>
              </text>
            </g>;
          })}
        </svg>
      </div>
    </div>
    <ul className="chart-key-points" aria-label={`${title}の主要ポイント`}>{highlights.map((item, index) => <li key={index}>{item.label}（{item.series}、{item.point.description}）：{formatYen(item.point.y)}</li>)}</ul>
    <p className="scroll-hint">主要ポイントは開始時・開始時を超える最大値・各系列の最終値のうち最大の値です。横長のグラフは左右にスクロールできます。</p>
  </>;
}
