/* Valleysoft CRM mockups - who is using the mockup, and what that user may see and do.
   Loaded first on every page. Open a page as another user with ?as=mona, ?as=sherif or ?as=dina
   (default: Ahmed Hassan). The choice is kept on links between pages and never shows on screen. */
window.CRMROLE = (function () {
  "use strict";

  var USERS = {
    ahmed: { name: "Ahmed Hassan", role: "salesperson", team: "Corporate Sales" },
    mona: { name: "Mona Adel", role: "leader", team: "Corporate Sales" },
    sherif: { name: "Sherif Mansour", role: "manager", team: "" },
    dina: { name: "Dina Farouk", role: "admin", team: "" }
  };
  var ROLE_LABEL = { salesperson: "Salesperson", leader: "Team leader", manager: "Sales Manager", admin: "CRM Administrator" };
  var key = (location.search.match(/[?&]as=(\w+)/) || [])[1];
  if (!USERS[key]) key = "ahmed";
  var me = USERS[key];
  var role = me.role;
  var CLOSED = ["Won", "Lost", "Converted", "Disqualified"];

  function isClosed(rec) { return CLOSED.indexOf(rec.status || rec.stage) !== -1; }
  /* Records that belong to a person: leads, opportunities, activities, accounts */
  function ownerOf(rec) { return "due" in rec ? rec.assignee : ("manager" in rec && !("stage" in rec) ? rec.manager : rec.owner); }
  function teamOf(rec) { return rec.team || (window.CRM && CRM.people.filter(function (p) { return p.name === ownerOf(rec); }).map(function (p) { return p.team; })[0]) || ""; }
  function mine(rec) { return ownerOf(rec) === me.name; }
  function inTeam(rec) { return teamOf(rec) === me.team; }
  function hasMyActivity(rec) {
    if (rec.activities) return rec.activities.some(function (a) { return a.assignee === me.name; });
    return !!window.CRM && CRM.activities.some(function (a) { return a.related === rec.name && a.owner === me.name; }); /* records of js/dashboard-data.js */
  }

  /* May the user see this record at all? */
  function canSee(rec, kind) {
    if (role === "manager" || role === "admin" || kind === "account") return true;
    if (role === "leader") return inTeam(rec) || mine(rec);
    return mine(rec) || hasMyActivity(rec);
  }
  /* May the user change it (Edit, Delete, drag, activities)? */
  function canEdit(rec, kind) {
    if (role === "manager" || role === "admin") return kind !== "config" || role === "admin";
    if (kind === "config") return false;
    if (kind === "account") return role === "leader" || rec.manager === me.name;
    if (role === "leader") return inTeam(rec) || mine(rec);
    if (!mine(rec)) return false;
    return !isClosed(rec) || rec.status === "Disqualified"; /* a salesperson reopens own disqualified leads */
  }
  function canDelete(rec, kind) {
    if (kind === "account") return role === "admin";
    if (rec.status === "Converted") return false;
    if (role === "salesperson") return mine(rec) && !isClosed(rec);
    return canEdit(rec, kind);
  }
  function canReopen() { return role !== "salesperson"; }

  /* Counts per salesperson that are not rows on any page: leads in their status (active, converted, disqualified) */
  var LEAD_SPLIT = { "Ahmed Hassan": [12, 12, 7], "Youssef Samir": [14, 9, 5], "Mona Adel": [13, 9, 4], "Salma Ibrahim": [12, 8, 4], "Hana Mostafa": [12, 6, 4],
    "Omar Khaled": [11, 6, 3], "Karim Fathy": [10, 6, 3], "Nour El-Din Hamdy": [8, 5, 3], "": [1, 0, 0] };
  function people() { return window.CRM ? CRM.people : []; }
  /* Salespersons whose records the user sees */
  function visiblePeople() {
    return people().filter(function (p) { return role === "manager" || role === "admin" || (role === "leader" ? p.team === me.team : p.name === me.name); }).map(function (p) { return p.name; });
  }

  /* ---- Apply to the page (scripts are at the end of <body>, so the page is already there) */
  function initials(n) { var p = n.split(/\s+/); return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* User menu (ROL-02) */
  $all(".user-btn .avatar").forEach(function (a) { a.textContent = initials(me.name); });
  $all(".user-btn__name, .dropdown__title").forEach(function (el) { el.textContent = me.name; });
  $all(".dropdown__meta").forEach(function (el) { el.textContent = (me.team ? me.team + " · " : "") + ROLE_LABEL[role]; });
  /* Menu groups for one role only (ROL-01) */
  $all("[data-admin-only]").forEach(function (el) { if (role !== "admin") el.remove(); });
  $all("[data-not-salesperson]").forEach(function (el) { if (role === "salesperson") el.remove(); });
  /* Keep the user on links to other pages */
  if (key !== "ahmed") $all("a[href]").forEach(function (a) {
    var h = a.getAttribute("href");
    if (/^[a-z-]+\.html/.test(h)) a.setAttribute("href", h.replace(/^([a-z-]+\.html)/, "$1?as=" + key));
  });
  /* Change Role: submenu of the user menu; each option reopens the same page as that role's user */
  $all("[data-role-switch]").forEach(function (sw) {
    var btn = sw.querySelector("[data-sub-toggle]");
    var page = location.pathname.split("/").pop() || "index.html";
    $all("[data-role-user]", sw).forEach(function (a) {
      var k = a.getAttribute("data-role-user"), on = k === key;
      a.setAttribute("href", page + (k === "ahmed" ? "" : "?as=" + k) + location.hash);
      a.setAttribute("aria-checked", String(on));
      a.classList.toggle("is-current", on);
      a.title = USERS[k].name;
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !sw.classList.contains("is-open");
      sw.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    /* Close the submenu with its menu */
    var dd = sw.closest("[data-dropdown]");
    if (dd) new MutationObserver(function () {
      if (!dd.classList.contains("is-open")) { sw.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); }
    }).observe(dd, { attributes: true, attributeFilter: ["class"] });
  });
  /* Bell: overdue and due-today activities of the user (GEN-04) */
  var bell = document.querySelector("[data-bell]");
  if (bell && window.CRM) {
    var due = CRM.activities.filter(function (a) { return a.owner === me.name && !a.done && a.due <= CRM.today; });
    var over = due.filter(function (a) { return a.due < CRM.today; }).length, today = due.length - over;
    bell.querySelector(".header-icon-btn__count").textContent = due.length;
    bell.querySelector(".header-icon-btn__count").hidden = !due.length;
    bell.title = "Activities: " + over + " overdue, " + today + " due today";
  }

  return {
    key: key, me: me, role: role, label: ROLE_LABEL[role], users: USERS, isClosed: isClosed, ownerOf: ownerOf, teamOf: teamOf,
    canSee: canSee, canEdit: canEdit, canDelete: canDelete, canReopen: canReopen, visiblePeople: visiblePeople, leadSplit: LEAD_SPLIT,
    isSalesperson: role === "salesperson", isLeader: role === "leader", isManager: role === "manager", isAdmin: role === "admin",
    seesAll: role === "manager" || role === "admin"
  };
})();
