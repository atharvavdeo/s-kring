// The pictures of the umbrella look. Loaded only when that look is on.
import { picture, word } from "../home/art.js";
const root = document.documentElement, hush = () => root.classList.contains("still") || root.dataset.look !== "umbrella", stages = [];
const name = document.createElementNS("http://www.w3.org/2000/svg", "svg"); name.setAttribute("class", "word"); name.setAttribute("aria-hidden", "true"); word(name); document.querySelector(".brand").append(name);
for (const card of document.querySelectorAll(".event")) { const c = document.createElement("canvas"); c.className = "pic"; c.setAttribute("aria-hidden", "true"); card.prepend(c); stages.push(picture(c, card.dataset.event, card, { hush })); }
const check = () => stages.forEach(s => s.check()); addEventListener("lookchange", check); new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ["class"] });
