import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import type { ForecastDocument } from "../types";
import forecast from "./forecast-fixture";

vi.mock("./../components/AnnotatedChart", () => ({
  AnnotatedChart: ({ title }: { title: string }) => <div aria-label={title}>グラフ</div>,
}));

function mockForecast(document: ForecastDocument = forecast) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => document }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("住宅ローン予測ダッシュボード", () => {
  it("返済リスクと感応度分析で今後の利息の集計期間を示す", async () => {
    mockForecast();
    render(<App />);
    for (const name of ["金利仮定ごとの返済リスク", "一定金利の感応度分析"]) {
      const region = within(await screen.findByRole("region", { name }));
      expect(region.getAllByText("完済までに支払う利息の合計").length).toBeGreaterThan(0);
      expect(region.getByText(/2026年9月20日の返済分から2045年4月20日の最終返済分まで/))
        .toHaveTextContent("すでに支払った利息は含みません");
    }
  });

  it("現在金利の見出しにデータで指定した表示名を使う", async () => {
    const label = "現行金利を継続";
    mockForecast({
      ...forecast,
      scenarios: forecast.scenarios.map((scenario) =>
        scenario.id === "current" ? { ...scenario, label } : scenario
      ),
    });
    render(<App />);
    expect(await screen.findByRole("heading", { name: label })).toBeInTheDocument();
  });

  it("private版の目次で各見出しに到達でき、本文へスキップできる", async () => {
    mockForecast({ ...forecast, data_source: { type: "external" } });
    const { container } = render(<App />);
    const navigation = await screen.findByRole("navigation", { name: "このページの目次" });
    const links = within(navigation).getAllByRole("link");
    expect(links).toHaveLength(8);
    for (const link of links) {
      const target = document.getElementById(link.getAttribute("href")!.slice(1));
      expect(target).toHaveTextContent(link.textContent!);
      expect(target).toHaveAttribute("tabindex", "-1");
    }
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole("link", { name: "本文へ移動" })).toHaveFocus();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(container.querySelector(".private-dashboard")).toBeInTheDocument();
    await screen.findByRole("table", { name: "一定金利ごとの返済リスク" });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sample現在値、ローン、4シナリオ、検証状態を表示する", async () => {
    mockForecast();
    render(<App />);

    expect(screen.getByText("データを読み込んでいます")).toBeInTheDocument();
    const currentHeading = await screen.findByRole("heading", { name: "ローンの現在地" });
    const currentPanel = currentHeading.closest("section");
    expect(currentPanel).not.toBeNull();
    expect(within(currentPanel!).getByText("14,000,000円")).toBeInTheDocument();
    expect(within(currentPanel!).getByText("65,000円")).toBeInTheDocument();
    expect(within(currentPanel!).getByText("6,000,000円")).toBeInTheDocument();
    expect(within(currentPanel!).getByText("30%")).toBeInTheDocument();
    expect(screen.getAllByText("返済済み元金")).toHaveLength(2);
    expect(screen.getAllByText("元金返済率")).toHaveLength(2);
    expect(screen.getAllByRole("heading", { name: "Example variable-rate loan" })).toHaveLength(2);
    expect(screen.getByText("PUBLIC DEMO · SAMPLE DATA")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "このページの目次" })).not.toBeInTheDocument();
    expect(screen.getByText(/架空のサンプルデータを使用しています/)).toBeInTheDocument();
    expect(screen.getByText(/公開デモ用の架空のサンプルデータ/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Current" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Base" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Higher" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Stress" })).toBeInTheDocument();
    expect(screen.getByText("現在の金利が続く機械的ケース")).toBeInTheDocument();
    expect(screen.getAllByText("将来金利についての手動仮定")).toHaveLength(3);
    expect(screen.getByText("現在金利1.8%を継続")).toBeInTheDocument();
    expect(screen.getByText("現在金利 → 2027年1月1日の次回返済から2%（以後継続）")).toBeInTheDocument();
    expect(screen.getByText("現在金利 → 2027年1月1日の次回返済から3%（以後継続）")).toBeInTheDocument();
    expect(screen.getByText("現在金利 → 2027年1月1日の次回返済から5%（以後継続）")).toBeInTheDocument();
    expect(screen.getByText("Golden tests validated")).toBeInTheDocument();
    expect(screen.getByText("4か月検証済み")).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "一定金利ごとの返済リスク" })).toBeInTheDocument();
    const sensitivityTable = screen.getByRole("table", { name: "一定金利ごとの返済リスク" });
    expect(within(sensitivityTable).getByRole("columnheader", { name: "備考" })).toHaveClass("remarks-cell");
    expect(within(sensitivityTable).getByRole("row", { name: /1.8%/ })).toHaveTextContent("現在金利");
    expect(within(sensitivityTable).getByRole("row", { name: /3%/ })).toHaveTextContent("主要比較金利");
    expect(within(sensitivityTable).getByRole("row", { name: /5%/ })).toHaveTextContent("主要比較金利・追加最終返済あり");
    expect(within(sensitivityTable).getByText("主要比較金利・追加最終返済あり")).toHaveClass("remarks-cell");
    expect(within(sensitivityTable).queryByRole("row", { name: /1.8%/ })).not.toHaveClass("highlight-row");
    expect(screen.getAllByText("未検証仮定あり").length).toBeGreaterThan(0);
    expect(screen.getByText(/モデル仕様やデータ品質に関する表示/)).toBeInTheDocument();
    expect(screen.getByText(/将来シナリオの正確さや金利予測を意味しません/)).toBeInTheDocument();
  });

  it("短期プライム連動シナリオはローンごとの貸出金利を表示する", async () => {
    const secondLoan = {
      ...forecast.loans[0],
      id: "second-loan",
      display_name: "Second variable-rate loan",
      rate_model: { ...forecast.loans[0].rate_model, spread: -0.0049 },
    };
    const document: ForecastDocument = {
      ...forecast,
      loans: [...forecast.loans, secondLoan],
      scenarios: forecast.scenarios.map((scenario) => {
        if (scenario.id !== "base" && scenario.id !== "stress") return scenario;
        const finalRate = scenario.id === "stress" ? 0.03475 : 0.03525;
        return {
          ...scenario,
          type: "short_prime_path",
          rates: [
            { effective_date: "2036-01-10", annual_rate: 0.03125 },
            { effective_date: "2037-01-10", annual_rate: 0.03225 },
            { effective_date: "2038-01-10", annual_rate: 0.03325 },
            { effective_date: "2039-01-10", annual_rate: 0.03425 },
            { effective_date: "2040-01-10", annual_rate: finalRate },
          ],
          terminal_rate: finalRate,
        };
      }),
    };
    mockForecast(document);
    render(<App />);

    expect(await screen.findByText("現在金利 → 2036年から毎年0.1ポイントずつ上昇（各年1月10日の次回返済から適用） → 2040年にexample-loan 3.025% / second-loan 3.035%（以後継続）")).toBeInTheDocument();
    expect(screen.getByText("現在金利 → 2036年から毎年0.1ポイントずつ上昇（各年1月10日の次回返済から適用） → 2040年にexample-loan 2.975% / second-loan 2.985%で上昇を止める仮定（以後継続）")).toBeInTheDocument();
  });

  it.each([0.055, 0.07])("private版は到達金利%sを契約上限と区別する", async (terminalRate) => {
    mockForecast({
      ...forecast,
      data_source: { type: "external" },
      scenarios: forecast.scenarios.map((scenario) => scenario.id === "stress" ? {
        ...scenario, type: "loan_rate_path", terminal_rate: terminalRate,
        rates: [{ effective_date: "2041-08-11", annual_rate: terminalRate }],
      } : scenario),
    });
    render(<App />);
    const note = await screen.findByRole("note", { name: "Stressの金利設定について" });
    expect(note).toHaveTextContent(`到達金利 ${terminalRate === 0.055 ? "5.5" : "7"}% は試算用の仮置きです。`);
    expect(note).toHaveTextContent("契約上の金利上限や銀行の予測を示すものではありません");
    expect(note).toHaveTextContent("125%ルールは返済額の見直しに関するもので、金利の上限ではありません");
    expect(note.closest("details")).toBeNull();
  });

  it("予定返済で前進した現在値を実績と誤認させない", async () => {
    mockForecast({
      ...forecast,
      loans: forecast.loans.map((loan) => ({
        ...loan,
        current: {
          ...loan.current,
          balance: 13_956_000,
          balance_date: "2026-09-20",
          assumed_payment_count: 1,
          verification_status: "inferred",
        },
      })),
      combined: { ...forecast.combined, current_balance: 13_956_000 },
    });
    render(<App />);

    expect(await screen.findByText("Current / 推定現在値")).toBeInTheDocument();
    expect(screen.getByText(/実際の引き落とし確認ではありません/)).toBeInTheDocument();
    expect(screen.getByText("銀行確認基準日")).toBeInTheDocument();
    expect(screen.getByText("仮定した返済")).toBeInTheDocument();
  });

  it("表示対象とグラフの代替表をキーボード操作可能なUIで切り替える", async () => {
    mockForecast();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "金利仮定ごとの返済リスク" });

    const picker = screen.getByRole("combobox", { name: "表示対象" });
    const trendPicker = screen.getByRole("combobox", { name: "推移の表示対象" });
    await user.selectOptions(picker, "example-loan");
    expect(picker).toHaveValue("example-loan");
    expect(trendPicker).toHaveValue("combined");
    expect(screen.getByRole("status")).toHaveTextContent("表示対象：ペアローン合計");
    const applyScope = screen.getByRole("button", { name: "変更する：表示対象" });
    await user.click(applyScope);
    expect(applyScope).toHaveFocus();
    expect(trendPicker).toHaveValue("example-loan");
    expect(screen.getByRole("status")).toHaveTextContent("表示対象：Example variable-rate loan");

    await user.selectOptions(trendPicker, "combined");
    expect(trendPicker).toHaveValue("combined");
    expect(picker).toHaveValue("example-loan");
    expect(screen.getByRole("status")).toHaveTextContent("表示対象：Example variable-rate loan");
    await user.click(screen.getByRole("button", { name: "変更する：推移の表示対象" }));
    expect(picker).toHaveValue("combined");

    const toggles = screen.getAllByRole("button", { name: /データ表を表示/ });
    await user.click(toggles[0]);
    const balanceTable = screen.getByRole("table", { name: "残高推移の年次データ" });
    expect(balanceTable).toBeInTheDocument();
    expect(within(balanceTable).getByRole("columnheader", { name: "その年に迎える年齢" })).toBeInTheDocument();
    expect(within(balanceTable).getAllByText("46歳").length).toBeGreaterThan(0);
    expect(toggles[0]).toHaveAttribute("aria-expanded", "true");
    expect(toggles[0]).toHaveAccessibleName("データ表を閉じる：残高推移");
    const controlled = document.getElementById(toggles[0].getAttribute("aria-controls")!);
    expect(controlled).toContainElement(balanceTable);
    await user.click(toggles[0]);
    expect(controlled).not.toBeVisible();
    expect(toggles[0]).toHaveAttribute("aria-expanded", "false");
  });

  it("ペアローン合計の年次表に両方の契約者年齢を表示する", async () => {
    const secondLoan = {
      ...forecast.loans[0],
      id: "second-loan",
      display_name: "Second variable-rate loan",
      borrower_birth_year: 1975,
    };
    mockForecast({
      ...forecast,
      presentation: { show_trend_charts: false },
      loans: [...forecast.loans, secondLoan],
    });
    render(<App />);

    const balanceTable = await screen.findByRole("table", { name: "残高推移の年次データ" });
    expect(within(balanceTable).getAllByText("example-loan 46歳 / second-loan 51歳").length).toBeGreaterThan(0);
  });

  it("設定で推移グラフを非表示にし、データ表だけを表示する", async () => {
    mockForecast({ ...forecast, presentation: { show_trend_charts: false } });
    render(<App />);
    await screen.findByRole("heading", { name: "残高と月返済額の推移" });

    expect(screen.queryByRole("img", { name: /残高推移。/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /月返済額推移。/ })).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: "残高推移の年次データ" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "月返済額推移の年次データ" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /データ表を表示/ })).not.toBeInTheDocument();
  });

  it("ペアローン合計では同じモデル上の注意を1件だけ表示する", async () => {
    const stress = forecast.combined.scenarios.find((scenario) => scenario.scenario_id === "stress")!;
    const warning = stress.warnings[0];
    const document: ForecastDocument = {
      ...forecast,
      combined: {
        ...forecast.combined,
        scenarios: forecast.combined.scenarios.map((scenario) => scenario.scenario_id === "stress" ? {
          ...scenario,
          warnings: [warning, { ...warning, scope: { ...warning.scope, loan_id: "second-loan" } }],
        } : scenario),
      },
    };
    mockForecast(document);
    render(<App />);

    const heading = await screen.findByRole("heading", { name: "Stress" });
    const card = heading.closest("article");
    expect(card).not.toBeNull();
    expect(within(card!).getByText("モデル上の注意 1件")).toBeInTheDocument();
    expect(within(card!).getAllByText("最終回の利息期間・端数処理は未検証")).toHaveLength(1);
  });

  it("主要画面に自動検出可能なアクセシビリティ違反がない", async () => {
    mockForecast();
    const { container } = render(<App />);
    await screen.findByRole("heading", { name: "モデル上の注意と前提" });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("JSONの読み込み失敗を説明する", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    render(<App />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "住宅ローンデータを読み込めませんでした。" })).toBeInTheDocument());
    expect(screen.getByText("forecast.jsonを生成済みか確認してください。")).toBeInTheDocument();
  });
});
