// ===== categories view (third interface) =====
// Reads the SAME graph-data.json the molecule and A-Z index already use,
// so adding a node to that one file (with a "category" field) is enough
// to make it appear in all three interfaces.
(function () {
  "use strict";

  var CAT_ORDER = ["תנ\"ך", "גיאוגרפיה היסטורית", "אימון אישי", "דתות", "כלכלה", "שונות"];

  var catBody = document.getElementById("cat-body");
  var catFilter = document.getElementById("cat-filter");

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function kindLabel(node) {
    if (node.kind === "site") return "אתר";
    if (node.kind === "page") return "עמוד";
    return "אחר";
  }

  function iconFor(node) {
    if (window.__ishshListIconUrl) {
      var url = window.__ishshListIconUrl(node);
      if (url) {
        return '<img src="' + esc(url) + '" alt="" style="width:26px;height:26px;border-radius:50%;object-fit:cover;display:block">';
      }
    }
    return node.kind === "site" ? "\uD83C\uDF10" : "\uD83D\uDCC4"; // 🌐 / 📄
  }

  function renderRow(node) {
    var hasLink = node.url && node.url !== "#";
    var kindClass = "kind-" + (node.kind || "page");
    return (
      '<div class="entry-row ' + kindClass + '">' +
        '<div class="entry-icon" title="' + esc(kindLabel(node)) + '">' + iconFor(node) + "</div>" +
        '<div class="entry-main">' +
          '<p class="entry-title">' + esc(node.title) + "</p>" +
          '<span class="entry-tag ' + kindClass + '">' + esc(kindLabel(node)) + "</span>" +
          (node.desc ? '<p class="entry-desc">' + esc(node.desc) + "</p>" : "") +
        "</div>" +
        '<div class="entry-links">' +
          '<a class="entry-btn' + (hasLink ? "" : " disabled") + '" href="' + (hasLink ? esc(node.url) : "#") + '" target="_blank" rel="noopener">פתח ↗</a>' +
        "</div>" +
      "</div>"
    );
  }

  function render(nodes, query) {
    if (!catBody) return;
    var q = (query || "").trim();
    var filtered = nodes
      .filter(function (n) { return n.group !== "sun"; })
      .filter(function (n) { return !q || n.title.includes(q) || (n.desc || "").includes(q); });

    var byCat = {};
    filtered.forEach(function (n) {
      var cat = n.category || "שונות";
      (byCat[cat] = byCat[cat] || []).push(n);
    });

    var orderedCats = CAT_ORDER.concat(
      Object.keys(byCat).filter(function (c) { return CAT_ORDER.indexOf(c) === -1; }).sort(function (a, b) { return a.localeCompare(b, "he"); })
    );

    var html = "";
    orderedCats.forEach(function (cat) {
      var items = byCat[cat];
      if (!items || !items.length) return; // empty categories (e.g. אימון אישי for now) stay hidden until populated
      items.sort(function (a, b) { return a.title.localeCompare(b.title, "he"); });
      html += '<div class="cat-head">' + esc(cat) + '<span class="cat-count">' + items.length + "</span></div>";
      items.forEach(function (n) { html += renderRow(n); });
    });

    if (!html) {
      html = '<div class="list-empty">לא נמצאו נושאים מתאימים.</div>';
    }
    catBody.innerHTML = html;
  }

  if (catFilter) {
    catFilter.addEventListener("input", function () {
      render(window.__nodes || [], catFilter.value);
    });
  }

  // graph-data.json is already fetched by bundle.js into window.__nodes;
  // if this script runs first, fetch it ourselves too (cheap, cached by the browser).
  function boot() {
    if (window.__nodes && window.__nodes.length) {
      render(window.__nodes, catFilter ? catFilter.value : "");
    } else {
      fetch("./data/graph-data.json", { cache: "no-cache" })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          window.__nodes = window.__nodes || data.nodes;
          render(data.nodes, catFilter ? catFilter.value : "");
        });
    }
  }

  // ----- view switching: adds a third tab without touching bundle.js -----
  var btnCategories = document.getElementById("btn-categories");
  var viewCategories = document.getElementById("view-categories");
  var btnMolecule = document.getElementById("btn-molecule");
  var btnList = document.getElementById("btn-list");
  var viewMolecule = document.getElementById("view-molecule");
  var viewList = document.getElementById("view-list");

  function showCategories() {
    if (viewMolecule) viewMolecule.classList.remove("active");
    if (viewList) viewList.classList.remove("active");
    if (viewCategories) viewCategories.classList.add("active");
    if (btnMolecule) { btnMolecule.classList.remove("active"); btnMolecule.setAttribute("aria-selected", "false"); }
    if (btnList) { btnList.classList.remove("active"); btnList.setAttribute("aria-selected", "false"); }
    if (btnCategories) { btnCategories.classList.add("active"); btnCategories.setAttribute("aria-selected", "true"); }
    boot();
  }

  function hideCategories() {
    if (viewCategories) viewCategories.classList.remove("active");
    if (btnCategories) { btnCategories.classList.remove("active"); btnCategories.setAttribute("aria-selected", "false"); }
  }

  if (btnCategories) btnCategories.addEventListener("click", showCategories);
  // bundle.js already has its own listeners on these two buttons for the
  // molecule/list toggle; these extra listeners just also close the third tab.
  if (btnMolecule) btnMolecule.addEventListener("click", hideCategories);
  if (btnList) btnList.addEventListener("click", hideCategories);
})();
