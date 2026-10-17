import { useId, useMemo, useState } from "react";
import { AnnotatedChart, type ChartSeries } from "./AnnotatedChart";
import { formatRate, formatYen } from "../formatters";
import type { SensitivityCase } from "../types";
import { ScrollableTable } from "./ScrollableTable";

export interface Series { id: string; label: string; points: Array<{ date: string; value: number }> }
export interface AgeReference { label: string; birthYear: number }
const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const monthText = (value: number) => `${Math.floor(value / 12)}年${Math.round(value % 12) + 1}月`;

function yearlyRows(series: Series[]) {
  return series.flatMap((item) => {
    const byYear = new Map<string, { date: string; value: number }>();
    item.points.forEach((point) => byYear.set(point.date.slice(0, 4), point));
    return [...byYear].map(([year, point]) => ({ year, scenario: item.label, value: point.value }));
  });
}

function ageLabel(year: string, ageReferences: AgeReference[]) {
  const numericYear = Number(year);
  if (!ageReferences.length || !Number.isInteger(numericYear)) return "";
  if (ageReferences.length === 1) return `${numericYear - ageReferences[0].birthYear}歳`;
  return ageReferences.map((reference) => `${reference.label} ${numericYear - reference.birthYear}歳`).join(" / ");
}

export function ForecastLineChart({ title, description, series, valueLabel, ageReferences = [], showChart = true }: { title: string; description: string; series: Series[]; valueLabel: string; ageReferences?: AgeReference[]; showChart?: boolean }) {
  const tableId = useId();
  const [showTable, setShowTable] = useState(!showChart);
  const [graphVisible, setGraphVisible] = useState(showChart);
  const chartSeries = useMemo<ChartSeries[]>(() => series.map((item) => ({ ...item, points: item.points.map((point) => ({ x: monthNumber(point.date), y: point.value, description: monthText(monthNumber(point.date)) })) })), [series]);
  const tableRows = useMemo(() => yearlyRows(series), [series]);
  return <article className="chart-card">
    <div className="chart-heading"><div><h3>{title}</h3><p>{description}</p></div>{graphVisible && <button className="text-button" type="button" onClick={() => setShowTable((value) => !value)} aria-expanded={showTable} aria-controls={tableId}>{showTable ? "データ表を閉じる" : "データ表を表示"}<span className="sr-only">：{title}</span></button>}</div>
    <button type="button" className="text-button" aria-expanded={graphVisible} onClick={() => setGraphVisible((value) => !value)}>{graphVisible ? "グラフを閉じる" : "グラフを表示"}<span className="sr-only">：{title}</span></button>
    {graphVisible && <><ul className="chart-legend" aria-label="シナリオ凡例">{series.map((item, index) => <li key={item.id}><span className={`line-key line-key-${index + 1}`} aria-hidden="true" />{item.label}</li>)}</ul>
      <AnnotatedChart title={title} series={chartSeries} step xLabel={(value) => `${Math.floor(value / 12)}年`} />
      {ageReferences.length > 0 && <p className="scroll-hint">その年に迎える年齢はデータ表で確認できます。</p>}
    </>}
    <div id={tableId} hidden={!showTable}>{showTable && <ScrollableTable label={`${title}の年次データ`}><table><caption>{title}の年次データ</caption><thead><tr><th scope="col">年</th>{ageReferences.length > 0 && <th scope="col">その年に迎える年齢</th>}<th scope="col">シナリオ</th><th scope="col">{valueLabel}</th></tr></thead><tbody>{tableRows.map((row) => <tr key={`${row.year}-${row.scenario}`}><th scope="row">{row.year}年</th>{ageReferences.length > 0 && <td>{ageLabel(row.year, ageReferences)}</td>}<td>{row.scenario}</td><td>{formatYen(row.value)}</td></tr>)}</tbody></table></ScrollableTable>}</div>
  </article>;
}

export function SensitivityChart({ cases }: { cases: SensitivityCase[] }) {
  const series = useMemo<ChartSeries[]>(() => [{ id: "extra", label: "追加最終返済額", points: cases.map((item) => ({ x: item.annual_rate, y: item.extra_final_payment, description: `金利${formatRate(item.annual_rate)}` })) }], [cases]);
  return <AnnotatedChart title="一定金利ごとの追加最終返済額" series={series} xLabel={formatRate} />;
}
