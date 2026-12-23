// Runs before the page is painted, so nobody sees a flash of the wrong colours.
// The choice stays in this browser. Without one, the page follows the device.
(() => {
  const root = document.documentElement, dark = matchMedia("(prefers-color-scheme: dark)"); let now = "";
  const kept = () => { try { return localStorage.getItem("sakring-theme"); } catch { return null; } };
  const paint = asked => {
    const t = [asked, kept()].find(x => x === "light" || x === "dark") || (dark.matches ? "dark" : "light"); if (t === now) return;
    root.dataset.theme = now = t; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0d1510" : "#d5e2e8");
    dispatchEvent(new CustomEvent("themechange", { detail: t }));
  };
  globalThis.setTheme = t => { try { localStorage.setItem("sakring-theme", t); } catch { /* private window: this page only */ } paint(t); };
  dark.addEventListener("change", () => paint()); addEventListener("storage", e => { if (e.key === "sakring-theme") paint(e.newValue); }); paint();
})();
