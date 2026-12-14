const toggle = document.getElementById("toggle");

chrome.storage.local.get("hideOn", (r) => {
  toggle.checked = !!r.hideOn;
});

toggle.addEventListener("change", () => {
  chrome.storage.local.set({ hideOn: toggle.checked });
});

// Look the window up early: sidePanel.open must be called straight from the
// click, with no await before it, or Chrome rejects it.
let windowId;
chrome.windows.getCurrent((w) => (windowId = w.id));

document.getElementById("notes").addEventListener("click", () => {
  chrome.sidePanel.open({ windowId }).then(() => window.close());
});
