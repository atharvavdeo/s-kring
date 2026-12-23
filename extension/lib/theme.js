// Runs before the page is painted, so nobody sees a flash of the wrong colours.
// The choice stays in this browser. Without one, the page follows the device.
(() => {
  const root = document.documentElement, dark = matchMedia("(prefers-color-scheme: dark)"); let now = "";
  const cream = () => root.dataset.look === "umbrella", KEY = () => cream() ? "sakring-tone" : "sakring-theme";
  const kept = () => { try { return localStorage.getItem(KEY()); } catch { return null; } };
  const paint = asked => {
    const t = [asked, kept()].find(x => x === "light" || x === "dark") || (dark.matches && !cream() ? "dark" : "light"), next = `${t} ${root.dataset.look}`; if (next === now) return;
    now = next; root.dataset.theme = t; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", cream() ? (t === "dark" ? "#1d2b26" : "#fff4df") : t === "dark" ? "#0d1510" : "#d5e2e8");
    dispatchEvent(new CustomEvent("themechange", { detail: t }));
  };
  globalThis.setTheme = t => { try { localStorage.setItem(KEY(), t); } catch { /* private window: this page only */ } paint(t); };
  dark.addEventListener("change", () => paint()); addEventListener("storage", e => { if (e.key === KEY()) paint(e.newValue); }); addEventListener("lookchange", () => paint()); paint();
})();
