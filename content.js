// Hides everything in the Description panel except the problem title and text.
//
// LeetCode's class names change often, so this anchors on the one stable hook:
// the element with data-track-load="description_content" (the question text,
// examples and constraints). Its scroll container holds the title row, the
// tags row (difficulty, Topics, Companies, Hint), the question, the stats and
// accordions, and the copyright line; the container's sibling is the likes bar.
// Everything except the title row and the question gets marked, and the CSS
// hides marked elements only while <html> has the lcf-on class.

const KEY = "hideOn";
const CACHE = "lcf-hideOn"; // sync copy in the page's localStorage, so there is no flash on load

function setOn(on) {
  document.documentElement.classList.toggle("lcf-on", on);
  try {
    localStorage.setItem(CACHE, on ? "1" : "0");
  } catch {}
}

try {
  setOn(localStorage.getItem(CACHE) === "1");
} catch {}

chrome.storage.local.get(KEY, (r) => setOn(!!r[KEY]));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && KEY in changes) setOn(!!changes[KEY].newValue);
});

function mark(el) {
  if (!el.hasAttribute("data-lcf-hide")) el.setAttribute("data-lcf-hide", "");
}

function apply() {
  const desc = document.querySelector('[data-track-load="description_content"]');
  if (!desc) return;

  // The scroll container is the nearest ancestor whose first child holds the
  // problem title link.
  let section = desc.parentElement;
  let scroller = null;
  while (section && section !== document.body) {
    const first = section.firstElementChild;
    if (first && !first.contains(desc) && first.querySelector('a[href^="/problems/"]')) {
      scroller = section;
      break;
    }
    section = section.parentElement;
  }
  if (!scroller) return;

  // Inside: keep the title row (first child) and the part holding the question.
  [...scroller.children].forEach((child, i) => {
    if (i === 0 || child.contains(desc)) return;
    mark(child);
  });

  // Outside: the likes / comments / share bar next to the scroll container.
  // Only direct siblings, so a layout change can never hide the code editor.
  if (scroller.parentElement) {
    [...scroller.parentElement.children].forEach((sib) => {
      if (sib !== scroller && !sib.querySelector(".monaco-editor")) mark(sib);
    });
  }
}

// MutationObserver callbacks run before the browser paints, so new elements
// are marked before they are ever shown.
new MutationObserver(apply).observe(document, { childList: true, subtree: true });
