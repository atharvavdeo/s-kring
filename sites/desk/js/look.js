// The page has two looks: "umbrella", like the front page, and "glass", with moving light behind clear panels.
// Runs before the page is painted. The choice stays in this browser.
(() => {
  const root = document.documentElement, KEY = "sakring-look", read = (box, k) => { try { return globalThis[box].getItem(k); } catch { return null; } };
  const paint = look => { root.dataset.look = look === "glass" ? "glass" : "umbrella"; dispatchEvent(new CustomEvent("lookchange", { detail: root.dataset.look })); };
  globalThis.setLook = look => { try { localStorage.setItem(KEY, look); } catch { /* private window: this page only */ } paint(look); };
  addEventListener("storage", e => { if (e.key === KEY) paint(e.newValue); }); paint(read("localStorage", KEY));
  // Each visit begins with a small note about the looks. Not after a reload, and never over the first steps after a crash.
  if (read("sessionStorage", "sakring-look-asked") !== "1" && location.hash !== "#now") root.classList.add("ask-look");
})();
