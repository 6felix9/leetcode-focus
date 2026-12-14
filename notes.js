// Plain-text notepad in Chrome's side panel. Notes are saved per problem
// (keyed by the slug in /problems/<slug>/) and follow whichever tab is active.

const pad = document.getElementById("pad");
const title = document.getElementById("title");
const status = document.getElementById("status");
const fontSelect = document.getElementById("font");

let slug = null; // problem the textarea currently shows
let saveTimer = null;
let settings = { size: 15, font: "sans" };

// ---- settings ----

function applySettings() {
  pad.style.fontSize = settings.size + "px";
  pad.className = settings.font;
  fontSelect.value = settings.font;
}

function saveSettings() {
  applySettings();
  chrome.storage.local.set({ notesSettings: settings });
}

document.getElementById("smaller").onclick = () => {
  settings.size = Math.max(10, settings.size - 1);
  saveSettings();
};
document.getElementById("bigger").onclick = () => {
  settings.size = Math.min(32, settings.size + 1);
  saveSettings();
};
fontSelect.onchange = () => {
  settings.font = fontSelect.value;
  saveSettings();
};

// ---- saving ----

let dirty = false;

function flush() {
  clearTimeout(saveTimer);
  if (!dirty || !slug) return;
  dirty = false;
  chrome.storage.local.set({ ["notes:" + slug]: pad.value });
  status.textContent = "Saved";
}

pad.addEventListener("input", () => {
  dirty = true;
  status.textContent = "Editing…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
});

// Tab inserts four spaces instead of leaving the textarea.
pad.addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  document.execCommand("insertText", false, "    ");
});

window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", flush);

// ---- following the active tab ----

function slugFrom(url) {
  const m = /^https:\/\/leetcode\.com\/problems\/([^/?#]+)/.exec(url || "");
  return m ? m[1] : null;
}

function nameFrom(tab, s) {
  const t = (tab.title || "").replace(/\s*-\s*LeetCode\s*$/, "").trim();
  if (t && !/^leetcode$/i.test(t)) return t;
  return s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

async function showTab(tab) {
  const next = tab ? slugFrom(tab.url) : null;
  if (next === slug) {
    if (next) title.textContent = nameFrom(tab, next); // title may load after the URL
    return;
  }
  flush();
  slug = next;

  if (!slug) {
    title.textContent = "Notes";
    pad.value = "";
    pad.disabled = true;
    status.textContent = "Open a LeetCode problem to take notes.";
    return;
  }

  title.textContent = nameFrom(tab, slug);
  const key = "notes:" + slug;
  const r = await chrome.storage.local.get(key);
  if (slug !== next) return; // switched again while loading
  pad.value = r[key] || "";
  pad.disabled = false;
  status.textContent = pad.value ? "Saved" : "";
  pad.focus();
}

async function refresh() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  showTab(tab);
}

chrome.tabs.onActivated.addListener(refresh);
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (tab.active && (info.url || info.title)) refresh();
});
chrome.windows.onFocusChanged.addListener(refresh);

// ---- start ----

chrome.storage.local.get("notesSettings", (r) => {
  settings = { ...settings, ...(r.notesSettings || {}) };
  applySettings();
});
refresh();
