import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ThemePicker, useThemePreference } from "../components/ThemePicker";
function Harness() {
  const { preference, changePreference } = useThemePreference();
  return <ThemePicker preference={preference} onChange={changePreference} />;
}
afterEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme; vi.unstubAllGlobals(); vi.restoreAllMocks(); });
it("端末設定に追従し、明示的な選択を保存して再表示できる", async () => {
  let listener = () => {};
  const media = { matches: true, addEventListener: (_: string, callback: () => void) => { listener = callback; }, removeEventListener: vi.fn() };
  vi.stubGlobal("matchMedia", () => media);
  const user = userEvent.setup();
  const { unmount } = render(<Harness />);
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  media.matches = false;
  act(() => listener());
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  await user.selectOptions(screen.getByLabelText("画面の配色"), "dark");
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  expect(localStorage.getItem("mortgage-color-theme")).toBeNull();
  const apply = screen.getByRole("button", { name: "変更する：画面の配色" });
  await user.click(apply);
  expect(apply).toHaveFocus();
  expect(localStorage.getItem("mortgage-color-theme")).toBe("dark");
  act(() => listener());
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  unmount();
  render(<Harness />);
  expect(screen.getByLabelText("画面の配色")).toHaveValue("dark");
  await user.selectOptions(screen.getByLabelText("画面の配色"), "system");
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  expect(localStorage.getItem("mortgage-color-theme")).toBe("dark");
  await user.click(screen.getByRole("button", { name: "変更する：画面の配色" }));
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
});
it("保存領域が利用できなくても切り替えられる", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  render(<Harness />);
  const user = userEvent.setup();
  await user.selectOptions(screen.getByLabelText("画面の配色"), "dark");
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  await user.click(screen.getByRole("button", { name: "変更する：画面の配色" }));
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
});
