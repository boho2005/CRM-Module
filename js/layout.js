/* Valleysoft CRM mockups - shell & tab behaviour (vanilla JS, UI only) */
(function () {
  "use strict";

  var app = document.querySelector(".app");

  /* 1. Highlight the active side-nav item from the current file name
        and make sure its group is expanded. */
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".side-nav a[href]").forEach(function (link) {
    if (link.getAttribute("href").toLowerCase() === page) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
      var group = link.closest(".side-nav__children");
      if (group) setGroup(group.previousElementSibling, true);
    }
  });

  /* 2. Collapsible side-nav groups */
  function setGroup(btn, open) {
    if (!btn) return;
    btn.setAttribute("aria-expanded", String(open));
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (panel) panel.hidden = !open;
  }
  document.querySelectorAll(".side-nav__group-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setGroup(btn, btn.getAttribute("aria-expanded") !== "true");
    });
  });

  /* 3. Side nav as off-canvas drawer (< 1024px) */
  var toggle = document.querySelector("[data-nav-toggle]");
  var backdrop = document.querySelector(".nav-backdrop");
  if (toggle && app) {
    toggle.addEventListener("click", function () {
      var open = !app.classList.contains("nav-open");
      app.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
  if (backdrop && app) {
    backdrop.addEventListener("click", function () { app.classList.remove("nav-open"); });
  }

  /* 4. Dropdowns (user menu, + New) */
  var dropdowns = document.querySelectorAll("[data-dropdown]");
  function closeAll(except) {
    dropdowns.forEach(function (dd) {
      if (dd === except) return;
      dd.classList.remove("is-open");
      var t = dd.querySelector("[data-dropdown-toggle]");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  }
  dropdowns.forEach(function (dd) {
    var t = dd.querySelector("[data-dropdown-toggle]");
    if (!t) return;
    t.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !dd.classList.contains("is-open");
      closeAll(dd);
      dd.classList.toggle("is-open", open);
      t.setAttribute("aria-expanded", String(open));
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-dropdown]")) closeAll();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeAll(); if (app) app.classList.remove("nav-open"); }
  });

  /* 5. Tabs: [data-tabs] container with .tab[aria-controls] buttons */
  document.querySelectorAll("[data-tabs]").forEach(function (tablist) {
    var tabs = tablist.querySelectorAll(".tab");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (other) {
          var on = other === tab;
          other.classList.toggle("is-active", on);
          other.setAttribute("aria-selected", String(on));
          var panel = document.getElementById(other.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
      });
    });
  });

  /* 7. List pages: record drawer (new / view / edit), delete confirm, toast.
        Rows carry their values in data-record='{"field": "value"}'. */
  var drawer = document.querySelector("[data-record-drawer]");
  var modal = document.querySelector("[data-confirm]");
  var toast = document.querySelector(".toast[data-toast]");
  var toastTimer;

  function showToast(text) {
    if (!toast) return;
    toast.querySelector("[data-toast-text]").textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 3200);
  }

  function initials(name) {
    var p = String(name).trim().split(/\s+/);
    return ((p[0] || "")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
  }

  function renderChips(box, names) {
    box.querySelectorAll(".chip").forEach(function (c) { c.remove(); });
    var input = box.querySelector("input");
    (names || []).forEach(function (n) {
      var chip = document.createElement("span");
      chip.className = "chip";
      var plain = box.hasAttribute("data-chips-plain");
      chip.innerHTML = (plain ? "" : '<span class="avatar avatar--sm"></span>') + '<span class="chip__text"></span>' +
        '<button type="button" aria-label="Remove"><svg class="icon icon--xs"><use href="#i-x"/></svg></button>';
      if (!plain) chip.querySelector(".avatar").textContent = initials(n);
      chip.querySelector(".chip__text").textContent = n;
      chip.querySelector("button").addEventListener("click", function () { chip.remove(); });
      box.insertBefore(chip, input);
    });
  }

  function fillForm(form, rec) {
    form.querySelectorAll("[name]").forEach(function (el) {
      var has = rec && Object.prototype.hasOwnProperty.call(rec, el.name);
      var val = has ? rec[el.name] : null;
      if (el.type === "checkbox") el.checked = has ? !!val : el.hasAttribute("data-default-checked");
      else if (el.type === "radio") el.checked = has ? String(val) === el.value : el.hasAttribute("data-default-checked");
      else el.value = val == null ? (el.getAttribute("data-default") || "") : val;
    });
    form.querySelectorAll("[data-chips]").forEach(function (box) {
      renderChips(box, rec ? rec[box.getAttribute("data-chips")] : []);
    });
  }

  var currentRecord = null;
  var drawerSource = null;
  function openDrawer(mode, rec) {
    if (!drawer) return;
    var form = drawer.querySelector("form");
    var title = drawer.querySelector(".drawer__title");
    title.textContent = drawer.getAttribute("data-title-" + mode);
    currentRecord = rec;
    fillForm(form, rec);
    drawer.querySelectorAll("[data-edit-only]").forEach(function (el) { el.hidden = mode !== "edit"; });
    drawer.querySelectorAll("[data-existing-only]").forEach(function (el) { el.hidden = mode === "new"; });
    var firstTab = drawer.querySelector(".drawer__tabs .tab");
    if (firstTab) firstTab.click();
    if (typeof renderActivityList === "function") renderActivityList();
    var readOnly = mode === "view";
    form.querySelectorAll("input, select, textarea, .chip button").forEach(function (el) { el.disabled = readOnly; });
    drawer.querySelector("[data-save]").hidden = readOnly;
    drawer.querySelector("[data-cancel]").textContent = readOnly ? "Close" : "Cancel";
    drawer.hidden = false;
    var first = form.querySelector("input:not([type=hidden]):not([disabled])");
    if (first) first.focus();
  }
  function closeDrawer() { if (drawer) drawer.hidden = true; }

  function recordOf(el) {
    var tr = el.closest("[data-record]");
    try { return tr ? JSON.parse(tr.getAttribute("data-record")) : null; } catch (e) { return null; }
  }

  document.querySelectorAll("[data-new]").forEach(function (b) {
    b.addEventListener("click", function () {
      var preset = null;
      try { preset = b.hasAttribute("data-preset") ? JSON.parse(b.getAttribute("data-preset")) : null; } catch (e) { preset = null; }
      openDrawer("new", preset);
    });
  });
  document.querySelectorAll("[data-view]").forEach(function (b) {
    b.addEventListener("click", function () { drawerSource = b; openDrawer("view", recordOf(b)); });
  });
  document.querySelectorAll("[data-edit]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); drawerSource = b; openDrawer("edit", recordOf(b)); });
  });
  if (drawer) {
    drawer.querySelectorAll("[data-close], [data-cancel], .drawer__backdrop").forEach(function (b) {
      b.addEventListener("click", closeDrawer);
    });
    drawer.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var form = e.target;
      if (!form.reportValidity()) return;
      closeDrawer();
      showToast(drawer.getAttribute("data-saved-text") || "Saved.");
    });
  }

  var pendingDelete = null;
  document.querySelectorAll("[data-delete]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!modal) return;
      var rec = recordOf(b) || {};
      pendingDelete = b.closest("tr");
      modal.querySelector("[data-confirm-name]").textContent = rec.name || "this record";
      modal.hidden = false;
    });
  });
  if (modal) {
    modal.querySelectorAll("[data-confirm-cancel], .modal__backdrop").forEach(function (b) {
      b.addEventListener("click", function () { modal.hidden = true; });
    });
    modal.querySelector("[data-confirm-ok]").addEventListener("click", function () {
      modal.hidden = true;
      if (pendingDelete) pendingDelete.remove();
      refreshFilters();
      showToast("Moved to trash. You can restore it from Trash.");
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (modal && !modal.hidden) modal.hidden = true; else closeDrawer();
  });
  if (toast) {
    var tclose = toast.querySelector("[data-toast-close]");
    if (tclose) tclose.addEventListener("click", function () { toast.hidden = true; });
  }

  /* 8. Filter tabs on list pages: .tab[data-filter="a b"] shows rows whose
        data-status is in the list ("all" shows everything). With
        data-live-counts the count pills are recalculated from the rows. */
  var filterBars = document.querySelectorAll("[data-filter-tabs]");
  function matches(tab, row) {
    var f = (tab.getAttribute("data-filter") || "all").split(" ");
    return f[0] === "all" || f.indexOf(row.getAttribute("data-status")) !== -1;
  }
  function applyFilter(bar) {
    var card = bar.closest(".table-card") || document;
    var rows = card.querySelectorAll("tbody tr[data-status]");
    var tab = bar.querySelector(".tab.is-active") || bar.querySelector(".tab");
    if (bar.hasAttribute("data-live-counts")) {
      bar.querySelectorAll(".tab").forEach(function (t) {
        var n = 0;
        rows.forEach(function (r) { if (matches(t, r)) n++; });
        t.setAttribute("data-total", n);
        var pill = t.querySelector(".count-pill"); if (pill) pill.textContent = n;
      });
    }
    var shown = 0;
    rows.forEach(function (r) { var on = matches(tab, r); r.hidden = !on; if (on) shown++; });
    var total = tab.getAttribute("data-total") || String(shown);
    var count = card.querySelector("[data-count]");
    var info = card.querySelector("[data-range]");
    if (count) count.textContent = total + " results";
    if (info) info.innerHTML = "Showing <strong>" + (shown ? "1–" + shown : "0") + "</strong> of <strong>" + total + "</strong>";
  }
  function refreshFilters() { filterBars.forEach(applyFilter); }
  filterBars.forEach(function (bar) {
    bar.querySelectorAll(".tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        bar.querySelectorAll(".tab").forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
          t.setAttribute("aria-selected", String(t === tab));
        });
        applyFilter(bar);
      });
    });
    applyFilter(bar);
  });

  /* 9. Form modals: [data-open-modal="id"] opens #id and fills its [name]
        fields from the row / card record or the record open in the drawer. */
  var lastOpener = null;
  function openModal(id, opener) {
    var m = document.getElementById(id);
    if (!m) return;
    lastOpener = opener || null;
    var rec = (opener && recordOf(opener)) || currentRecord || {};
    m.querySelectorAll("[data-from]").forEach(function (el) {
      var v = rec[el.getAttribute("data-from")];
      if ("value" in el && el.tagName !== "BUTTON") el.value = v == null ? "" : v; else el.textContent = v == null ? "" : v;
    });
    var form = m.querySelector("form");
    if (form) form.querySelectorAll("[data-reset]").forEach(function (el) { el.value = el.getAttribute("data-default") || ""; });
    m.hidden = false;
    var first = m.querySelector("select, input:not([type=radio]):not([readonly]), textarea");
    if (first) first.focus();
  }
  var ACT_ICONS = { "Call": "phone", "Meeting": "calendar", "Email": "mail", "To-Do": "square-check", "Product Demo": "calendar", "Upload Signed Contract": "upload" };
  function updateNextActivity(host, form) {
    var type = (form.querySelector("[name=act_type]") || {}).value || "To-Do";
    var due = (form.querySelector("[name=act_due]") || {}).value;
    var el = host.querySelector("[data-next-act]");
    if (!el || !due) return;
    var d = new Date(due + "T00:00:00");
    var label = d.getDate() + " " + d.toLocaleString("en-US", { month: "short" });
    el.className = "next-act";
    el.innerHTML = '<svg class="icon icon--sm"><use href="#i-' + (ACT_ICONS[type] || "calendar") + '"/></svg>';
    el.appendChild(document.createTextNode(label));
    el.title = type;
    try {
      var rec = JSON.parse(host.getAttribute("data-record"));
      rec.next_activity = type + " · " + label;
      host.setAttribute("data-record", JSON.stringify(rec));
    } catch (e) { /* ignore */ }
  }
  document.querySelectorAll("[data-open-modal]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openModal(b.getAttribute("data-open-modal"), b); });
  });
  document.querySelectorAll(".modal[id]:not([data-activity-modal])").forEach(function (m) {
    m.querySelectorAll("[data-modal-close], .modal__backdrop").forEach(function (b) {
      b.addEventListener("click", function () { m.hidden = true; });
    });
    var form = m.querySelector("form");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      m.hidden = true;
      var fromDrawer = lastOpener && lastOpener.closest("[data-record-drawer]");
      var host = lastOpener && (fromDrawer ? (drawerSource && drawerSource.closest("tr, .kanban-card")) : lastOpener.closest("tr, .kanban-card"));
      if (!form.hasAttribute("data-keep-drawer")) closeDrawer();
      if (host && form.hasAttribute("data-update-next")) updateNextActivity(host, form);
      var row = host && host.matches("tr[data-status]") ? host : null;
      var newStatus = form.getAttribute("data-row-status");
      if (row && newStatus) {
        row.setAttribute("data-status", newStatus);
        var badge = row.querySelector("[data-status-badge]");
        if (badge) { badge.className = "badge " + form.getAttribute("data-badge-class"); badge.textContent = form.getAttribute("data-badge-text"); }
      }
      var card = lastOpener && lastOpener.closest(".kanban-card");
      if (card && form.hasAttribute("data-remove-card")) { card.remove(); updateKanban(); }
      showToast(form.getAttribute("data-toast") || "Saved.");
    });
  });
  document.querySelectorAll("[data-toast-action]").forEach(function (b) {
    b.addEventListener("click", function () { closeDrawer(); showToast(b.getAttribute("data-toast-action")); });
  });

  /* 10. Kanban: drag cards between stages, fold / unfold closed stages */
  function money(n) { return "EGP " + n.toLocaleString("en-US"); }
  function updateKanban() {
    document.querySelectorAll(".kanban__col").forEach(function (col) {
      var cards = col.querySelectorAll(".kanban-card");
      var sum = 0;
      cards.forEach(function (c) { sum += Number(c.getAttribute("data-amount") || 0); });
      var cnt = col.querySelector("[data-col-count]"); if (cnt) cnt.textContent = cards.length;
      var s = col.querySelector("[data-col-sum]"); if (s) s.textContent = money(sum);
    });
  }
  var dragged = null;
  document.querySelectorAll(".kanban-card").forEach(function (card) {
    card.setAttribute("draggable", "true");
    card.addEventListener("dragstart", function (e) {
      dragged = card; card.classList.add("is-dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", "card");
    });
    card.addEventListener("dragend", function () {
      card.classList.remove("is-dragging"); dragged = null;
      document.querySelectorAll(".kanban__cards.is-over").forEach(function (z) { z.classList.remove("is-over"); });
    });
  });
  document.querySelectorAll(".kanban__col").forEach(function (col) {
    var zone = col.querySelector(".kanban__cards");
    col.addEventListener("dragover", function (e) { if (!dragged) return; e.preventDefault(); zone.classList.add("is-over"); });
    col.addEventListener("dragleave", function (e) { if (!col.contains(e.relatedTarget)) zone.classList.remove("is-over"); });
    col.addEventListener("drop", function (e) {
      e.preventDefault(); zone.classList.remove("is-over");
      if (!dragged) return;
      var card = dragged;
      var stage = col.getAttribute("data-stage");
      var after = Array.prototype.find.call(zone.querySelectorAll(".kanban-card:not(.is-dragging)"), function (c) {
        var r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2;
      });
      zone.insertBefore(card, after || null);
      updateKanban();
      if (stage === "Lost") openModal("lost-modal", card.querySelector("[data-open-modal]") || card);
      else if (stage === "Won") showToast("“" + (recordOf(card) || {}).name + "” marked as won.");
      else showToast("Moved to " + stage + ".");
    });
    if (col.classList.contains("is-folded")) col.setAttribute("title", "Click to expand");
    col.querySelector(".kanban__head").addEventListener("click", function (e) {
      if (e.target.closest("[data-new]")) return;
      if (col.hasAttribute("data-foldable")) col.classList.toggle("is-folded");
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".modal[id]:not([hidden])").forEach(function (m) { m.hidden = true; });
  });

  /* 12. Activities of a lead / opportunity.
         Each record (row or kanban card) keeps its activities in
         data-record.activities = [{id, type, summary, due, time, assignee, note, done}].
         One shared editor modal [data-activity-modal] adds / edits / deletes them;
         the drawer's Activities tab lists them. */
  var TODAY_ISO = "2026-12-15";
  var ACT_TILE = { "Call": "call", "Meeting": "meeting", "Email": "email", "To-Do": "todo", "Product Demo": "meeting", "Upload Signed Contract": "upload" };
  var actModal = document.querySelector("[data-activity-modal]");
  var actCtx = null;
  var actSeq = 1000;

  function iconSvg(id, cls) {
    return '<svg class="icon ' + (cls || "icon--sm") + '"><use href="#i-' + id + '"/></svg>';
  }
  function escHtml(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : t; return d.innerHTML; }
  function shortDate(iso) {
    var d = new Date(iso + "T00:00:00");
    return d.getDate() + " " + d.toLocaleString("en-US", { month: "short" });
  }
  function kindOf(a) {
    if (a.done) return "done";
    return a.due < TODAY_ISO ? "overdue" : (a.due === TODAY_ISO ? "today" : "planned");
  }
  function sortActs(list) {
    return list.slice().sort(function (a, b) {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      var ka = a.due + (a.time || ""), kb = b.due + (b.time || "");
      return a.done ? kb.localeCompare(ka) : ka.localeCompare(kb);
    });
  }
  function nextOf(rec) {
    return sortActs((rec && rec.activities) || []).filter(function (a) { return !a.done; })[0] || null;
  }
  function hostOf(el) { return el ? el.closest("tr[data-record], .kanban-card[data-record]") : null; }
  function readHost(host) { try { return JSON.parse(host.getAttribute("data-record")); } catch (e) { return null; } }

  function renderIndicator(host, rec) {
    var el = host && host.querySelector("[data-next-act]");
    if (!el) return;
    var n = nextOf(rec);
    if (!n) {
      el.className = "next-act next-act--none";
      el.innerHTML = iconSvg("calendar-plus") + "Schedule";
      el.title = "Schedule an activity";
      return;
    }
    var k = kindOf(n);
    el.className = "next-act next-act--" + k;
    el.innerHTML = iconSvg(ACT_ICONS[n.type] || "calendar") + escHtml(k === "today" ? "Today" + (n.time ? " " + n.time : "") : shortDate(n.due));
    el.title = n.type + ": " + n.summary + " (click to edit)";
  }

  var STATUS_BADGE = { overdue: ["badge--danger", "Overdue"], today: ["badge--warning", "Today"], planned: ["badge--primary", "Upcoming"], done: ["badge--success", "Done"] };

  function renderActivityList() {
    if (!drawer) return;
    var list = drawer.querySelector("[data-activity-list]");
    if (!list) return;
    var acts = sortActs((currentRecord && currentRecord.activities) || []);
    var open = acts.filter(function (a) { return !a.done; }).length;
    drawer.querySelectorAll("[data-activity-count]").forEach(function (c) { c.textContent = open; });
    list.innerHTML = "";
    if (!acts.length) {
      list.innerHTML = '<li class="act-empty">No activities yet. Schedule the first follow-up.</li>';
      return;
    }
    acts.forEach(function (a) {
      var k = kindOf(a), badge = STATUS_BADGE[k];
      var li = document.createElement("li");
      li.className = "act-item" + (a.done ? " is-done" : "");
      li.setAttribute("data-act-id", a.id);
      li.innerHTML =
        '<span class="activity__icon activity__icon--' + (ACT_TILE[a.type] || "todo") + '" title="' + escHtml(a.type) + '">' + iconSvg(ACT_ICONS[a.type] || "calendar", "") + "</span>" +
        '<div class="act-item__main"><p class="act-item__summary">' + escHtml(a.summary || a.type) + "</p>" +
        '<p class="act-item__meta">' + escHtml(a.type) + " · " + escHtml(shortDate(a.due) + (a.time ? ", " + a.time : "")) + " · " + escHtml(a.assignee || "") + "</p>" +
        (a.note ? '<p class="act-item__note">' + escHtml(a.note) + "</p>" : "") + "</div>" +
        '<span class="badge ' + badge[0] + '">' + badge[1] + "</span>" +
        '<div class="row-actions">' +
        '<button class="icon-btn icon-btn--row" type="button" data-act-toggle title="' + (a.done ? "Move back to To do" : "Mark as done") + '">' + iconSvg(a.done ? "rotate-ccw" : "check", "") + "</button>" +
        '<button class="icon-btn icon-btn--row" type="button" data-act-edit title="Edit">' + iconSvg("pencil", "") + "</button>" +
        '<button class="icon-btn icon-btn--row" type="button" data-act-remove title="Remove">' + iconSvg("trash-2", "") + "</button></div>";
      list.appendChild(li);
    });
  }

  /* Save the record back to its row / card and refresh what shows it */
  function commit(ctx) {
    if (ctx.host) {
      ctx.host.setAttribute("data-record", JSON.stringify(ctx.rec));
      renderIndicator(ctx.host, ctx.rec);
    }
    if (ctx.fromDrawer) renderActivityList();
  }

  function openActivity(ctx, act) {
    if (!actModal) return;
    actCtx = ctx; actCtx.act = act || null;
    var f = actModal.querySelector("form");
    actModal.querySelector("[data-act-title]").textContent = act ? "Edit activity" : "Schedule activity";
    actModal.querySelector("[data-act-related]").value = (ctx.rec && ctx.rec.name) || "";
    f.act_type.value = act ? act.type : "Call";
    f.act_due.value = act ? act.due : "2026-12-17";
    f.act_summary.value = act ? (act.summary || "") : "";
    f.act_assignee.value = act ? (act.assignee || "") : ((ctx.rec && ctx.rec.owner) || "Ahmed Hassan");
    f.act_note.value = act ? (act.note || "") : "";
    f.querySelector('[name=act_state][value="' + (act && act.done ? "done" : "todo") + '"]').checked = true;
    actModal.querySelector("[data-act-delete]").hidden = !act;
    actModal.hidden = false;
    f.act_type.focus();
  }

  if (actModal) {
    var actForm = actModal.querySelector("form");
    actModal.querySelectorAll("[data-modal-close], .modal__backdrop").forEach(function (b) {
      b.addEventListener("click", function () { actModal.hidden = true; });
    });
    actForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!actForm.reportValidity() || !actCtx) return;
      var rec = actCtx.rec;
      rec.activities = rec.activities || [];
      var a = actCtx.act || { id: "n" + (actSeq++) };
      a.type = actForm.act_type.value;
      a.due = actForm.act_due.value;
      a.summary = actForm.act_summary.value || a.type;
      a.assignee = actForm.act_assignee.value;
      a.note = actForm.act_note.value;
      a.done = actForm.querySelector("[name=act_state]:checked").value === "done";
      if (!actCtx.act) rec.activities.push(a);
      commit(actCtx);
      actModal.hidden = true;
      showToast(actCtx.act ? "Activity updated." : "Activity scheduled.");
    });
    actModal.querySelector("[data-act-delete]").addEventListener("click", function () {
      if (!actCtx || !actCtx.act) return;
      var id = actCtx.act.id;
      actCtx.rec.activities = actCtx.rec.activities.filter(function (x) { return x.id !== id; });
      commit(actCtx);
      actModal.hidden = true;
      showToast("Activity removed.");
    });
  }

  /* Openers on rows and kanban cards */
  document.querySelectorAll("[data-activity]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var host = hostOf(b);
      var rec = host ? readHost(host) : null;
      if (!rec) return;
      var ctx = { host: host, rec: rec, fromDrawer: false };
      openActivity(ctx, b.getAttribute("data-activity") === "next" ? nextOf(rec) : null);
    });
  });

  /* Inside the drawer: Activities tab */
  if (drawer) {
    var addBtn = drawer.querySelector("[data-activity-add]");
    function drawerCtx() { return { host: hostOf(drawerSource), rec: currentRecord, fromDrawer: true }; }
    if (addBtn) addBtn.addEventListener("click", function () { if (currentRecord) openActivity(drawerCtx(), null); });
    var list = drawer.querySelector("[data-activity-list]");
    if (list) list.addEventListener("click", function (e) {
      var btn = e.target.closest("button"); if (!btn || !currentRecord) return;
      var li = btn.closest("[data-act-id]"); if (!li) return;
      var id = li.getAttribute("data-act-id");
      var a = (currentRecord.activities || []).filter(function (x) { return x.id === id; })[0];
      if (!a) return;
      var ctx = drawerCtx();
      if (btn.hasAttribute("data-act-edit")) openActivity(ctx, a);
      else if (btn.hasAttribute("data-act-toggle")) {
        a.done = !a.done; commit(ctx);
        showToast(a.done ? "Activity marked as done." : "Activity moved back to To do.");
      } else if (btn.hasAttribute("data-act-remove")) {
        currentRecord.activities = currentRecord.activities.filter(function (x) { return x.id !== id; });
        commit(ctx); showToast("Activity removed.");
      }
    });
  }

  /* 13. My Activities rows: toggle done / not done */
  document.querySelectorAll("[data-toggle-done]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tr = btn.closest("tr");
      var done = tr.getAttribute("data-status") !== "done";
      var due = tr.getAttribute("data-due");
      var k = done ? "done" : (due < TODAY_ISO ? "overdue" : (due === TODAY_ISO ? "today" : "planned"));
      tr.setAttribute("data-status", k);
      tr.classList.toggle("is-done", done);
      var badge = tr.querySelector("[data-status-badge]");
      if (badge) { badge.className = "badge " + STATUS_BADGE[k][0]; badge.textContent = STATUS_BADGE[k][1]; }
      btn.className = "row-btn" + (done ? "" : " row-btn--done");
      btn.innerHTML = done ? iconSvg("rotate-ccw") + " Mark to do" : iconSvg("check") + " Mark done";
      btn.title = done ? "Move back to To do" : "Mark as done";
      try { var rec = JSON.parse(tr.getAttribute("data-record")); rec.done = done; tr.setAttribute("data-record", JSON.stringify(rec)); } catch (e2) { /* ignore */ }
      refreshFilters();
      showToast(done ? "Activity marked as done." : "Activity moved back to To do.");
    });
  });

  /* 11. Mark activity done (list rows) */
  document.querySelectorAll("[data-done]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var row = btn.closest("tr");
      if (row) row.remove();
      showToast("Activity marked as done.");
    });
  });

  /* 6. "Mark done": visual feedback only */
  document.querySelectorAll("[data-mark-done]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var row = btn.closest(".activity");
      if (row) row.style.opacity = getComputedStyle(document.documentElement).getPropertyValue("--opacity-dim");
      btn.disabled = true;
      btn.lastChild.textContent = " Done";
    });
  });
})();
