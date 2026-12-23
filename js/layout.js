/* Valleysoft CRM mockups - shell & tab behaviour (vanilla JS, UI only) */
(function () {
  "use strict";

  var app = document.querySelector(".app");
  /* Page rules and new dialogs live in js/crm.js (window.CRMPAGE): layout.js asks it at these points */
  function hook(name) { var f = window.CRMPAGE && window.CRMPAGE[name]; return f ? f.apply(null, Array.prototype.slice.call(arguments, 1)) : undefined; }

  /* 1. Highlight the active side-nav item from the current file name
        and make sure its group is expanded. */
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  /* Groups the user opened or closed on earlier pages keep that state (for this browser tab) */
  var NAV_KEY = "crm-nav-groups", navState = {};
  try { navState = JSON.parse(sessionStorage.getItem(NAV_KEY) || "{}"); } catch (e) { navState = {}; }
  document.querySelectorAll(".side-nav__group-btn").forEach(function (btn) {
    var id = btn.getAttribute("aria-controls");
    if (id in navState) setGroup(btn, navState[id]);
  });
  document.querySelectorAll(".side-nav a[href]").forEach(function (link) {
    if (link.getAttribute("href").split(/[?#]/)[0].toLowerCase() === page) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
      var group = link.closest(".side-nav__children");
      if (group) { setGroup(group.previousElementSibling, true); navState[group.id] = true; saveNav(); }
    }
  });

  function saveNav() {
    try { sessionStorage.setItem(NAV_KEY, JSON.stringify(navState)); } catch (e) { /* storage off: groups follow the page */ }
  }

  /* 2. Collapsible side-nav groups */
  function setGroup(btn, open) {
    if (!btn) return;
    btn.setAttribute("aria-expanded", String(open));
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (panel) panel.hidden = !open;
  }
  document.querySelectorAll(".side-nav__group-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      setGroup(btn, open);
      navState[btn.getAttribute("aria-controls")] = open;
      saveNav();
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
  var drawerMode = null;
  function openDrawer(mode, rec) {
    if (!drawer) return;
    var form = drawer.querySelector("form");
    var title = drawer.querySelector(".drawer__title");
    title.textContent = drawer.getAttribute("data-title-" + mode);
    currentRecord = rec;
    drawerMode = mode;
    fillForm(form, rec);
    drawer.querySelectorAll("[data-edit-only]").forEach(function (el) { el.hidden = mode !== "edit"; });
    drawer.querySelectorAll("[data-existing-only]").forEach(function (el) { el.hidden = mode === "new"; });
    var firstTab = drawer.querySelector(".drawer__tabs .tab");
    if (firstTab) firstTab.click();
    renderActivities(drawer, rec);
    showOpenOnly(drawer, rec);
    var readOnly = mode === "view";
    form.querySelectorAll("input, select, textarea, .chip button").forEach(function (el) { el.disabled = readOnly; });
    drawer.querySelector("[data-save]").hidden = readOnly;
    drawer.querySelector("[data-cancel]").textContent = readOnly ? "Close" : "Cancel";
    drawer.hidden = false;
    hook("drawerOpened", mode, rec, drawer);
    var first = form.querySelector("input:not([type=hidden]):not([disabled]):not([readonly])");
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
    b.addEventListener("click", function () {
      if (recordView) { location.hash = "view/" + encodeURIComponent(recordOf(b).id); return; }
      drawerSource = b; openDrawer("view", recordOf(b));
    });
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
      var host = drawerSource && drawerSource.closest("tr, .kanban-card");
      function done(toast) {
        if (recordView && drawerMode === "edit" && host) saveRecord(host, form);
        closeDrawer();
        showToast(toast || drawer.getAttribute("data-saved-text") || "Saved.");
      }
      /* a page rule may stop the save, or ask a question first and call done() itself */
      if (hook("beforeSave", { mode: drawerMode, rec: currentRecord, form: form, host: host, done: done }) === false) return;
      done();
    });
  }

  var pendingDelete = null;
  document.querySelectorAll("[data-delete]").forEach(function (b) {
    b.addEventListener("click", function () { confirmDelete(b.closest("tr")); });
  });
  function confirmDelete(tr) {
    if (!modal) return;
    if (hook("beforeDelete", recordOf(tr), tr)) return; /* a rule blocks it: the page shows why */
    pendingDelete = tr;
    modal.querySelector("[data-confirm-name]").textContent = (recordOf(tr) || {}).name || "this record";
    modal.hidden = false;
  }
  if (modal) {
    modal.querySelectorAll("[data-confirm-cancel], .modal__backdrop").forEach(function (b) {
      b.addEventListener("click", function () { modal.hidden = true; });
    });
    modal.querySelector("[data-confirm-ok]").addEventListener("click", function () {
      modal.hidden = true;
      if (pendingDelete) pendingDelete.remove();
      if (viewRow && pendingDelete === viewRow) location.hash = "";
      refreshFilters();
      renumber();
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

  /* 7b. Full-screen record view. A page that contains [data-record-view] shows
         the record there (address #view/<id>, so Back returns to the list);
         pages without it keep the read-only drawer.
         [data-field][data-as] elements, in the view and in the rows, are filled
         from the record. */
  var recordView = document.querySelector("[data-record-view]");
  var listScreen = document.querySelector("[data-list-screen]");
  var listTitle = document.title;
  var viewRow = null;

  var RENDER = {
    text: function (v) { return escHtml(v) || "—"; },
    money: function (v, rec) { return v ? escHtml((rec.currency || "EGP") + " " + v) : "—"; },
    initials: function (v) { return escHtml(initials(v)); },
    stage: function (v) { return '<span class="badge badge--stage-' + v.toLowerCase() + '">' + escHtml(v) + "</span>"; },
    cardtags: function (v) { return (v || []).length ? RENDER.tags(v) : ""; },
    list: function (v) { return escHtml((v || []).join(", ")) || "—"; },
    code: function (v) { return v ? '<span class="cell-mono">' + escHtml(v) + "</span>" : "—"; },
    acttile: function (v) {
      return '<span class="activity__icon activity__icon--' + (ACT_TILE[v] || "todo") + '" title="' + escHtml(v) + '">' + iconSvg(ACT_ICONS[v] || "calendar", "") + "</span>";
    },
    acttype: function (v) { return '<span class="person">' + RENDER.acttile(v) + escHtml(v) + "</span>"; },
    actstatus: function (v, rec) { var b = STATUS_BADGE[actKind(rec)]; return '<span class="badge ' + b[0] + '">' + b[1] + "</span>"; },
    duein: function (v, rec) {
      var k = actKind(rec), n = Math.round((new Date(v) - new Date(TODAY_ISO)) / 864e5);
      var t = k === "done" ? "" : k === "today" ? "Today" + (rec.time ? ", " + hm(rec.time) : "") : k === "overdue" ? -n + (n === -1 ? " day" : " days") + " overdue" : n === 1 ? "Tomorrow" : "in " + n + " days";
      return '<span class="cell-sub activity__due' + (k === "overdue" || k === "today" ? " activity__due--" + k : "") + '">' + escHtml(t) + "</span>";
    },
    related: function (v, rec) {
      if (!v) return "—";
      var id = v.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
      return '<a class="link" href="' + (rec.related_kind === "lead" ? "leads" : "opportunities") + ".html#view/" + escHtml(id) + '">' + escHtml(v) + "</a>";
    },
    percent: function (v) { return v === "" || v == null ? "—" : escHtml(v) + "%"; },
    date: function (v) { return v ? dmy(v) : "—"; }, /* GEN-02: DD/MM/YYYY everywhere */
    tags: function (v) {
      var color = { Banking: "blue", Government: "navy", Enterprise: "green", SME: "cyan", Upsell: "amber", Urgent: "red", "Partner Referral": "orange", Cloud: "blue", ERP: "green" };
      return (v || []).map(function (t) { return '<span class="tag-chip tag--' + (color[t] || "slate") + '">' + escHtml(t) + "</span>"; }).join(" ") || "—";
    },
    stars: function (v) {
      if (!Number(v)) return "";
      return '<span class="stars" title="Priority">' + [1, 2, 3].map(function (i) {
        return '<svg class="icon' + (i <= Number(v) ? " is-on" : "") + '"><use href="#i-star"/></svg>';
      }).join("") + "</span>";
    },
    priority: function (v) { return Number(v) ? '<span class="title-line">' + RENDER.stars(v) + ["", "Medium", "High", "Very high"][v] + "</span>" : "Normal"; },
    avatar: function (v) { return v ? '<span class="avatar avatar--sm" title="' + escHtml(v) + '">' + escHtml(initials(v)) + "</span>" : "—"; },
    leadstatus: function (v) { return '<span class="badge badge--' + ({ New: "neutral", "In progress": "primary", Contacted: "primary", Converted: "success", Disqualified: "danger" }[v] || "neutral") + '">' + escHtml(v) + "</span>"; },
    tile: function (v) {
      var t = { "Call": ["phone", "call"], "Meeting": ["calendar", "meeting"], "Email": ["mail", "email"], "To-Do": ["square-check", "todo"], "Upload document": ["upload", "upload"] }[v];
      return '<span class="activity__icon activity__icon--' + t[1] + '">' + iconSvg(t[0], "") + "</span>";
    },
    category: function (v) { return '<span class="person">' + RENDER.tile(v) + escHtml(v) + "</span>"; },
    due: function (v) { return v === "" || v == null ? "—" : Number(v) === 0 ? "same day" : "in " + escHtml(v) + (Number(v) === 1 ? " day" : " days"); },
    color: function (v) { return '<span class="tag-chip tag--' + escHtml(v) + '">' + escHtml(v.charAt(0).toUpperCase() + v.slice(1)) + "</span>"; },
    bool: function (v) { return v ? '<span class="bool bool--yes">' + iconSvg("check") + " Yes</span>" : '<span class="cell-muted">No</span>'; },
    stagetype: function (v) { return '<span class="badge badge--' + ({ Won: "success", Lost: "danger" }[v] || "neutral") + '">' + escHtml(v) + "</span>"; },
    role: function (v) { return '<span class="badge badge--' + (v === "Team leader" ? "primary" : "neutral") + '">' + escHtml(v) + "</span>"; },
    team: function (v) { return v ? '<a class="link" href="sales-teams.html#view/' + escHtml(v.toLowerCase().replace(/ /g, "-")) + '">' + escHtml(v) + "</a>" : "—"; },
    count: function (v) { var n = (v || []).length; return n + (n === 1 ? " member" : " members"); },
    status: function (v) { return v ? '<span class="badge badge--success">Active</span>' : '<span class="badge badge--neutral">Archived</span>'; },
    person: function (v) { return v ? '<span class="person"><span class="avatar avatar--sm">' + escHtml(initials(v)) + "</span>" + escHtml(v) + "</span>" : "—"; },
    people: function (v) { return (v || []).length ? '<span class="people">' + v.map(function (n) { return RENDER.person(n); }).join("") + "</span>" : "—"; },
    stack: function (v) {
      return (v || []).length ? '<span class="avatar-stack">' + v.map(function (n) {
        return '<span class="avatar avatar--sm" title="' + escHtml(n) + '">' + escHtml(initials(n)) + "</span>";
      }).join("") + "</span>" : "—";
    }
  };
  function renderFields(root, rec) {
    root.querySelectorAll("[data-field]").forEach(function (el) {
      var as = el.getAttribute("data-as"), fn = RENDER[as] || (window.CRMRENDER || {})[as]; /* CRMRENDER: js/crm-pages.js */
      el.innerHTML = fn(rec[el.getAttribute("data-field")], rec);
    });
  }
  function renderView(rec) {
    renderFields(recordView, rec);
    renderActivities(recordView, rec);
    renderHistory(rec);
    renderOpportunities(rec);
    recordView.querySelectorAll("[data-lost-only]").forEach(function (el) { el.hidden = rec.stage !== "Lost"; });
    document.title = rec.name + " · " + listTitle;
    hook("viewRendered", rec, recordView);
  }
  function nowStamp() {
    return new Date().toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  /* History of an opportunity: record.history = [{at, by, from, to, reason}], oldest first.
     The first event is the creation (no from). Every change of stage adds one. */
  function logStage(rec, from) {
    if (!rec.history || !from || rec.stage === from) return;
    var ev = { at: nowStamp(), by: window.CRMROLE ? CRMROLE.me.name : "Ahmed Hassan", from: from, to: rec.stage, reason: rec.stage === "Lost" ? rec.lost_reason : "" };
    if (rec.stage === "Won") ev.value = (rec.currency || "EGP") + " " + (rec.won_value || rec.amount);
    rec.history.push(ev);
  }
  function renderHistory(rec) {
    var list = recordView.querySelector("[data-history-list]");
    if (!list) return;
    /* OPP-11: creation, stage changes, salesperson and expected revenue changes, won (value), lost (reason), reopened (what was removed) */
    list.innerHTML = (rec.history || []).slice().reverse().map(function (h) {
      var closed = h.from === "Won" || h.from === "Lost", change = h.kind === "owner" || h.kind === "amount";
      var kind = h.kind === "owner" ? ["user", "email", "Salesperson changed"] : h.kind === "amount" ? ["coins", "upload", "Expected revenue changed"] :
        !h.from ? ["plus", "call", "Opportunity created"] : h.to === "Won" ? ["trophy", "meeting", "Marked as won"] : h.to === "Lost" ? ["x", "lost", "Marked as lost"] :
        closed ? ["rotate-ccw", "todo", "Reopened"] : ["arrow-right", "call", "Stage changed"];
      var extra = h.value ? " · Won value: " + escHtml(h.value) : h.reason ? " · Reason: " + escHtml(h.reason) : h.removed ? " · Removed: " + escHtml(h.removed) : "";
      var right = change ? '<span class="history-change">' + escHtml(h.old) + iconSvg("arrow-right") + "<strong>" + escHtml(h.new) + "</strong></span>" :
        '<span class="history-stages">' + (h.from ? RENDER.stage(h.from) + iconSvg("arrow-right") : "") + RENDER.stage(h.to) + "</span>";
      return '<li class="act-item"><span class="activity__icon activity__icon--' + kind[1] + '">' + iconSvg(kind[0], "") + '</span><div class="act-item__main"><p class="act-item__summary">' + kind[2] + "</p>" +
        '<p class="act-item__meta">' + escHtml(h.at + " · by " + h.by) + extra + "</p></div>" + right + "</li>";
    }).join("");
  }
  /* All opportunities of an account (js/dashboard-data.js), newest first */
  function renderOpportunities(rec) {
    var box = recordView.querySelector("[data-account-opportunities]");
    if (!box) return;
    function iso(d) { return d.created.split("/").reverse().join("-"); }
    /* ACC-02: only the opportunities the user may open; Value = won value for won deals, else expected revenue */
    var list = CRM.deals.filter(function (d) { return CRM.slug(d.account) === rec.id && (!window.CRMROLE || CRMROLE.canSee(d, "sales")); }).sort(function (a, b) { return iso(b).localeCompare(iso(a)) || a.name.localeCompare(b.name); });
    recordView.querySelector("[data-opportunity-count]").textContent = list.length;
    box.innerHTML = !list.length ? '<p class="dash-empty">No opportunities yet.</p>' :
      '<table class="table table--wrap"><thead><tr><th class="first">Opportunity</th><th>Stage</th><th class="num">Value</th><th>Salesperson</th><th class="last is-sorted">Created ' + iconSvg("arrow-down", "") + "</th></tr></thead><tbody>" +
      list.map(function (d) {
        return '<tr><td class="first"><a class="cell-title" href="opportunities.html#view/' + escHtml(encodeURIComponent(d.id)) + '">' + escHtml(d.name) + "</a></td><td>" + RENDER.stage(d.stage) + '</td><td class="num">EGP ' + (d.stage === "Won" ? d.won || d.amount : d.amount).toLocaleString("en-US") +
          "</td><td>" + RENDER.person(d.owner) + '</td><td class="last nowrap">' + RENDER.date(iso(d)) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  /* Sample history: the stages passed between Created and Updated, always the same for a record */
  function sampleHistory(rec) {
    function parse(t) { return new Date(stampTime(t)); }
    function stamp(d) { return d.toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
    var seed = Array.prototype.reduce.call(rec.id, function (s, c) { return (s * 31 + c.charCodeAt(0)) % 9973; }, 7);
    var open = ["New", "Qualified", "Proposal", "Negotiation"], at = open.indexOf(rec.stage), closed = at === -1;
    var path = open.slice(0, closed ? (rec.stage === "Won" ? 4 : 1 + seed % 4) : at + 1).concat(closed ? [rec.stage] : []);
    /* The user who made a change is not always the salesperson: here the team leader made some of the last ones */
    var leader = { "Corporate Sales": "Mona Adel", "SME Sales": "Youssef Samir", "Government Sales": "Karim Fathy" }[rec.team];
    var byLeader = leader && (rec.stage === "Lost" ? seed % 2 === 0 : seed % 4 === 0);
    var start = parse(rec.created), end = rec.updated ? parse(rec.updated) : new Date(TODAY_ISO + "T09:00:00"), last = start;
    return path.map(function (stage, i) {
      var d = start;
      if (i && closed && i === path.length - 1) d = end;
      else if (i) {
        d = new Date(+start + (end - start) * i / (path.length - (closed ? 1 : 0)) * (0.8 + (seed * i % 20) / 100));
        d.setHours(9 + seed * (i + 1) % 7, seed * (i + 3) % 60);
        while (d.getDay() === 5 || d.getDay() === 6) d.setDate(d.getDate() - 1); /* Friday, Saturday */
        if (d <= last) d = new Date(+last + 36e5);
        if (d > end) d = end;
      }
      last = d;
      return { at: stamp(d), by: byLeader && i && i === path.length - 1 ? leader : rec.owner, from: i ? path[i - 1] : "", to: stage, reason: stage === "Lost" ? rec.lost_reason : "" };
    });
  }
  /* An activity keeps the stage the opportunity had when the activity was created */
  function stampTime(t) { var p = t.split(/[^0-9]+/); return +new Date(p[2], p[1] - 1, p[0], p[3] || 9, p[4] || 0); }
  function stageWhenCreated(rec, a) {
    if (!a.created) { /* records of js/dashboard-data.js: four days before it is due, but not before the opportunity or after today */
      var d = new Date(Math.min(+new Date(a.due + "T09:45:00") - 4 * 864e5, +new Date(TODAY_ISO + "T08:30:00")));
      a.created = stampTime(rec.created) > +d ? rec.created : d.toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    var h = rec.history.filter(function (h) { return h.to && stampTime(h.at) <= stampTime(a.created); }).pop(); /* stage events only */
    return h ? h.to : rec.history[0].to;
  }
  function addHistory(row) {
    var rec = recordOf(row);
    if (!rec || !rec.stage) return;
    if (!rec.history) rec.history = sampleHistory(rec); /* a record may bring its own history */
    (rec.activities || []).forEach(function (a) { if (a.stage !== "Lead") a.stage = stageWhenCreated(rec, a); }); /* planned on the lead: "Lead" (OPP-09) */
    row.setAttribute("data-record", JSON.stringify(rec));
  }
  /* My Activities records keep done as "true" / "false" (the form's Status) */
  function actKind(rec) { return kindOf({ due: rec.due, done: rec.done === "true" }); }
  /* Closed leads and opportunities: hide what only makes sense while open */
  function showOpenOnly(root, rec) {
    var closed = !!rec && ["Converted", "Disqualified", "Won", "Lost"].indexOf(rec.status || rec.stage) !== -1;
    root.querySelectorAll("[data-open-only]").forEach(function (el) { el.hidden = closed; });
    root.querySelectorAll("[data-closed-only]").forEach(function (el) { el.hidden = !closed; });
  }
  /* Close a lead / opportunity: status of the row (for the tabs), record, view */
  function closeRecord(row, status, label, extra) {
    var rec = recordOf(row), from = rec.stage;
    rec["status" in rec ? "status" : "stage"] = label;
    Object.keys(extra || {}).forEach(function (k) { rec[k] = extra[k]; });
    logStage(rec, from);
    rec.updated = nowStamp();
    row.setAttribute("data-record", JSON.stringify(rec));
    row.setAttribute("data-status", status);
    renderFields(row, rec);
    showOpenOnly(row, rec);
    if (row === viewRow) renderView(rec);
    refreshFilters();
  }
  function rowById(id) {
    return Array.prototype.find.call(document.querySelectorAll("tr[data-record], .kanban-card[data-record]"), function (tr) { return recordOf(tr).id === id; }) || laterRow(id);
  }
  /* A record of a later page of the list (js/dashboard-data.js): it gets a hidden row, so it can be opened */
  function laterRow(id) {
    var first = document.querySelector("tr[data-record]"), rec = window.CRM && first && CRM.record(page, id);
    if (!rec) return null;
    var tr = first.cloneNode(true);
    tr.setAttribute("data-record", JSON.stringify(rec));
    tr.setAttribute("data-off-page", ""); tr.hidden = true;
    tr.setAttribute("data-status", "due" in rec ? actKind(rec) : { Won: "won", Lost: "lost" }[rec.stage] || "open");
    first.parentNode.appendChild(tr);
    addHistory(tr);
    renderFields(tr, rec);
    return tr;
  }
  function showRoute() {
    var m = location.hash.match(/^#view\/(.+)$/);
    viewRow = m ? rowById(decodeURIComponent(m[1])) : null;
    closeDrawer();
    if (modal) modal.hidden = true;
    listScreen.hidden = !!viewRow;
    recordView.hidden = !viewRow;
    document.title = listTitle;
    if (!viewRow) return;
    var rec = recordOf(viewRow);
    renderView(rec);
    var firstTab = recordView.querySelector(".tab");
    if (firstTab) firstTab.click(); /* a record always opens on its details */
    recordView.querySelector("h1").focus();
  }
  /* Saving an edit updates the record, its row and the open view */
  function saveRecord(tr, form) {
    var rec = recordOf(tr), from = rec.stage, wasOwner = rec.owner, wasAmount = rec.amount, wasCur = rec.currency;
    form.querySelectorAll("[name]").forEach(function (el) {
      if (el.type === "checkbox") rec[el.name] = el.checked;
      else if (el.type !== "radio") {
        var val = el.value.trim();
        var num = Number(val.replace(/,/g, ""));
        rec[el.name] = el.inputMode === "numeric" && val && !isNaN(num) ? num.toLocaleString("en-US") : val;
      }
      else if (el.checked) rec[el.name] = el.value;
    });
    form.querySelectorAll("[data-chips]").forEach(function (box) {
      rec[box.getAttribute("data-chips")] = Array.prototype.map.call(box.querySelectorAll(".chip__text"), function (c) { return c.textContent; });
    });
    if ("due" in rec) rec.name = rec.summary || rec.type; /* an activity is named by its summary */
    rec.updated = nowStamp();
    logStage(rec, from);
    if (rec.history && rec.stage) { /* OPP-11 */
      var by = window.CRMROLE ? CRMROLE.me.name : "Ahmed Hassan";
      if (wasOwner !== rec.owner) rec.history.push({ at: rec.updated, by: by, kind: "owner", old: wasOwner || "—", new: rec.owner || "—" });
      if (wasAmount !== rec.amount || wasCur !== rec.currency) rec.history.push({ at: rec.updated, by: by, kind: "amount", old: (wasCur || "EGP") + " " + wasAmount, new: (rec.currency || "EGP") + " " + rec.amount });
    }
    tr.setAttribute("data-record", JSON.stringify(rec));
    tr.classList.toggle("is-archived", rec.active === false);
    renderFields(tr, rec);
    placeBySequence(tr);
    if ("due" in rec) {
      var kind = actKind(rec);
      tr.setAttribute("data-status", kind);
      tr.classList.toggle("is-done", kind === "done");
      refreshFilters();
    }
    if (rec.stage) { /* choosing an open stage reopens a won / lost opportunity */
      tr.setAttribute("data-status", { Won: "won", Lost: "lost" }[rec.stage] || "open");
      showOpenOnly(tr, rec);
      refreshFilters();
    }
    rec = recordOf(tr);
    if (tr === viewRow) renderView(rec);
  }
  if (recordView) {
    recordView.querySelector("[data-view-edit]").addEventListener("click", function () {
      drawerSource = viewRow; openDrawer("edit", recordOf(viewRow));
    });
    recordView.querySelector("[data-view-delete]").addEventListener("click", function () { confirmDelete(viewRow); });
    window.addEventListener("hashchange", showRoute);
  }

  /* 7c. Reorder rows: <tbody data-sortable>, dragged by [data-drag-handle]
         (mouse, touch) or moved with the arrow keys. record.sequence follows
         the row position. */
  var sortable = document.querySelector("tbody[data-sortable]");
  function renumber() {
    if (!sortable) return;
    Array.prototype.forEach.call(sortable.rows, function (tr, i) {
      var rec = recordOf(tr);
      if (Number(rec.sequence) === i + 1 && typeof rec.sequence === "number") return;
      rec.sequence = i + 1;
      tr.setAttribute("data-record", JSON.stringify(rec));
      renderFields(tr, rec);
    });
  }
  /* The sequence can also be typed in the form: move the row to match */
  function placeBySequence(tr) {
    if (!sortable) return;
    var others = Array.prototype.filter.call(sortable.rows, function (r) { return r !== tr; });
    var pos = parseInt(recordOf(tr).sequence, 10);
    if (isNaN(pos)) pos = tr.sectionRowIndex + 1;
    sortable.insertBefore(tr, others[Math.max(1, pos) - 1] || null);
    renumber();
  }
  function orderSaved(tr, from) {
    if (tr.sectionRowIndex === from) return;
    renumber();
    showToast(recordOf(tr).name + " moved to position " + (tr.sectionRowIndex + 1) + ".");
  }
  if (sortable) sortable.querySelectorAll("[data-drag-handle]").forEach(function (handle) {
    var tr = handle.closest("tr"), from = null;
    /* The neighbours move around the dragged row, so it keeps the pointer */
    function up() { var p = tr.previousElementSibling; if (p) sortable.insertBefore(p, tr.nextElementSibling); }
    function down() { var n = tr.nextElementSibling; if (n) sortable.insertBefore(n, tr); }
    function middle(el) { var r = el.getBoundingClientRect(); return r.top + r.height / 2; }
    handle.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      from = tr.sectionRowIndex;
      handle.setPointerCapture(e.pointerId);
      tr.classList.add("is-dragging");
    });
    handle.addEventListener("pointermove", function (e) {
      if (from === null) return;
      while (tr.previousElementSibling && e.clientY < middle(tr.previousElementSibling)) up();
      while (tr.nextElementSibling && e.clientY > middle(tr.nextElementSibling)) down();
    });
    ["pointerup", "pointercancel"].forEach(function (type) {
      handle.addEventListener(type, function () {
        if (from === null) return;
        tr.classList.remove("is-dragging");
        orderSaved(tr, from);
        from = null;
      });
    });
    handle.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      var at = tr.sectionRowIndex;
      if (e.key === "ArrowUp") up(); else down();
      orderSaved(tr, at);
    });
  });

  /* 8. Filter tabs on list pages: .tab[data-filter="a b"] shows rows whose
        data-status is in the list ("all" shows everything). With
        data-live-counts the count pills are recalculated from the rows. */
  var filterBars = document.querySelectorAll("[data-filter-tabs]");
  function matches(tab, row) {
    if (row.hasAttribute("data-off-page")) return false; /* belongs to a later page of the list */
    if (row.hasAttribute("data-filtered-out")) return false; /* hidden by the Filters panel */
    if (row.hasAttribute("data-scope-out")) return false; /* not in the chosen team view */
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
    var total = card.querySelector("tr[data-filtered-out]") ? String(shown) : tab.getAttribute("data-total") || String(shown);
    var count = card.querySelector("[data-count]");
    var info = card.querySelector("[data-range]");
    if (count) count.textContent = total + " results";
    if (info) info.innerHTML = "Showing <strong>" + (shown ? "1–" + shown : "0") + "</strong> of <strong>" + total + "</strong>";
  }
  function refreshFilters() { filterBars.forEach(applyFilter); refreshBoard(); }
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
    var label = dmy(due);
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
      var row = host && host.matches("tr[data-status], .kanban-card") ? host : null;
      var newStatus = form.getAttribute("data-row-status");
      if (row && newStatus) {
        var reason = form.querySelector("[name=lost_reason]");
        closeRecord(row, newStatus, form.getAttribute("data-badge-text"), reason ? { lost_reason: reason.value, probability: 0 } : null);
        var badge = row.querySelector("[data-status-badge]");
        if (badge) { badge.className = "badge " + form.getAttribute("data-badge-class"); badge.textContent = form.getAttribute("data-badge-text"); }
      }
      showToast(form.getAttribute("data-toast") || "Saved.");
    });
  });
  document.querySelectorAll("[data-mark-won]").forEach(function (b) {
    b.addEventListener("click", function () {
      var row = drawerSource && drawerSource.closest("tr[data-status], .kanban-card");
      if (hook("markWon", row) === false) return;
      closeDrawer();
      if (row) closeRecord(row, "won", "Won", { probability: 100 });
      showToast("Opportunity marked as won.");
    });
  });
  document.querySelectorAll("[data-toast-action]").forEach(function (b) {
    b.addEventListener("click", function () { closeDrawer(); showToast(b.getAttribute("data-toast-action")); });
  });

  /* 10. Kanban board. The record of each card is the truth: refreshBoard()
         puts every card in the column of its stage, applies search, scope and
         filters, and recalculates the totals. */
  var board = document.querySelector(".kanban");
  var filterInputs = document.querySelectorAll("[data-filter-key]");
  var filterDates = document.querySelectorAll("[data-filter-date]");
  var boardSearch = document.querySelector("[data-board-search]");
  var boardScope = document.querySelector("[data-board-scope]");
  var NEXT_LABEL = { overdue: "Overdue", today: "Today", planned: "Upcoming" };

  function amountOf(rec) { return Number(String(rec.amount || 0).replace(/,/g, "")) || 0; }
  function wonOf(rec) { return Number(String(rec.won_value || rec.amount || 0).replace(/,/g, "")) || 0; }
  /* Amounts in different currencies are listed side by side, never added up */
  function sumText(recs, value) {
    var by = {};
    recs.forEach(function (r) { var c = r.currency || "EGP"; by[c] = (by[c] || 0) + value(r); });
    return Object.keys(by).map(function (c) { return c + " " + by[c].toLocaleString("en-US"); }).join(" + ") || "EGP 0";
  }
  function nextKind(rec) { var n = nextOf(rec); return n ? kindOf(n) : null; }
  function filterValues(rec, key) {
    if (key === "next") return [NEXT_LABEL[nextKind(rec)] || "None"];
    if (key === "priority") return [String(rec.priority || 0)];
    return [].concat(rec[key] || []);
  }
  /* PIPE-02: "mine", "team:<team>" or "all" */
  function inScope(rec, any) {
    var scope = any || boardScope.value, me = window.CRMROLE ? CRMROLE.me : { name: "Ahmed Hassan", team: "Corporate Sales" };
    if (scope === "all") return true;
    if (scope === "mine") return rec.owner === me.name;
    return rec.team === (scope.indexOf("team:") === 0 ? scope.slice(5) : me.team);
  }
  /* Customer and Industry comboboxes: type to search, pick one.
     An opportunity takes the industry of its customer account. */
  var combos = {}, industryOf = {};
  function comboValue(key) { return combos[key].box.getAttribute("data-value"); }
  function setCombo(key, value) {
    var c = combos[key];
    c.box.setAttribute("data-value", value);
    c.input.value = value;
    c.clear.hidden = !value;
    c.options.forEach(function (o) { o.setAttribute("aria-selected", String(o.getAttribute("data-value") === value)); });
  }
  /* Offer only what exists in the current scope; accounts also follow the chosen industry, and
     both follow the salesperson. "My pipeline" is one person already: there everybody is offered. */
  function offered(key) {
    var all = Array.prototype.map.call(board.querySelectorAll(".kanban-card"), recordOf), owner = comboValue("owner");
    if (key === "owner") return all.filter(function (r) { return inScope(r, boardScope.value === "mine" ? "all" : ""); }).map(function (r) { return r.owner; })
      .filter(function (o) { return !window.CRMROLE || CRMROLE.visiblePeople().indexOf(o) !== -1; }); /* PIPE-03: a team leader picks from the team only */
    var used = all.filter(function (r) { return inScope(r) && (!owner || r.owner === owner); }).map(function (r) { return r.customer; });
    if (key === "industry") return used.map(function (c) { return industryOf[c]; });
    var industry = comboValue("industry");
    return used.filter(function (c) { return !industry || industryOf[c] === industry; });
  }
  /* offers(key) lists the values to choose from now; changed(value, key) runs after a choice */
  function initCombo(box, offers, changed) {
    var key = box.getAttribute("data-combobox"), input = box.querySelector("input"), list = box.querySelector("[role=listbox]");
    var c = combos[key] = { box: box, input: input, clear: box.querySelector(".combobox__clear"), options: Array.prototype.slice.call(list.querySelectorAll("[role=option]")) };
    var active = null;
    function mark(o) {
      if (active) active.classList.remove("is-active");
      active = o || null;
      if (active) { active.classList.add("is-active"); active.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", active.id); }
      else input.removeAttribute("aria-activedescendant");
    }
    function shown() { return c.options.filter(function (o) { return !o.hidden; }); }
    function open(words) {
      var values = offers(key);
      c.options.forEach(function (o) {
        var v = o.getAttribute("data-value");
        o.hidden = values.indexOf(v) === -1 || v.toLowerCase().indexOf(words.trim().toLowerCase()) === -1;
      });
      list.querySelector("[data-none]").hidden = shown().length > 0;
      list.hidden = false; input.setAttribute("aria-expanded", "true");
      mark(words ? shown()[0] : null);
    }
    function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); mark(null); input.value = comboValue(key); }
    function choose(value) {
      setCombo(key, value);
      changed(value, key); close();
    }
    input.addEventListener("focus", function () { input.select(); open(""); });
    input.addEventListener("click", function () { if (list.hidden) open(""); });
    input.addEventListener("input", function () { open(input.value); });
    input.addEventListener("blur", close);
    input.addEventListener("keydown", function (e) {
      var all = shown(), at = all.indexOf(active);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) { open(""); return; }
        if (all.length) mark(all[(at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + all.length) % all.length]);
      } else if (e.key === "Enter" && active) { e.preventDefault(); choose(active.getAttribute("data-value")); }
      else if (e.key === "Escape" && !list.hidden) { e.stopPropagation(); close(); }
    });
    list.addEventListener("mousedown", function (e) { e.preventDefault(); }); /* keep the focus in the field */
    list.addEventListener("click", function (e) { var o = e.target.closest("[role=option]"); if (o) choose(o.getAttribute("data-value")); });
    c.clear.addEventListener("click", function () { choose(""); });
  }
  function ownerHint() { combos.owner.input.placeholder = boardScope.value === "mine" ? (window.CRMROLE ? CRMROLE.me.name : "Ahmed Hassan") : "All salespersons"; }
  /* Choices inside a group widen the result; different groups narrow it */
  function passes(rec) {
    if (!inScope(rec)) return false;
    if (comboValue("owner") && rec.owner !== comboValue("owner")) return false;
    if (comboValue("customer") && rec.customer !== comboValue("customer")) return false;
    if (comboValue("industry") && industryOf[rec.customer] !== comboValue("industry")) return false;
    var words = boardSearch.value.trim().toLowerCase();
    if (words && [rec.name, rec.customer, rec.contact].concat(rec.tags || []).join(" ").toLowerCase().indexOf(words) === -1) return false;
    var groups = {};
    filterInputs.forEach(function (i) { if (i.checked) (groups[i.getAttribute("data-filter-key")] = groups[i.getAttribute("data-filter-key")] || []).push(i.value); });
    for (var key in groups) {
      if (!filterValues(rec, key).some(function (v) { return groups[key].indexOf(v) !== -1; })) return false;
    }
    return Array.prototype.every.call(filterDates, function (d) {
      return !d.value || (rec.close && (d.getAttribute("data-filter-date") === "from" ? rec.close >= d.value : rec.close <= d.value));
    });
  }
  function refreshBoard() {
    if (!board) return;
    var open = [], won = [], overdue = 0;
    board.querySelectorAll(".kanban-card").forEach(function (card) {
      var rec = recordOf(card);
      var zone = board.querySelector('[data-stage="' + rec.stage + '"] .kanban__cards');
      if (card.parentElement !== zone) zone.appendChild(card);
      card.hidden = !passes(rec);
      if (card.hidden) return;
      if (rec.stage === "Won") won.push(rec);
      else if (rec.stage !== "Lost") { open.push(rec); if (nextKind(rec) === "overdue") overdue++; }
    });
    board.querySelectorAll(".kanban__col").forEach(function (col) {
      var recs = Array.prototype.map.call(col.querySelectorAll(".kanban-card:not([hidden])"), recordOf);
      col.querySelector("[data-col-count]").textContent = recs.length;
      col.querySelector("[data-col-sum]").textContent = sumText(recs, col.getAttribute("data-stage") === "Won" ? wonOf : amountOf); /* PIPE-04: the Won column adds up won values */
    });
    var sums = {
      open: open.length, overdue: overdue, pipeline: sumText(open, amountOf),
      weighted: sumText(open, function (r) { return Math.floor(amountOf(r) * Number(r.probability || 0) / 100); }),
      won: won.length + " · " + sumText(won, wonOf)
    };
    Object.keys(sums).forEach(function (k) { document.querySelector('[data-board-sum="' + k + '"]').textContent = sums[k]; });
    renderFilterChips();
  }

  /* Filters button: panel, number of active filters, removable chips */
  var filterToggle = document.querySelector("[data-filter-toggle]");
  function setPanel(open) {
    document.getElementById(filterToggle.getAttribute("aria-controls")).hidden = !open;
    filterToggle.setAttribute("aria-expanded", String(open));
  }
  function activeFilters() {
    var picked = Object.keys(combos).filter(comboValue).map(function (key) {
      return { text: combos[key].box.getAttribute("data-label") + ": " + comboValue(key), clear: function () { setCombo(key, ""); } };
    });
    var on = Array.prototype.filter.call(filterInputs, function (i) { return i.checked; }).map(function (i) {
      return { text: i.closest("fieldset").querySelector("legend").textContent + ": " + i.getAttribute("data-label"), clear: function () { i.checked = false; } };
    });
    filterDates.forEach(function (d) {
      if (d.value) on.push({ text: "Closing " + d.getAttribute("data-filter-date") + " " + RENDER.date(d.value), clear: function () { d.value = ""; } });
    });
    return picked.concat(on);
  }
  function clearFilters() { activeFilters().forEach(function (f) { f.clear(); }); refreshBoard(); }
  function renderFilterChips() {
    var on = activeFilters(), box = document.querySelector("[data-filter-chips]"), pill = filterToggle.querySelector("[data-filter-count]");
    pill.hidden = !on.length; pill.textContent = on.length;
    box.hidden = !on.length; box.innerHTML = "";
    if (!on.length) return;
    on.forEach(function (f) {
      var chip = document.createElement("span");
      chip.className = "filter-chip";
      chip.innerHTML = escHtml(f.text) + '<button type="button" aria-label="Remove filter">' + iconSvg("x", "icon--xs") + "</button>";
      chip.querySelector("button").addEventListener("click", function () { f.clear(); refreshBoard(); });
      box.appendChild(chip);
    });
    var all = document.createElement("button");
    all.type = "button"; all.className = "btn btn--link btn--sm"; all.textContent = "Clear all";
    all.addEventListener("click", clearFilters);
    box.appendChild(all);
    var shown = board.querySelectorAll(".kanban-card:not([hidden])").length;
    if (!shown) { var none = document.createElement("span"); none.className = "cell-muted"; none.textContent = "No opportunities match these filters."; box.appendChild(none); }
  }
  if (board) {
    filterToggle.addEventListener("click", function () { setPanel(filterToggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".filter-wrap")) setPanel(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setPanel(false); });
    filterInputs.forEach(function (i) { i.addEventListener("change", refreshBoard); });
    filterDates.forEach(function (d) { d.addEventListener("change", refreshBoard); });
    boardSearch.addEventListener("input", refreshBoard);
    document.querySelectorAll("[data-industry]").forEach(function (o) { industryOf[o.getAttribute("data-value")] = o.getAttribute("data-industry"); });
    document.querySelectorAll("[data-combobox]").forEach(function (box) {
      initCombo(box, offered, function (value, key) {
        if (key === "industry" && value && comboValue("customer") && industryOf[comboValue("customer")] !== value) setCombo("customer", "");
        if (key === "owner" && value && boardScope.value === "mine") { boardScope.value = boardScope.querySelector('option[value="all"]') ? "all" : boardScope.options[boardScope.options.length - 1].value; ownerHint(); }
        /* an industry or account this salesperson does not have would empty the board */
        if (key === "owner" && value) ["industry", "customer"].forEach(function (k) { if (comboValue(k) && offered(k).indexOf(comboValue(k)) === -1) setCombo(k, ""); });
        refreshBoard();
      });
    });
    ownerHint();
    boardScope.addEventListener("change", function () {
      if (boardScope.value === "mine" || offered("owner").indexOf(comboValue("owner")) === -1) setCombo("owner", "");
      ownerHint();
      refreshBoard();
    });
    document.querySelector("[data-filter-clear]").addEventListener("click", clearFilters);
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
      var rec = recordOf(card), from = rec.stage;
      if (hook("beforeDrop", card, stage, from) === false) return;
      /* Lost needs a reason first: the card moves when the reason is saved */
      if (stage === "Lost" && from !== "Lost") { openModal("lost-modal", card); return; }
      zone.insertBefore(card, after || null);
      if (stage === from) return;
      if (stage === "Won") { closeRecord(card, "won", "Won", { probability: 100 }); showToast("“" + rec.name + "” marked as won."); return; }
      rec.stage = stage;
      rec.updated = nowStamp();
      logStage(rec, from);
      card.setAttribute("data-record", JSON.stringify(rec));
      refreshBoard();
      showToast("Moved to " + stage + ".");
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
  function shortDate(iso) { return dmy(iso); }
  function dmyNow() { return dmy(TODAY_ISO); }
  /* 2026-12-19 -> 19/12/2026 */
  function dmy(iso) { var p = String(iso).slice(0, 10).split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : String(iso); }
  /* GEN-03: 24-hour times. "2:00 PM" -> "14:00" */
  function hm(t) {
    var m = String(t || "").match(/^(\d{1,2}):(\d{2})\s*([AP]M)?$/i);
    if (!m) return t || "";
    var h = Number(m[1]) % 12 + (m[3] && m[3].toUpperCase() === "PM" ? 12 : 0);
    if (!m[3]) h = Number(m[1]);
    return (h < 10 ? "0" : "") + h + ":" + m[2];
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
    var clickable = el.tagName === "BUTTON";
    var n = nextOf(rec);
    if (!n) {
      el.className = "next-act next-act--none";
      el.innerHTML = clickable ? iconSvg("calendar-plus") + "Schedule" : "None";
      el.title = clickable ? "Schedule an activity" : "";
      return;
    }
    var k = kindOf(n);
    el.className = "next-act next-act--" + k;
    el.innerHTML = iconSvg(ACT_ICONS[n.type] || "calendar") + escHtml(k === "today" ? "Today" + (n.time ? " " + hm(n.time) : "") : shortDate(n.due));
    el.title = n.type + ": " + n.summary + (clickable ? " (click to edit)" : "");
  }

  var STATUS_BADGE = { overdue: ["badge--danger", "Overdue"], today: ["badge--warning", "Today"], planned: ["badge--primary", "Upcoming"], done: ["badge--success", "Done"] };

  function renderActivities(root, rec) {
    var list = root.querySelector("[data-activity-list]");
    if (!list) return;
    var readOnly = list.hasAttribute("data-read-only");
    var acts = sortActs((rec && rec.activities) || []);
    var open = acts.filter(function (a) { return !a.done; }).length;
    root.querySelectorAll("[data-activity-count]").forEach(function (c) { c.textContent = open; });
    list.innerHTML = "";
    if (!acts.length) {
      list.innerHTML = '<li class="act-empty">' + (readOnly ? "No activities." : "No activities yet. Schedule the first follow-up.") + "</li>";
      return;
    }
    var withStage = list.hasAttribute("data-show-stage");
    if (withStage) list.innerHTML = '<li class="act-item act-item--head"><span>Activity</span><span>Stage when created</span><span>Status</span></li>';
    acts.forEach(function (a) {
      var k = kindOf(a), badge = STATUS_BADGE[k];
      var li = document.createElement("li");
      li.className = "act-item" + (a.done ? " is-done" : "");
      li.setAttribute("data-act-id", a.id);
      li.innerHTML =
        '<span class="activity__icon activity__icon--' + (ACT_TILE[a.type] || "todo") + '" title="' + escHtml(a.type) + '">' + iconSvg(ACT_ICONS[a.type] || "calendar", "") + "</span>" +
        '<div class="act-item__main"><p class="act-item__summary">' + escHtml(a.summary || a.type) + "</p>" +
        '<p class="act-item__meta">' + escHtml(a.type) + " · " + escHtml(shortDate(a.due) + (a.time ? ", " + hm(a.time) : "")) + " · " + escHtml(a.assignee || "") +
        (a.done && a.completed ? " · Completed " + escHtml(a.completed) : "") + "</p>" +
        (a.note ? '<p class="act-item__note">' + escHtml(a.note) + "</p>" : "") +
        (a.done && a.outcome ? '<p class="act-item__note act-item__outcome"><strong>Outcome:</strong> ' + escHtml(a.outcome) + "</p>" : "") +
        (a.file ? '<p class="act-item__note">' + iconSvg("paperclip", "icon--xs") + " " + escHtml(a.file) + "</p>" : "") + "</div>" +
        (withStage ? '<span class="act-item__stage" title="Created ' + escHtml(a.created) + '">' + RENDER.stage(a.stage) + "</span>" : "") +
        '<span class="badge ' + badge[0] + '">' + badge[1] + "</span>" +
        (readOnly ? "" : '<div class="row-actions">' +
        '<button class="icon-btn icon-btn--row" type="button" data-act-toggle title="' + (a.done ? "Move back to To do" : "Mark as done") + '">' + iconSvg(a.done ? "rotate-ccw" : "check", "") + "</button>" +
        '<button class="icon-btn icon-btn--row" type="button" data-act-edit title="Edit">' + iconSvg("pencil", "") + "</button>" +
        '<button class="icon-btn icon-btn--row" type="button" data-act-remove title="Remove">' + iconSvg("trash-2", "") + "</button></div>");
      list.appendChild(li);
    });
  }

  /* Save the record back to its row / card and refresh what shows it */
  function commit(ctx) {
    /* LEAD-13: the first done activity puts a new lead In progress (no button; it stays In progress) */
    if (ctx.rec && ctx.rec.status === "New" && (ctx.rec.activities || []).some(function (a) { return a.done; })) {
      ctx.rec.status = "In progress";
      if (ctx.host) { ctx.host.setAttribute("data-status", "progress"); renderFields(ctx.host, ctx.rec); }
      if (ctx.fromDrawer) hook("drawerOpened", drawerMode, ctx.rec, drawer);
      refreshFilters();
    }
    if (ctx.host) {
      ctx.host.setAttribute("data-record", JSON.stringify(ctx.rec));
      renderIndicator(ctx.host, ctx.rec);
      refreshBoard();
    }
    if (ctx.fromDrawer) renderActivities(drawer, ctx.rec);
    if (viewRow && ctx.host === viewRow) renderActivities(recordView, ctx.rec);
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
    if (f.act_time) { f.act_time.value = act ? hm(act.time || "") : ""; f.act_outcome.value = act ? (act.outcome || "") : ""; f.act_file.value = act ? (act.file || "") : ""; }
    f.querySelector('[name=act_state][value="' + (act && act.done ? "done" : "todo") + '"]').checked = true;
    hook("activityForm", f);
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
      if (hook("activityCheck", actForm) === false) return; /* ACTV-04: Upload document needs its file to be Done */
      var rec = actCtx.rec;
      rec.activities = rec.activities || [];
      var a = actCtx.act || { id: "n" + (actSeq++), created: nowStamp(), stage: rec.stage };
      a.type = actForm.act_type.value;
      a.due = actForm.act_due.value;
      a.summary = actForm.act_summary.value || a.type;
      a.assignee = actForm.act_assignee.value;
      a.note = actForm.act_note.value;
      a.done = actForm.querySelector("[name=act_state]:checked").value === "done";
      if (actForm.act_time) {
        a.time = actForm.act_time.value; a.outcome = a.done ? actForm.act_outcome.value : (a.outcome || "");
        if (a.done && !a.completed) a.completed = dmyNow();
        if (!a.done) delete a.completed;
        if (actForm.act_file.value && actForm.act_file.value !== a.file) {
          a.file = actForm.act_file.value; rec.attachments = rec.attachments || [];
          rec.attachments.push({ name: a.file, size: "1.1 MB", by: window.CRMROLE ? CRMROLE.me.name : "Ahmed Hassan", on: nowStamp(), activity: a.summary });
        }
      }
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

  /* Activity list of the record open in the drawer (the full-screen view is read-only) */
  function bindActivities(root, getCtx) {
    var addBtn = root.querySelector("[data-activity-add]");
    if (addBtn) addBtn.addEventListener("click", function () { var c = getCtx(); if (c.rec) openActivity(c, null); });
    var list = root.querySelector("[data-activity-list]");
    if (list) list.addEventListener("click", function (e) {
      var btn = e.target.closest("button"); var ctx = getCtx(); if (!btn || !ctx.rec) return;
      var li = btn.closest("[data-act-id]"); if (!li) return;
      var id = li.getAttribute("data-act-id");
      var a = (ctx.rec.activities || []).filter(function (x) { return x.id === id; })[0];
      if (!a) return;
      if (btn.hasAttribute("data-act-edit")) openActivity(ctx, a);
      else if (btn.hasAttribute("data-act-toggle")) {
        if (!a.done && hook("completeActivity", a, ctx.rec, function () { commit(ctx); showToast("Activity marked as done."); }) === false) return;
        a.done = !a.done; if (!a.done) delete a.completed; commit(ctx);
        showToast(a.done ? "Activity marked as done." : "Activity moved back to To do.");
      } else if (btn.hasAttribute("data-act-remove")) {
        ctx.rec.activities = ctx.rec.activities.filter(function (x) { return x.id !== id; });
        commit(ctx); showToast("Activity removed.");
      }
    });
  }
  if (drawer) bindActivities(drawer, function () { return { host: hostOf(drawerSource), rec: currentRecord, fromDrawer: true }; });

  /* 11. Mark activity done (list rows) */
  document.querySelectorAll("[data-done]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var row = btn.closest("tr");
      if (row) row.remove();
      showToast("Activity marked as done.");
    });
  });

  /* Shared with js/dashboard.js */
  window.CRMUI = {
    initCombo: initCombo, setCombo: setCombo, icon: iconSvg, initials: initials, render: RENDER, dmy: dmy, hm: hm,
    recordOf: recordOf, renderFields: renderFields, renderIndicator: renderIndicator, renderActivities: renderActivities, renderView: function (rec) { renderView(rec); },
    showToast: showToast, refreshFilters: refreshFilters, refreshBoard: refreshBoard, openDrawer: openDrawer, closeDrawer: closeDrawer, openModal: openModal,
    closeRecord: closeRecord, logStage: logStage, nowStamp: nowStamp, rowById: rowById, showOpenOnly: showOpenOnly, kindOf: kindOf, nextOf: nextOf, sortActs: sortActs,
    viewRow: function () { return viewRow; }, current: function () { return currentRecord; }, drawerMode: function () { return drawerMode; },
    drawerHost: function () { return drawerSource && drawerSource.closest("tr, .kanban-card"); }, setDrawerSource: function (el) { drawerSource = el; },
    opener: function () { return lastOpener; }, addHistory: addHistory,
    confirmDelete: confirmDelete, today: TODAY_ISO, actIcons: ACT_ICONS, actTile: ACT_TILE, statusBadge: STATUS_BADGE,
    esc: function (t) { return escHtml(t).replace(/"/g, "&quot;"); },
    slug: function (t) { return t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, ""); }
  };

  /* Every row and card is drawn from its record (dates, times, badges follow the current rules) */
  document.querySelectorAll("tr[data-record], .kanban-card[data-record]").forEach(function (h) {
    var r = recordOf(h);
    if (!r) return;
    renderFields(h, r); renderIndicator(h, r);
    if (h.querySelector("[data-open-only], [data-closed-only]")) showOpenOnly(h, r);
  });
  hook("ready");
  refreshFilters();
  /* Open the record named in the address, once everything above is ready */
  if (recordView && recordView.querySelector("[data-history-list]")) document.querySelectorAll("tr[data-record], .kanban-card[data-record]").forEach(addHistory);
  if (recordView) showRoute();
})();
