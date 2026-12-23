/* Valleysoft CRM mockups - rules of version 3 (CRM Mockup UI Changes v3).
   Loaded after roles.js and before layout.js. The part at the top runs at once (it removes what the
   user may not see); the rest runs when layout.js calls CRMPAGE.ready() and its other hooks. */
(function () {
  "use strict";
  var R = window.CRMROLE, PAGE = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
  var KIND = { accounts: "account", "sales-teams": "config", salespersons: "config", stages: "config", "activity-types": "config", tags: "config", "loss-reasons": "config" }[PAGE] || "sales";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function rec(el) { try { return JSON.parse(el.getAttribute("data-record")); } catch (e) { return null; } }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : t; return d.innerHTML.replace(/"/g, "&quot;"); }
  function icon(id, cls) { return '<svg class="icon ' + (cls || "") + '"><use href="#i-' + id + '"/></svg>'; }
  var pages = window.CRMRULES || {}; /* page rules: js/crm-pages.js */
  var P = function () { return pages[PAGE] || {}; };

  /* ---------- 0. GEN-02, GEN-03: date boxes show DD/MM/YYYY and time boxes 24-hour HH:MM, whatever the language of the computer.
     The boxes still give and take ISO values (2026-12-19), so the rest of the mockup does not change. */
  var nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  function pad(n) { return (String(n).length < 2 ? "0" : "") + n; }
  function dateFields(root) {
    $$('input[type="date"], input[type="time"]', root).forEach(function (el) {
      var time = el.type === "time";
      el.type = "text";
      el.classList.add(time ? "input--time" : "input--date");
      el.setAttribute("placeholder", time ? "hh:mm" : "dd/mm/yyyy");
      el.setAttribute("inputmode", "numeric"); el.setAttribute("autocomplete", "off");
      Object.defineProperty(el, "value", {
        configurable: true,
        get: function () {
          var t = nativeValue.get.call(this).trim(), m;
          if (time) return (m = /^(\d{1,2}):(\d{2})$/.exec(t)) ? pad(m[1]) + ":" + m[2] : t;
          if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) return m[3] + "-" + pad(m[2]) + "-" + pad(m[1]);
          return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : "";
        },
        set: function (v) {
          var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
          nativeValue.set.call(this, time ? (v || "") : m ? m[3] + "/" + m[2] + "/" + m[1] : (v || ""));
        }
      });
      var initial = el.getAttribute("value"); if (initial) el.value = initial;
    });
  }
  dateFields(document);

  /* ---------- 1. At once: rows the page adds (team activities), then records the user may not see and actions he may not use (ROL-04) */
  if (P().build) P().build();
  $$("tr[data-record], .kanban-card[data-record]").forEach(function (host) {
    var r = rec(host);
    if (!r) return;
    if (P().prepare) { r = P().prepare(r, host) || r; host.setAttribute("data-record", JSON.stringify(r)); }
    if (!R.canSee(r, KIND)) { host.remove(); return; }
    applyRights(host, r);
  });
  function applyRights(host, r) {
    var edit = R.canEdit(r, KIND) && !(P().noEdit && P().noEdit(r)), del = R.canDelete(r, KIND) && !(P().noDelete && P().noDelete(r));
    $$("[data-edit]", host).forEach(function (b) { b.hidden = !edit; });
    $$("[data-delete]", host).forEach(function (b) { b.hidden = !del; });
    host.toggleAttribute("data-read-only", !edit);
    if (host.classList.contains("kanban-card")) host.setAttribute("draggable", String(edit && !(R.isClosed(r) && !R.canReopen())));
  }
  /* Totals of the tabs: the pages hold only their first rows; the whole data set decides the numbers */
  if (P().totals) P().totals();

  /* ---------- 2. Shared dialogs */
  function modalShell(id, iconId, tone) {
    var m = document.createElement("div");
    m.className = "modal"; m.id = id; m.hidden = true;
    m.innerHTML = '<div class="modal__backdrop"></div><div class="modal__panel" role="alertdialog" aria-modal="true" aria-labelledby="' + id + '-title"><div class="modal__row">' +
      '<span class="modal__icon' + (tone ? " modal__icon--" + tone : "") + '" data-icon>' + icon(iconId, "icon--lg") + '</span><div class="modal__content"><h2 class="modal__title" id="' + id + '-title"></h2>' +
      '<div class="modal__message"></div></div></div><div class="modal__actions"></div></div>';
    document.body.appendChild(m);
    $(".modal__backdrop", m).addEventListener("click", function () { m.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") m.hidden = true; });
    return m;
  }
  /* GEN-10: a rule blocks a delete or an archive. One button: Close */
  var blockedBox;
  function blocked(title, lines) {
    blockedBox = blockedBox || modalShell("blocked-modal", "ban");
    $(".modal__title", blockedBox).textContent = title;
    $(".modal__message", blockedBox).innerHTML = [].concat(lines).map(function (l) { return "<p>" + l + "</p>"; }).join("");
    $(".modal__actions", blockedBox).innerHTML = '<button class="btn btn--primary" type="button" data-close-blocked>Close</button>';
    $("[data-close-blocked]", blockedBox).addEventListener("click", function () { blockedBox.hidden = true; });
    blockedBox.hidden = false;
    $("[data-close-blocked]", blockedBox).focus();
    return true;
  }
  /* A question with Cancel and one action */
  var askBox;
  function ask(o) {
    askBox = askBox || modalShell("ask-modal", "triangle-alert");
    $("[data-icon]", askBox).className = "modal__icon" + (o.tone === "primary" ? " modal__icon--primary" : o.tone === "success" ? " modal__icon--success" : "");
    $("[data-icon]", askBox).innerHTML = icon(o.icon || "triangle-alert", "icon--lg");
    $(".modal__title", askBox).textContent = o.title;
    $(".modal__message", askBox).innerHTML = [].concat(o.text).map(function (l) { return "<p>" + l + "</p>"; }).join("") + (o.extra || "");
    $(".modal__actions", askBox).innerHTML = '<button class="btn btn--secondary" type="button" data-no>Cancel</button><button class="btn ' + (o.okClass || "btn--destructive") + '" type="button" data-yes>' + esc(o.ok) + "</button>";
    $("[data-no]", askBox).addEventListener("click", function () { askBox.hidden = true; if (o.onCancel) o.onCancel(); });
    $("[data-yes]", askBox).addEventListener("click", function () { askBox.hidden = true; o.onOk(); });
    askBox.hidden = false;
    $("[data-no]", askBox).focus();
  }

  /* ---------- 3. Filters panel on every list (GEN-08), in the style of the Pipeline filters */
  var NEXT = { overdue: "Overdue", today: "Today", planned: "Upcoming" };
  function values(f, r) {
    if (f.get) return [].concat(f.get(r));
    var v = r[f.field];
    return [].concat(v == null ? [] : v);
  }
  function buildFilters(defs) {
    var btn = $$(".table-toolbar .btn--toolbar").filter(function (b) { return /Filters/.test(b.textContent); })[0];
    if (!btn) return;
    defs = defs.filter(function (f) { return !f.hideFor || f.hideFor.indexOf(R.role) === -1; });
    var rows = $$("tbody tr[data-record]").filter(function (t) { return !t.hasAttribute("data-off-page"); });
    var wrap = document.createElement("div");
    wrap.className = "filter-wrap";
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);
    btn.setAttribute("data-list-filter-toggle", ""); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "list-filters");
    btn.insertAdjacentHTML("beforeend", ' <span class="count-pill count-pill--primary" data-list-filter-count hidden></span>');
    var panel = document.createElement("div");
    panel.className = "filter-panel"; panel.id = "list-filters"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Filters");
    var combos = defs.filter(function (f) { return f.type === "combo"; }), others = defs.filter(function (f) { return f.type !== "combo"; });
    function distinct(f) {
      var all = {};
      rows.forEach(function (t) { values(f, rec(t)).forEach(function (v) { if (v !== "" || f.empty) all[v === "" ? f.empty : v] = 1; }); });
      return (f.options || Object.keys(all).sort());
    }
    var html = '<div class="filter-panel__head"><strong>Filters</strong><button class="btn btn--link" type="button" data-list-filter-clear>Clear all</button></div><div class="filter-panel__body">';
    if (combos.length) html += '<div class="filter-combos">' + combos.map(function (f) {
      var id = "lf-" + f.key;
      return '<div class="combobox" data-combobox="' + f.key + '" data-label="' + esc(f.label) + '" data-value=""><label class="field-label" for="combo-' + f.key + '">' + esc(f.label) + "</label>" +
        '<div class="input-icon">' + icon("search") + '<input class="input" id="combo-' + f.key + '" type="text" role="combobox" autocomplete="off" aria-expanded="false" aria-autocomplete="list" aria-controls="combo-' + f.key + '-list" placeholder="' + esc(f.placeholder || "All") + '">' +
        '<button class="combobox__clear" type="button" aria-label="Clear" hidden>' + icon("x", "icon--sm") + "</button></div>" +
        '<ul class="combobox__list" id="combo-' + f.key + '-list" role="listbox" hidden>' + distinct(f).map(function (v, i) {
          return '<li role="option" id="' + id + "-" + i + '" aria-selected="false" data-value="' + esc(v) + '">' + esc(v) + "</li>";
        }).join("") + '<li class="combobox__none" data-none hidden>No match found</li></ul></div>';
    }).join("") + "</div>";
    others.forEach(function (f) {
      if (f.type === "dates") html += '<fieldset class="filter-group"><legend>' + esc(f.label) + '</legend><label class="filter-date">From <input class="input" type="date" data-lf-date="from" data-lf-key="' + f.key + '"></label><label class="filter-date">To <input class="input" type="date" data-lf-date="to" data-lf-key="' + f.key + '"></label></fieldset>';
      else html += '<fieldset class="filter-group"><legend>' + esc(f.label) + "</legend>" + distinct(f).map(function (v) {
        var lab = f.labels ? f.labels[v] : v;
        return '<label class="check"><input type="checkbox" data-lf-key="' + f.key + '" value="' + esc(v) + '" data-label="' + esc(lab) + '"><span>' + (f.html ? f.html(v) : esc(lab)) + "</span></label>";
      }).join("") + "</fieldset>";
    });
    panel.innerHTML = html + "</div>";
    dateFields(panel);
    wrap.appendChild(panel);
    var chips = document.createElement("div");
    chips.className = "filter-chips filter-chips--list"; chips.hidden = true;
    var toolbar = btn.closest(".table-toolbar");
    toolbar.parentNode.insertBefore(chips, toolbar.nextSibling);

    var byKey = {};
    defs.forEach(function (f) { byKey[f.key] = f; });
    function picked() {
      var out = [];
      combos.forEach(function (f) { var v = $('[data-combobox="' + f.key + '"]', panel).getAttribute("data-value"); if (v) out.push({ f: f, v: v, text: f.label + ": " + v, clear: function () { CRMUI.setCombo(f.key, ""); } }); });
      $$("input[type=checkbox][data-lf-key]", panel).forEach(function (i) { if (i.checked) out.push({ f: byKey[i.getAttribute("data-lf-key")], v: i.value, text: byKey[i.getAttribute("data-lf-key")].label + ": " + i.getAttribute("data-label"), clear: function () { i.checked = false; } }); });
      $$("input[type=date][data-lf-key]", panel).forEach(function (d) {
        if (d.value) out.push({ f: byKey[d.getAttribute("data-lf-key")], date: d.getAttribute("data-lf-date"), v: d.value, text: byKey[d.getAttribute("data-lf-key")].label + " " + d.getAttribute("data-lf-date") + " " + CRMUI.dmy(d.value), clear: function () { d.value = ""; } });
      });
      return out;
    }
    function apply() {
      var on = picked(), groups = {};
      on.forEach(function (p) { (groups[p.f.key] = groups[p.f.key] || []).push(p); });
      $$("tbody tr[data-record]").forEach(function (t) {
        var r = rec(t), ok = Object.keys(groups).every(function (k) {
          var f = byKey[k], have = values(f, r).map(function (v) { return v === "" && f.empty ? f.empty : v; });
          return groups[k].every(function (p) {
            if (p.date) { var v = have[0] || ""; return v && (p.date === "from" ? v >= p.v : v <= p.v); }
            return true;
          }) && (groups[k][0].date || groups[k].some(function (p) { return have.indexOf(p.v) !== -1; }));
        });
        t.toggleAttribute("data-filtered-out", !ok);
      });
      /* lists without tabs: hide the rows here and count what is left */
      if (!$("[data-filter-tabs]")) {
        var shown = 0;
        $$("tbody tr[data-record]").forEach(function (t) { t.hidden = t.hasAttribute("data-filtered-out"); if (!t.hidden) shown++; });
        var card = btn.closest(".table-card"), cnt = $(".toolbar-count", card), info = $(".pagination__info span", card);
        if (cnt) cnt.textContent = shown + (shown === 1 ? " result" : " results");
        if (info) info.innerHTML = "Showing <strong>" + (shown ? "1–" + shown : "0") + "</strong> of <strong>" + shown + "</strong>";
      }
      var pill = $("[data-list-filter-count]", btn);
      pill.hidden = !on.length; pill.textContent = on.length;
      chips.hidden = !on.length; chips.innerHTML = "";
      on.forEach(function (p) {
        var c = document.createElement("span");
        c.className = "filter-chip";
        c.innerHTML = esc(p.text) + '<button type="button" aria-label="Remove filter">' + icon("x", "icon--xs") + "</button>";
        c.querySelector("button").addEventListener("click", function () { p.clear(); apply(); });
        chips.appendChild(c);
      });
      if (on.length) {
        var all = document.createElement("button");
        all.type = "button"; all.className = "btn btn--link btn--sm"; all.textContent = "Clear all";
        all.addEventListener("click", function () { picked().forEach(function (p) { p.clear(); }); apply(); });
        chips.appendChild(all);
      }
      CRMUI.refreshFilters();
    }
    function setOpen(open) { panel.hidden = !open; btn.setAttribute("aria-expanded", String(open)); }
    btn.addEventListener("click", function () { setOpen(panel.hidden); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".filter-wrap")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    $$("input[data-lf-key]", panel).forEach(function (i) { i.addEventListener("change", apply); });
    $("[data-list-filter-clear]", panel).addEventListener("click", function () { picked().forEach(function (p) { p.clear(); }); apply(); });
    $$(".combobox", panel).forEach(function (box) {
      var f = byKey[box.getAttribute("data-combobox")];
      CRMUI.initCombo(box, function () { return distinct(f); }, apply);
    });
    return { apply: apply, panel: panel };
  }

  /* ---------- 4. Trash (GEN-09): deleted records of the list, restored by their owner or team leader */
  function buildTrash(items, noun) {
    var btn = $$(".table-toolbar .btn--toolbar").filter(function (b) { return /Trash/.test(b.textContent); })[0];
    var list = $("[data-list-screen]");
    if (!btn || !list) return;
    items = items.filter(function (t) { return R.seesAll || (R.isLeader ? (t.team === R.me.team || t.owner === R.me.name) : t.owner === R.me.name); });
    var title = $(".page-header__title", list).textContent;
    var crumbs = $(".breadcrumb", list).innerHTML.replace(/<span>([^<]*)<\/span>\s*$/, '<a class="cell-muted" href="#">$1</a><svg class="icon"><use href="#i-chevron-right"/></svg><span>Trash</span>');
    var screen = document.createElement("div");
    screen.className = "screen"; screen.hidden = true; screen.setAttribute("data-trash-screen", "");
    function canRestore(t) { return R.seesAll || t.owner === R.me.name || (R.isLeader && t.team === R.me.team); }
    function rows() {
      if (!items.length) return '<tr><td class="first last" colspan="4"><p class="dash-empty">Trash is empty.</p></td></tr>';
      return items.map(function (t, i) {
        return '<tr data-trash-row="' + i + '"><td class="first"><span class="cell-title cell-title--plain">' + esc(t.name) + "</span>" + (t.sub ? '<span class="cell-sub">' + esc(t.sub) + "</span>" : "") +
          '</td><td><span class="person"><span class="avatar avatar--sm">' + esc(CRMUI.initials(t.by)) + "</span>" + esc(t.by) + '</span></td><td class="nowrap">' + esc(t.on) + "</td>" +
          '<td class="last"><div class="row-actions">' + (canRestore(t) ? '<button class="btn btn--secondary btn--sm" type="button" data-restore>' + icon("rotate-ccw") + " Restore</button>" : "") +
          (R.isAdmin ? '<button class="btn btn--danger-outline btn--sm" type="button" data-purge>' + icon("trash-2") + " Delete permanently</button>" : "") + "</div></td></tr>";
      }).join("");
    }
    function draw() {
      screen.innerHTML = '<div class="page-header"><div class="page-header__text"><nav class="breadcrumb" aria-label="Breadcrumb">' + crumbs + "</nav>" +
        '<h1 class="page-header__title" tabindex="-1">Trash · ' + esc(title) + '</h1><p class="page-header__desc">Deleted ' + esc(noun) + ". " +
        (R.isAdmin ? "Restore them, or delete them permanently." : R.isLeader ? "You can restore your own records and those of your team." : "You can restore your own records.") + "</p></div>" +
        '<div class="page-header__actions"><a class="btn btn--secondary btn--toolbar" href="#">' + icon("arrow-left") + " Back to " + esc(title.toLowerCase()) + "</a>" +
        (R.isAdmin ? '<button class="btn btn--destructive btn--sm" type="button" data-empty-trash' + (items.length ? "" : " disabled") + ">" + icon("trash-2") + " Empty Trash</button>" : "") + "</div></div>" +
        '<div class="page-body"><section class="card table-card"><div class="table-toolbar"><span class="toolbar-count">' + items.length + (items.length === 1 ? " record" : " records") + "</span>" +
        '<div class="toolbar-end"><span class="cell-muted">Records stay in Trash until they are restored' + (R.isAdmin ? " or deleted permanently" : "") + ".</span></div></div>" +
        '<div class="table-wrap"><table class="table table--wrap"><thead><tr><th class="first">Name</th><th>Deleted by</th><th class="is-sorted"><span class="sort">Deleted on ' + icon("arrow-down") + '</span></th><th class="last right">Actions</th></tr></thead><tbody>' +
        rows() + "</tbody></table></div></section></div>";
      $$("[data-restore]", screen).forEach(function (b) {
        b.addEventListener("click", function () {
          var t = items.splice(+b.closest("tr").getAttribute("data-trash-row"), 1)[0];
          draw(); CRMUI.showToast("“" + t.name + "” restored.");
        });
      });
      $$("[data-purge]", screen).forEach(function (b) {
        b.addEventListener("click", function () {
          var i = +b.closest("tr").getAttribute("data-trash-row"), t = items[i];
          ask({ title: "Delete permanently?", text: ["“" + esc(t.name) + "” will be deleted permanently. This cannot be undone."], ok: "Delete permanently",
            onOk: function () { items.splice(i, 1); draw(); CRMUI.showToast("Deleted permanently."); } });
        });
      });
      var empty = $("[data-empty-trash]", screen);
      if (empty) empty.addEventListener("click", function () {
        ask({ title: "Empty Trash?", text: ["All " + items.length + " " + noun + " in Trash will be deleted permanently. This cannot be undone."], ok: "Empty Trash",
          onOk: function () { items.length = 0; draw(); CRMUI.showToast("Trash emptied."); } });
      });
    }
    draw();
    list.parentNode.insertBefore(screen, list.nextSibling);
    btn.addEventListener("click", function () { location.hash = "trash"; });
    function route() {
      var on = location.hash === "#trash";
      screen.hidden = !on;
      if (on) { list.hidden = true; var v = $("[data-record-view]"); if (v) v.hidden = true; }
      else if (!/^#view\//.test(location.hash)) list.hidden = false;
    }
    window.addEventListener("hashchange", route);
    setTimeout(route); /* after layout.js has shown the list or a record for the address */
  }

  /* ---------- 5. Record view: Edit and Delete only for those who may use them */
  function viewRights(r) {
    var host = CRMUI.viewRow(), e = $("[data-view-edit]"), d = $("[data-view-delete]");
    if (e) e.hidden = !R.canEdit(r, KIND) || !!(P().noEdit && P().noEdit(r));
    if (d) d.hidden = !(R.canDelete(r, KIND) && !(P().noDelete && P().noDelete(r)));
    if (host && host.hasAttribute("data-read-only") && e) e.hidden = true;
  }

  window.CRMPAGE = {
    ready: function () {
      if (P().filters) P().filters_ = buildFilters(P().filters);
      if (P().trash) buildTrash(P().trash, P().trashNoun || "records");
      if (P().ready) P().ready();
    },
    viewRendered: function (r, view) { viewRights(r); if (P().view) P().view(r, view); },
    drawerOpened: function (mode, r, drawer) { if (P().drawer) P().drawer(mode, r || {}, drawer); },
    beforeSave: function (o) { return P().beforeSave ? P().beforeSave(o) : undefined; },
    beforeDelete: function (r, tr) { var m = P().beforeDelete && P().beforeDelete(r, tr); return m ? blocked(m[0], m[1]) : false; },
    beforeDrop: function (card, stage, from) { return P().beforeDrop ? P().beforeDrop(card, stage, from) : undefined; },
    markWon: function (row) { return P().markWon ? P().markWon(row) : undefined; },
    activityForm: function (f) { if (window.CRMACT) CRMACT.form(f); },
    activityCheck: function (f) { return window.CRMACT ? CRMACT.check(f) : undefined; },
    completeActivity: function (a, r, cb) { return window.CRMACT ? CRMACT.complete(a, r, cb) : undefined; }
  };
  window.CRMV3 = { dateFields: dateFields, pages: pages, blocked: blocked, ask: ask, rec: rec, esc: esc, icon: icon, applyRights: applyRights, KIND: KIND, PAGE: PAGE, $: $, $$: $$, NEXT: NEXT };
})();
