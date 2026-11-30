// Theme: "auto" follows the system setting; "light" / "dark" override it.
// Loaded in <head> so the saved choice applies before the page paints.
(function () {
  var KEY = "theme", root = document.documentElement;
  function read() { try { return localStorage.getItem(KEY) || "auto"; } catch (e) { return "auto"; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function apply(v) { if (v === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", v); }
  var LABEL = { auto: "Theme: auto", light: "Theme: light", dark: "Theme: dark" };
  var NEXT = { auto: "light", light: "dark", dark: "auto" };
  apply(read());
  document.addEventListener("DOMContentLoaded", function () {
    var slot = document.querySelector("[data-theme-slot]");
    if (!slot) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "theme-btn";
    function sync() { var v = read(); b.textContent = LABEL[v]; b.setAttribute("aria-label", LABEL[v] + " (click to change)"); }
    b.addEventListener("click", function () { var v = NEXT[read()]; save(v); apply(v); sync(); });
    sync(); slot.appendChild(b);
  });
})();
