import { describe, expect, it } from "vitest";
import { selectHighlights, type ChartSeries } from "../components/AnnotatedChart";
const point = (x: number, y: number) => ({ x, y, description: String(x) });
describe("主要ポイント", () => {
  it("全系列の最大値と最大の最終値を実際の点から選ぶ", () => {
    const series: ChartSeries[] = [
      { id: "current", label: "Current", points: [point(1, 100), point(2, 100), point(3, 0)] },
      { id: "stress", label: "Stress", points: [point(1, 100), point(2, 200), point(3, 150)] },
    ];
    const result = selectHighlights(series);
    expect(result.map((item) => [item.label, item.point.y])).toEqual([["開始時", 100], ["最大値", 200], ["最終時点", 150]]);
    expect(result[1].point).toBe(series[1].points[1]);
    expect(result[2].series).toBe("Stress");
  });
  it("減少する残高では開始時と最大値の注記を重複させない", () => {
    expect(selectHighlights([{ id: "current", label: "Current", points: [point(1, 100), point(2, 0)] }]).map((item) => item.label)).toEqual(["開始時", "最終時点"]);
  });
  it("空の系列に架空の主要ポイントを作らない", () => {
    expect(selectHighlights([])).toEqual([]);
    expect(selectHighlights([{ id: "empty", label: "Empty", points: [] }])).toEqual([]);
  });
});
