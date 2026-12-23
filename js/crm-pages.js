/* Valleysoft CRM mockups - page rules of version 3 (CRM Mockup UI Changes v3, codes in brackets).
   Loaded before js/crm.js, which calls these rules. CRMV3 (dialogs) and CRMUI (layout.js) are used inside
   the functions only, because they are created later. */
(function () {
  "use strict";
  var R = window.CRMROLE, D = window.CRM;
  var YEAR = "2026";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { return Number(String(v || 0).replace(/,/g, "")) || 0; }
  function money(n) { return Number(n).toLocaleString("en-US"); }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : t; return d.innerHTML; }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : (many || one + "s")); }
  function active(r) { return r.active !== false; }
  function V() { return window.CRMV3; }
  function U() { return window.CRMUI; }

  /* ---- Shared sample data that is not a row of the page */
  /* Accounts managed per person (accounts.html) */
  var ACC_MANAGED = { "Ahmed Hassan": 10, "Mona Adel": 2, "Karim Fathy": 1, "Nour El-Din Hamdy": 1 };
  /* Members of the teams and their 2026 targets (salespersons.html) */
  var SALESPEOPLE = [["Mona Adel", "Corporate Sales", 12000000, true], ["Ahmed Hassan", "Corporate Sales", 10800000, true], ["Omar Khaled", "Corporate Sales", 7200000, true],
    ["Youssef Samir", "SME Sales", 7200000, true], ["Salma Ibrahim", "SME Sales", 7200000, true], ["Hana Mostafa", "SME Sales", 3600000, true],
    ["Karim Fathy", "Government Sales", 9600000, true], ["Nour El-Din Hamdy", "Government Sales", 9600000, true], ["Tarek Nabil", "Channel Partners", 0, false]];
  function openDeals(p) { return D.deals.filter(function (d) { return d.owner === p && D.stages.indexOf(d.stage) !== -1; }).length; }
  function anyDeals(p) { return D.deals.filter(function (d) { return d.owner === p; }).length; }
  function todo(p) { return D.activities.filter(function (a) { return a.owner === p; }).length; }
  function openLeads(p) { return (R.leadSplit[p] || [0])[0]; }
  function allLeads(p) { var s = R.leadSplit[p] || [0, 0, 0]; return s[0] + s[1] + s[2]; }

  /* ---- Display types used by the pages (layout.js falls back to these) */
  window.CRMRENDER = {
    difference: function (v, rec) {
      if (!num(rec.target)) return '<span class="cell-muted">—</span>';
      return '<span class="' + (num(v) ? "text-warning" : "") + '">' + (num(v) < 0 ? "−" : "") + (rec.currency || "EGP") + " " + money(Math.abs(num(v))) + "</span>";
    },
    targets: function (v) {
      if (!(v || []).length) return "—";
      return '<table class="targets-table targets-table--view"><thead><tr><th>Year</th><th>Currency</th><th class="num">Target</th></tr></thead><tbody>' + v.map(function (t) {
        return "<tr><td>" + esc(t.year) + "</td><td>" + esc(t.currency) + '</td><td class="num">' + esc(t.target || "—") + "</td></tr>";
      }).join("") + "</tbody></table>";
    }
  };

  /* Yearly targets table of a form (TEAM-01, SP-02): current and next year can be edited, past years are read-only */
  function targetsEditor(box, list) {
    var rows = (list || []).slice();
    if (!rows.length) rows = [{ year: YEAR, currency: "EGP", target: "" }];
    function draw() {
      box.innerHTML = '<table class="targets-table"><thead><tr><th>Year</th><th>Currency</th><th class="num">Target</th></tr></thead><tbody>' + rows.map(function (t, i) {
        var past = t.year < YEAR;
        return "<tr" + (past ? ' class="is-past"' : "") + "><td>" + esc(t.year) + (past ? ' <span class="cell-muted" title="Past years are read-only">' + V().icon("lock", "icon--xs") + "</span>" : "") + "</td>" +
          '<td><span class="select-wrap"><select class="select select--compact" aria-label="Currency ' + esc(t.year) + '"' + (past ? " disabled" : "") + ">" +
          ["EGP", "USD", "EUR", "SAR", "AED"].map(function (c) { return "<option" + (c === t.currency ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select>" + V().icon("chevron-down") + "</span></td>" +
          '<td class="num"><input class="input input--compact" type="text" inputmode="numeric" aria-label="Target ' + esc(t.year) + '" value="' + esc(t.target) + '" placeholder="0"' + (past ? " readonly" : "") + "></td></tr>";
      }).join("") + "</tbody></table>" +
        '<button class="btn btn--link btn--sm" type="button" data-add-year>' + V().icon("plus") + " Add year</button>";
      $("[data-add-year]", box).addEventListener("click", function () {
        var last = rows.length ? Number(rows[rows.length - 1].year) : Number(YEAR) - 1;
        rows.push({ year: String(last + 1), currency: "EGP", target: "" }); draw();
      });
    }
    draw();
  }

  var pages = {};

  /* ================= Sales Teams (TEAM-01 to TEAM-07) */
  function teamMembers(team) { return SALESPEOPLE.filter(function (p) { return p[1] === team; }); }
  pages["sales-teams"] = {
    prepare: function (r) {
      var act = teamMembers(r.name).filter(function (p) { return p[3]; });
      r.members_total = money(act.reduce(function (s, p) { return s + p[2]; }, 0));
      r.difference = String(num(r.target) - num(r.members_total));
      return r;
    },
    drawer: function (mode, r, drawer) {
      var members = teamMembers(r.name || "").filter(function (p) { return p[3]; }).map(function (p) { return p[0]; });
      var sel = $("[data-leader-select]", drawer);
      sel.innerHTML = members.length ? '<option value="">No leader</option>' + members.map(function (m) { return "<option>" + esc(m) + "</option>"; }).join("") : '<option value="">No members yet</option>';
      sel.value = r.leader || "";
      sel.disabled = !members.length || mode === "view";
      $("[data-leader-help]", drawer).textContent = members.length ? "Optional. Only active members of this team can be chosen." : "Choose the leader after adding members on the Salespersons screen.";
      var all = teamMembers(r.name || "").map(function (p) { return p[0]; });
      $("[data-members-box]", drawer).innerHTML = all.length ? '<span class="people">' + all.map(function (n) { return U().render.person(n); }).join("") + "</span>" : '<span class="cell-muted">No members yet.</span>';
      targetsEditor($("[data-targets]", drawer), r.targets);
    },
    beforeDelete: function (r) {
      var n = teamMembers(r.name).length;
      if (n) return ["Cannot delete sales team", [esc(r.name) + " has " + plural(n, "member") + ". Move them to another team first."]];
    },
    beforeSave: function (o) {
      var box = o.form.querySelector("[name=active]");
      var n = teamMembers(o.rec && o.rec.name || "").length;
      if (o.mode === "edit" && box && !box.checked && active(o.rec) && n) {
        V().blocked("Cannot archive sales team", [esc(o.rec.name) + " has " + plural(n, "member") + ". Move them to another team first."]);
        return false;
      }
    },
    filters: [{ key: "leader", label: "Team leader", type: "combo", field: "leader", placeholder: "All team leaders" },
      { key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }],
    trash: [{ name: "Key Accounts", by: "Dina Farouk", on: "02/12/2026, 11:20", owner: "Dina Farouk" }],
    trashNoun: "sales teams"
  };

  /* ================= Salespersons (SP-01 to SP-06) */
  pages.salespersons = {
    drawer: function (mode, r, drawer) {
      targetsEditor($("[data-targets]", drawer), r.targets);
      $("[name=team]", drawer).setAttribute("data-was", r.team || "");
    },
    beforeDelete: function (r) {
      var o = anyDeals(r.name), l = allLeads(r.name);
      if (o || l) return ["Cannot delete salesperson", [esc(r.name) + " has " + plural(o, "opportunity", "opportunities") + " and " + plural(l, "lead") + ", open or closed. Archive the salesperson instead."]];
    },
    beforeSave: function (o) {
      var r = o.rec || {}, f = o.form, box = f.querySelector("[name=active]");
      if (o.mode === "edit" && box && !box.checked && active(r)) {
        var parts = [plural(openDeals(r.name), "open opportunity", "open opportunities"), plural(openLeads(r.name), "open lead"), plural(todo(r.name), "to-do activity", "to-do activities")];
        var acc = ACC_MANAGED[r.name] || 0;
        if (openDeals(r.name) || openLeads(r.name) || todo(r.name) || acc) {
          V().blocked("Cannot archive salesperson", [esc(r.name) + " still has " + parts.join(", ") + " and " + plural(acc, "account") + ". Assign them to somebody else first."]);
          return false;
        }
      }
      var team = f.querySelector("[name=team]").value, was = f.querySelector("[name=team]").getAttribute("data-was");
      if (o.mode === "edit" && was && team && team !== was) {
        var text = ["Move " + esc(r.name) + " to " + esc(team) + "? Their " + plural(openDeals(r.name), "open opportunity", "open opportunities") + " and " + plural(openLeads(r.name), "open lead") +
          " move with them. Closed ones stay with " + esc(was) + "."];
        if (r.role === "Team leader") text.push(esc(was) + " will have no leader until you choose a new one.");
        V().ask({ title: "Move to another team?", text: text, ok: "Move", okClass: "btn--primary", icon: "arrow-right-left", tone: "primary", onOk: function () { o.done(r.name + " moved to " + team + "."); } });
        return false;
      }
    },
    filters: [{ key: "team", label: "Sales team", type: "combo", field: "team", placeholder: "All teams" },
      { key: "role", label: "Role", type: "check", field: "role", options: ["Salesperson", "Team leader"] },
      { key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }],
    trash: [{ name: "Rana Fawzy", sub: "rana.fawzy@valleysoft-eg.com", by: "Dina Farouk", on: "28/11/2026, 15:02", owner: "Dina Farouk" }],
    trashNoun: "salespersons"
  };

  /* ================= Pipeline Stages (STG-01 to STG-07) */
  function inStage(name) { return D.deals.filter(function (d) { return d.stage === name; }).length; }
  pages.stages = {
    noDelete: function (r) { return r.type !== "Open"; },
    drawer: function (mode, r, drawer) {
      var fixed = r.type === "Won" || r.type === "Lost";
      $$("[data-open-stage]", drawer).forEach(function (el) { el.hidden = fixed; });
      $$("[data-existing-stage]", drawer).forEach(function (el) { el.hidden = mode === "new"; });
      var prob = $("[name=probability]", drawer);
      prob.readOnly = fixed;
      if (fixed) prob.value = r.type === "Won" ? 100 : 0;
      $("[data-prob-help]", drawer).textContent = fixed ? "Always " + (r.type === "Won" ? "100" : "0") + "% for the " + r.type + " stage." : "Proposed when an opportunity enters this stage. The salesperson can change it.";
    },
    beforeDelete: function (r) {
      var n = inStage(r.name);
      if (n) return ["Cannot delete stage", [plural(n, "opportunity is", "opportunities are") + " in the " + esc(r.name) + " stage. Move them to another stage first."]];
    },
    beforeSave: function (o) {
      var box = o.form.querySelector("[name=active]"), n = o.rec && inStage(o.rec.name);
      if (o.mode === "edit" && box && !box.checked && active(o.rec) && n && !box.closest("[hidden]")) {
        V().blocked("Cannot archive stage", [plural(n, "opportunity is", "opportunities are") + " in the " + esc(o.rec.name) + " stage. Move them to another stage first."]);
        return false;
      }
    },
    filters: [{ key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }],
    trash: [{ name: "Demo", by: "Dina Farouk", on: "10/03/2026, 12:44", owner: "Dina Farouk" }],
    trashNoun: "stages"
  };

  /* ================= Activity Types (ACT-01, ACT-02) */
  pages["activity-types"] = {
    beforeDelete: function (r) {
      var n = D.activities.filter(function (a) { return a.type === r.name; }).length + ({ Call: 214, Meeting: 96, Email: 151, "To-Do": 88, "Product Demo": 23, "Upload Signed Contract": 41 }[r.name] || 0);
      if (n) return ["Cannot delete activity type", [esc(r.name) + " is used by " + plural(n, "activity", "activities") + ". Archive it instead: archived types cannot be chosen for new activities."]];
    },
    filters: [{ key: "category", label: "Category", type: "check", field: "category", options: ["Call", "Meeting", "Email", "To-Do", "Upload document"] },
      { key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }],
    trash: [{ name: "Lunch", by: "Dina Farouk", on: "14/05/2026, 10:12", owner: "Dina Farouk" }],
    trashNoun: "activity types"
  };

  /* ================= Tags (TAG-01) */
  pages.tags = {
    filters: [{ key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }],
    trash: [{ name: "Test", by: "Dina Farouk", on: "09/03/2026, 15:44", owner: "Dina Farouk" }],
    trashNoun: "tags"
  };

  /* ================= Loss Reasons (LR-01, LR-02) */
  pages["loss-reasons"] = {
    beforeDelete: function (r) {
      var n = D.deals.filter(function (d) { return d.reason === r.name; }).length;
      if (n) return ["Cannot delete loss reason", [esc(r.name) + " is used by " + plural(n, "lost opportunity", "lost opportunities") + " or disqualified leads. Archive it instead: archived reasons cannot be chosen any more, but stay on old records."]];
    },
    filters: [{ key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }],
    trash: [{ name: "Other", by: "Dina Farouk", on: "15/02/2026, 14:55", owner: "Dina Farouk" }],
    trashNoun: "loss reasons"
  };

  /* ================= Shared by Leads, Opportunities and Accounts */
  var ACCOUNT_MANAGER = { "Aramex Egypt": "Ahmed Hassan", "Banque Misr": "Nour El-Din Hamdy", "Commercial International Bank": "Ahmed Hassan", "Edita Food Industries": "Ahmed Hassan",
    "Elsewedy Electric": "Ahmed Hassan", "Fawry": "Ahmed Hassan", "Housing and Development Bank": "Mona Adel", "Juhayna Food Industries": "Ahmed Hassan", "Ministry of Transport": "Karim Fathy",
    "National Bank of Egypt": "Mona Adel", "Orascom Construction": "Ahmed Hassan", "Palm Hills Developments": "Ahmed Hassan", "Suez Canal Bank": "Ahmed Hassan", "Talaat Moustafa Group": "Ahmed Hassan" };
  /* Companies that are only leads so far (prospects), not accounts */
  var PROSPECTS = ["Nile Pharma", "Misr Insurance", "Al Borg Laboratories", "Breadfast", "Bosta", "Seoudi Supermarkets", "Ministry of Health", "Kandil Steel", "Ezz Steel", "Future University in Egypt"];
  function accountNames() {
    var all = {};
    D.deals.forEach(function (d) { if (PROSPECTS.indexOf(d.account) === -1) all[d.account] = 1; });
    Object.keys(ACCOUNT_MANAGER).forEach(function (a) { all[a] = 1; });
    return Object.keys(all).sort();
  }
  function slug(t) { return String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, ""); }
  function fillList(dl, values) { if (dl) dl.innerHTML = values.map(function (v) { return '<option value="' + esc(v) + '">'; }).join(""); }
  var ALL_LEADS = []; /* every lead of the page, also those the user may not see (duplicate check) */

  /* LEAD-06, CONV-06, ACC-03: a yellow notice when the company, email or phone is already known. Name and salesperson only;
     a link only when the user may open the record. */
  function duplicates(company, email, phone, skipId) {
    var c = company.trim().toLowerCase(), out = [];
    if (!c && !email && !phone) return out;
    ALL_LEADS.forEach(function (l) {
      if (l.id === skipId) return;
      if ((c && l.company.toLowerCase() === c) || (email && l.email === email) || (phone && l.phone === phone))
        out.push({ text: esc(l.company) + " – lead of " + esc(l.owner || "nobody yet (unassigned)"), href: R.canSee(l, "sales") ? "leads.html#view/" + l.id : "" });
    });
    accountNames().forEach(function (a) {
      if (c && a.toLowerCase() === c) out.push({ text: esc(a) + " – account" + (ACCOUNT_MANAGER[a] ? " of " + esc(ACCOUNT_MANAGER[a]) : ""), href: "accounts.html#view/" + slug(a) });
    });
    return out;
  }
  function showDuplicates(box, list) {
    if (!box) return;
    box.hidden = !list.length;
    box.innerHTML = list.length ? V().icon("triangle-alert", "icon--sm") + "<div><strong>Possible duplicate:</strong> " + list.map(function (d) {
      return d.href ? '<a class="link" href="' + d.href + (R.key !== "ahmed" ? "" : "") + '" target="_blank">' + d.text + "</a>" : d.text;
    }).join("; ") + ". Saving is still allowed.</div>" : "";
  }

  /* LEAD-07, OPP-10: attachments of a record */
  function renderAttachments(box, rec, editable, host) {
    if (!box) return;
    var list = rec.attachments || [];
    $$("[data-attachment-count]").forEach(function (c) { if (box.closest("[data-record-drawer]") ? c.closest("[data-record-drawer]") : !c.closest("[data-record-drawer]")) c.textContent = list.length; });
    if (!list.length) { box.innerHTML = '<p class="act-empty">No attachments yet.' + (editable ? " Add the first file." : "") + "</p>"; return; }
    var narrow = editable; /* the form is narrow: Added by and Added on in one column */
    box.innerHTML = '<table class="table table--wrap attach-table"><thead><tr><th class="first">File</th><th class="num">Size</th>' + (narrow ? "<th>Added</th>" : "<th>Added by</th><th>Added on</th>") + '<th class="last right">' + (editable ? "Actions" : "") + "</th></tr></thead><tbody>" +
      list.map(function (a, i) {
        return '<tr><td class="first"><span class="name-cell"><span class="file-tile">' + V().icon("file-text") + '</span><span><span class="cell-title cell-title--plain">' + esc(a.name) + "</span>" +
          (a.activity ? '<span class="cell-sub">Added through the activity “' + esc(a.activity) + "”</span>" : "") + '</span></span></td><td class="num nowrap">' + esc(a.size) + "</td>" +
          (narrow ? "<td>" + esc(a.by) + '<span class="cell-sub">' + esc(a.on) + "</span></td>" : "<td>" + U().render.person(a.by) + '</td><td class="nowrap">' + esc(a.on) + "</td>") + '<td class="last"><div class="row-actions"><button class="icon-btn icon-btn--row" type="button" title="Download">' + V().icon("download") + "</button>" +
          (editable ? '<button class="icon-btn icon-btn--row" type="button" title="Delete" data-attachment-remove="' + i + '">' + V().icon("trash-2") + "</button>" : "") + "</div></td></tr>";
      }).join("") + "</tbody></table>";
    $$("[data-attachment-remove]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        list.splice(+b.getAttribute("data-attachment-remove"), 1);
        if (host) host.setAttribute("data-record", JSON.stringify(rec));
        renderAttachments(box, rec, editable, host); U().showToast("Attachment deleted.");
      });
    });
  }
  function bindAttachmentAdd(drawer) {
    var add = $("[data-attachment-add]", drawer);
    if (!add || add.hasAttribute("data-bound")) return;
    add.setAttribute("data-bound", "");
    add.addEventListener("click", function () {
      var rec = U().current(), host = U().drawerHost();
      if (!rec) return;
      rec.attachments = rec.attachments || [];
      rec.attachments.push({ name: "Meeting notes " + U().dmy(D.today).replace(/\//g, "-") + ".docx", size: "48 KB", by: R.me.name, on: U().nowStamp() });
      if (host) host.setAttribute("data-record", JSON.stringify(rec));
      renderAttachments($("[data-attachments]", drawer), rec, true, host);
      U().showToast("File added.");
    });
  }

  window.CRMRENDER.owner = function (v) { return v ? U().render.avatar(v) : '<span class="badge badge--warning">Unassigned</span>'; };
  window.CRMRENDER.leadstatusdate = function (v, rec) { return U().render.leadstatus(v) + '<span class="cell-sub">' + esc((rec.created || "").slice(0, 10)) + "</span>"; };
  window.CRMRENDER.accountlink = function (v) { return v ? '<a class="link" href="accounts.html#view/' + slug(v) + '">' + esc(v) + "</a>" : "—"; };
  window.CRMRENDER.opplink = function (v) { return v ? '<a class="link" href="opportunities.html#view/' + slug(v) + '">' + esc(v) + "</a>" : "—"; };
  window.CRMRENDER.leadlink = function (v) { return v ? '<a class="link" href="leads.html#view/' + slug(v) + '">' + esc(v) + "</a>" : "—"; };

  /* ================= Leads (LEAD-01 to LEAD-13, CONV-, DISQ-) */
  function teamOfPerson(n) { return (SALESPEOPLE.filter(function (p) { return p[0] === n; })[0] || [])[1] || ""; }
  pages.leads = {
    prepare: function (r) { ALL_LEADS.push({ id: r.id, company: r.company || "", email: r.email || "", phone: r.phone || "", owner: r.owner, team: r.team, activities: r.activities }); return r; },
    noEdit: function (r) { return r.status === "Converted"; },
    totals: function () {
      var people = R.visiblePeople(), split = [0, 0, 0];
      people.forEach(function (p) { var s = R.leadSplit[p] || [0, 0, 0]; split[0] += s[0]; split[1] += s[1]; split[2] += s[2]; });
      if (!R.isSalesperson) split[0] += 1; /* the unassigned lead of Corporate Sales */
      var n = { "new progress": split[0], converted: split[1], disqualified: split[2], all: split[0] + split[1] + split[2] };
      $$("[data-filter-tabs] .tab").forEach(function (t) { t.setAttribute("data-total", n[t.getAttribute("data-filter")]); var pill = $(".count-pill", t); if (pill) pill.textContent = n[t.getAttribute("data-filter")]; });
    },
    filters: [
      { key: "owner", label: "Salesperson", type: "combo", field: "owner", empty: "Unassigned", placeholder: "All salespersons", hideFor: ["salesperson"] },
      { key: "team", label: "Sales team", type: "combo", field: "team", placeholder: "All teams", hideFor: ["salesperson"] },
      { key: "account", label: "Account", type: "combo", get: function (r) { return r.account || r.company; }, placeholder: "All accounts" },
      { key: "source", label: "Source", type: "check", field: "source", options: ["Website", "Referral", "Email Campaign", "Social Media", "Phone Call", "Exhibition"] },
      { key: "priority", label: "Priority", type: "check", get: function (r) { return String(r.priority || 0); }, options: ["3", "2", "1", "0"], labels: { 3: "Very high", 2: "High", 1: "Medium", 0: "Normal" } },
      { key: "tags", label: "Tags", type: "check", field: "tags" },
      { key: "next", label: "Next activity", type: "check", get: function (r) { var n = U().nextOf(r); return n ? { overdue: "Overdue", today: "Today", planned: "Upcoming" }[U().kindOf(n)] : "None"; }, options: ["Overdue", "Today", "Upcoming", "None"] },
      { key: "created", label: "Created", type: "dates", get: function (r) { return (r.created || "").slice(0, 10).split("/").reverse().join("-"); } }
    ],
    trash: [
      { name: "Inbound call: payroll outsourcing", sub: "Misr Hotels", by: "Ahmed Hassan", owner: "Ahmed Hassan", team: "Corporate Sales", on: "12/12/2026, 10:41" },
      { name: "Duplicate: website inquiry Kandil Steel", sub: "Kandil Steel", by: "Ahmed Hassan", owner: "Ahmed Hassan", team: "Corporate Sales", on: "10/12/2026, 16:20" },
      { name: "Test lead – please ignore", sub: "Valleysoft", by: "Omar Khaled", owner: "Omar Khaled", team: "Corporate Sales", on: "08/12/2026, 09:03" },
      { name: "Website: HR software for clinics", sub: "Andalusia Hospitals", by: "Salma Ibrahim", owner: "Salma Ibrahim", team: "SME Sales", on: "05/12/2026, 13:37" },
      { name: "Expo visitor: tablets for schools", sub: "Ministry of Education", by: "Karim Fathy", owner: "Karim Fathy", team: "Government Sales", on: "01/12/2026, 11:15" }
    ],
    trashNoun: "leads",
    view: function (r, view) {
      $$("[data-converted-only]", view).forEach(function (el) { el.hidden = r.status !== "Converted"; });
      $$("[data-disqualified-only]", view).forEach(function (el) { el.hidden = r.status !== "Disqualified"; });
      $("[data-progress-hint]", view).hidden = r.status !== "In progress";
      renderAttachments($("[data-attachments]", view), r, false);
    },
    drawer: function (mode, r, drawer) {
      var f = $("form", drawer), dq = r.status === "Disqualified";
      $("[data-drawer-status]", drawer).innerHTML = mode === "new" ? "" : U().render.leadstatus(r.status);
      fillList($("[data-account-options]", drawer), accountNames());
      fillList($("[data-owner-options]", drawer), R.isSalesperson ? [R.me.name] : R.visiblePeople());
      if (mode === "new") {
        f.owner.value = R.isSalesperson ? R.me.name : "";
        f.team.value = R.me.team || "Corporate Sales";
      }
      /* LEAD-10: a disqualified lead is read-only; its only action is Reopen */
      $$("input, select, textarea, .chip button", f).forEach(function (el) { if (!el.closest(".modal")) el.disabled = mode === "view" || dq; });
      syncTeam(f); syncAccount(f);
      $("[data-save]", drawer).hidden = mode === "view" || dq;
      $("[data-reopen-lead]", drawer).hidden = !(dq && mode === "edit");
      $("[data-cancel]", drawer).textContent = dq ? "Close" : mode === "view" ? "Close" : "Cancel";
      showDuplicates($("[data-dup-notice]", drawer), mode === "new" ? duplicates(f.company.value, f.email.value, f.phone.value, r.id) : []);
      renderAttachments($("[data-attachments]", drawer), r, !dq, U().drawerHost());
      bindAttachmentAdd(drawer);
      $("[data-attachment-add]", drawer).hidden = dq;
    },
    ready: function () {
      var drawer = $("[data-record-drawer]"), f = $("form", drawer);
      f.owner.addEventListener("input", function () { syncTeam(f); });
      f.owner.addEventListener("change", function () { syncTeam(f); });
      f.account.addEventListener("input", function () { syncAccount(f); dupCheck(); });
      ["company", "email", "phone"].forEach(function (n) { f[n].addEventListener("input", dupCheck); });
      function dupCheck() { var r = U().current() || {}; showDuplicates($("[data-dup-notice]", drawer), duplicates(f.company.value, f.email.value.trim(), f.phone.value.trim(), r.id)); }
      /* Reopen (LEAD-10) */
      $("[data-reopen-lead]", drawer).addEventListener("click", function () {
        var r = U().current(), host = U().drawerHost(), back = r.prev_status || "In progress";
        V().ask({ title: "Reopen lead?", text: ["“" + esc(r.name) + "” returns to the status it had before: " + esc(back) + ". The reason and note stay in the lead’s history."], ok: "Reopen", okClass: "btn--primary", icon: "rotate-ccw", tone: "primary",
          onOk: function () {
            r.status = back; delete r.disqualified_on; delete r.dq_reason; delete r.dq_note; r.updated = U().nowStamp();
            host.setAttribute("data-record", JSON.stringify(r)); host.setAttribute("data-status", back === "New" ? "new" : "progress");
            U().renderFields(host, r); U().showOpenOnly(host, r); V().applyRights(host, r);
            U().closeDrawer(); U().refreshFilters();
            if (U().viewRow() === host) U().renderView(r);
            U().showToast("Lead reopened.");
          } });
      });
      /* Convert (CONV-01 to CONV-06) */
      var conv = $("#convert-modal"), cf = $("form", conv);
      function mode() {
        var m = $("[name=account_mode]:checked", cf).value;
        $$("[data-mode]", cf).forEach(function (el) { el.hidden = el.getAttribute("data-mode") !== m; });
        $$("[data-need]", cf).forEach(function (el) { el.required = el.getAttribute("data-need") === m; });
        convDup();
      }
      function convDup() {
        var m = $("[name=account_mode]:checked", cf).value, name = cf.conv_company.value.trim().toLowerCase();
        var hit = m === "new" && name ? accountNames().filter(function (a) { return a.toLowerCase() === name; }) : [];
        showDuplicates($("[data-conv-dup]", cf), hit.map(function (a) { return { text: esc(a) + " – account" + (ACCOUNT_MANAGER[a] ? " of " + esc(ACCOUNT_MANAGER[a]) : ""), href: "accounts.html#view/" + slug(a) }; }));
      }
      $$("[name=account_mode]", cf).forEach(function (i) { i.addEventListener("change", mode); });
      cf.conv_company.addEventListener("input", convDup);
      $$('[data-open-modal="convert-modal"]').forEach(function (b) {
        b.addEventListener("click", function () {
          var r = U().current() || {};
          $('[name=account_mode][value="' + (r.account ? "existing" : "new") + '"]', cf).checked = true;
          cf.conv_owner.value = r.owner || (R.isSalesperson ? R.me.name : "");
          mode();
        });
      });
      /* Before a dialog closes the lead: remember the status; after it: keep its details */
      var before = null;
      document.addEventListener("submit", function (e) {
        if (e.target.closest("#disqualify-modal, #convert-modal")) before = { host: U().drawerHost(), status: (U().current() || {}).status, form: e.target };
      }, true);
      document.addEventListener("submit", function (e) {
        if (!before || !e.target.closest("#disqualify-modal, #convert-modal") || e.target.closest(".modal").hidden === false) return;
        var host = before.host, r = host && V().rec(host), form = before.form;
        if (!r) return;
        if (form.closest("#disqualify-modal")) Object.assign(r, { dq_reason: form.dq_reason.value, dq_note: form.dq_note.value, disqualified_on: U().nowStamp(), prev_status: before.status });
        else Object.assign(r, { converted_on: U().nowStamp(), opportunity: form.opp_name.value, account: form.account_mode.value === "existing" ? form.conv_account.value : form.conv_company.value });
        host.setAttribute("data-record", JSON.stringify(r)); V().applyRights(host, r); U().renderFields(host, r);
        if (U().viewRow() === host) U().renderView(r);
        before = null;
      });
    }
  };
  function syncTeam(f) {
    var owner = f.owner.value.trim(), team = teamOfPerson(owner), req = $("[data-team-req]", f), help = $("[data-team-help]", f);
    if (owner && team) f.team.value = team;
    var free = !owner;
    f.team.disabled = !free || f.owner.disabled;
    f.team.required = free;
    req.hidden = !free;
    help.textContent = free ? "Choose the team whose leader assigns this lead." : "Filled from the salesperson.";
  }
  function syncAccount(f) {
    var a = f.account.value.trim(), known = a && accountNames().indexOf(a) !== -1;
    if (known) f.company.value = a;
    f.company.readOnly = !!known;
    $("[data-company-help]", f).textContent = known ? "Filled from the existing account." : "Becomes the account when the lead is converted.";
  }

  /* ================= Opportunities (OPP-01 to OPP-16); the Pipeline page uses the same rules and adds its own */
  var STAGE_PROB = { New: 10, Qualified: 30, Proposal: 50, Negotiation: 70 };
  var OPEN_STAGES = ["New", "Qualified", "Proposal", "Negotiation"];
  function industryOf(account) { var d = D.deals.filter(function (x) { return x.account === account; })[0]; return d ? d.industry : ""; }
  function hostOfOpener() { var o = U().opener(); return o ? (o.closest("[data-record-drawer]") ? U().drawerHost() : o.closest("tr[data-record], .kanban-card")) : null; }
  /* Run fn(host, record, form) after a dialog's form was saved by layout.js (the dialog is then closed) */
  function afterModal(sel, fn) {
    var ctx = null;
    document.addEventListener("submit", function (e) { if (e.target.closest(sel)) ctx = { host: hostOfOpener(), before: U().current() && JSON.parse(JSON.stringify(U().current())) }; }, true);
    document.addEventListener("submit", function (e) {
      if (!ctx || !e.target.closest(sel)) return;
      var c = ctx; ctx = null;
      if (!e.target.closest(".modal").hidden || !c.host) return;
      var r = V().rec(c.host);
      fn(c.host, r, e.target, c.before || {});
      c.host.setAttribute("data-record", JSON.stringify(r));
      U().renderFields(c.host, r); U().renderIndicator(c.host, r); U().showOpenOnly(c.host, r); V().applyRights(c.host, r);
      if (U().viewRow() === c.host) U().renderView(r);
      U().refreshFilters();
    });
  }
  function lastOpenStage(r) {
    var h = (r.history || []).filter(function (x) { return OPEN_STAGES.indexOf(x.to) !== -1; }).pop();
    return h ? h.to : "Negotiation";
  }
  function setTabMode() {
    var t = $("[data-filter-tabs] .tab.is-active"), table = $("table[data-tab-mode]");
    if (t && table) table.setAttribute("data-tab-mode", t.getAttribute("data-filter"));
  }
  var opp = {
    totals: function () {
      if (!$("[data-filter-tabs]")) return;
      var people = R.visiblePeople(), n = { open: 0, won: 0, lost: 0 };
      D.deals.forEach(function (d) {
        if (people.indexOf(d.owner) === -1) return;
        if (OPEN_STAGES.indexOf(d.stage) !== -1) n.open++;
        else if (d.close.slice(0, 7) === "2026-12") n[d.stage.toLowerCase()]++;
      });
      /* records of others the salesperson sees because of his activities */
      $$("tbody tr[data-record]").forEach(function (t) { var r = JSON.parse(t.getAttribute("data-record")); if (people.indexOf(r.owner) === -1) n[r.stage === "Won" ? "won" : r.stage === "Lost" ? "lost" : "open"]++; });
      n.all = n.open + n.won + n.lost;
      $$("[data-filter-tabs] .tab").forEach(function (t) { var k = t.getAttribute("data-filter"); t.setAttribute("data-total", n[k]); $(".count-pill", t).textContent = n[k]; });
    },
    filters: [
      { key: "owner", label: "Salesperson", type: "combo", field: "owner", placeholder: "All salespersons", hideFor: ["salesperson"] },
      { key: "industry", label: "Industry", type: "combo", get: function (r) { return industryOf(r.customer); }, placeholder: "All industries" },
      { key: "customer", label: "Account", type: "combo", field: "customer", placeholder: "All accounts" },
      { key: "next", label: "Next activity", type: "check", get: function (r) { var n = U().nextOf(r); return n ? { overdue: "Overdue", today: "Today", planned: "Upcoming" }[U().kindOf(n)] : "None"; }, options: ["Overdue", "Today", "Upcoming", "None"] },
      { key: "priority", label: "Priority", type: "check", get: function (r) { return String(r.priority || 0); }, options: ["3", "2", "1", "0"], labels: { 3: "Very high", 2: "High", 1: "Medium", 0: "Normal" } },
      { key: "type", label: "Type", type: "check", field: "type", options: ["New business", "Upsell", "Renewal"] },
      { key: "source", label: "Source", type: "check", field: "source", options: ["Website", "Referral", "Email Campaign", "Social Media", "Phone Call", "Exhibition"] },
      { key: "tags", label: "Tags", type: "check", field: "tags" },
      { key: "close", label: "Expected closing", type: "dates", field: "close" }
    ],
    trash: [
      { name: "Cloud Telephony", sub: "Raya Holding", by: "Ahmed Hassan", owner: "Ahmed Hassan", team: "Corporate Sales", on: "11/12/2026, 14:02" },
      { name: "Kiosk Maintenance – duplicate", sub: "QNB Alahli", by: "Ahmed Hassan", owner: "Ahmed Hassan", team: "Corporate Sales", on: "07/12/2026, 10:30" },
      { name: "Branch Wi-Fi Upgrade", sub: "Banque Misr", by: "Mona Adel", owner: "Omar Khaled", team: "Corporate Sales", on: "04/12/2026, 16:18" },
      { name: "School Tablets", sub: "Ministry of Education", by: "Karim Fathy", owner: "Karim Fathy", team: "Government Sales", on: "29/11/2026, 12:44" }
    ],
    trashNoun: "opportunities",
    view: function (r, view) {
      $$("[data-won-only]", view).forEach(function (el) { el.hidden = r.stage !== "Won"; });
      $$("[data-closed-only]", view).forEach(function (el) { el.hidden = !R.isClosed(r); });
      $$("[data-from-lead]", view).forEach(function (el) { el.hidden = !r.lead; });
      renderAttachments($("[data-attachments]", view), r, false);
    },
    drawer: function (mode, r, drawer) {
      var f = $("form", drawer), closed = r.stage === "Won" || r.stage === "Lost";
      fillList($("[data-account-options]", drawer), accountNames());
      fillList($("[data-owner-options]", drawer), R.isSalesperson ? [R.me.name] : R.visiblePeople());
      /* Stage: open stages only; a closed deal shows its stage read-only (OPP-02, OPP-14) */
      $$("option[data-closed-stage]", f.stage).forEach(function (o) { o.remove(); });
      if (closed) { f.stage.insertAdjacentHTML("beforeend", '<option data-closed-stage value="' + r.stage + '">' + r.stage + "</option>"); f.stage.value = r.stage; }
      f.stage.disabled = closed || mode === "view";
      $("[data-stage-help]", drawer).textContent = closed ? "Closed. Use Reopen to move it back to an open stage." : "Open stages only. To close it, use Mark won or Mark lost when editing.";
      $("[data-closed-field]", drawer).hidden = !closed;
      $("[data-won-field]", drawer).hidden = r.stage !== "Won";
      $("[data-won-currency]", drawer).textContent = r.currency || "EGP";
      /* Salesperson (OPP-05) and team (OPP-06) */
      if (mode === "new" && R.isSalesperson) f.owner.value = R.me.name;
      f.owner.readOnly = R.isSalesperson;
      $("[data-owner-help]", drawer).textContent = R.isSalesperson ? "You." : "Starts with the account manager of the account.";
      f.team.value = teamOfPerson(f.owner.value) || f.team.value;
      f.team.disabled = true; /* OPP-06: filled from the salesperson */
      f.probability.readOnly = closed;
      if (closed) f.probability.value = r.stage === "Won" ? 100 : 0;
      f.probability.closest(".form-field").querySelector(".field-help").textContent = closed ? "Set when the opportunity was closed." : "Proposed by the stage. You can change it.";
      if (mode === "new" && !f.stage.value) f.stage.value = "New";
      if (mode === "new" && f.probability.value === "") f.probability.value = STAGE_PROB[f.stage.value] || 10;
      $("[data-open-modal=reopen-modal]", drawer).hidden = !(closed && R.canReopen() && mode === "edit");
      renderAttachments($("[data-attachments]", drawer), r, true, U().drawerHost());
      bindAttachmentAdd(drawer);
    },
    markWon: function () { U().openModal("won-modal", $("[data-mark-won]")); return false; },
    beforeDrop: function (card, stage, from) {
      var r = V().rec(card);
      if (from === "Won" || from === "Lost") { /* PIPE-06 */
        if (stage === from) return false;
        if (!R.canReopen() || stage === "Won" || stage === "Lost") { U().showToast("Closed opportunities are reopened by a team leader, the sales manager or the administrator."); return false; }
        U().openModal("reopen-modal", card); $("#reopen-modal [name=reopen_stage]").value = stage; return false;
      }
      if (stage === "Won") { U().openModal("won-modal", card); return false; } /* OPP-12, PIPE-05 */
      if (stage !== "Lost" && stage !== from) setTimeout(function () { /* OPP-03: probability from the new stage */
        var x = V().rec(card); x.probability = STAGE_PROB[stage]; card.setAttribute("data-record", JSON.stringify(x)); U().refreshBoard();
      });
    },
    ready: function () {
      var drawer = $("[data-record-drawer]"), f = $("form", drawer);
      f.stage.addEventListener("change", function () { if (STAGE_PROB[f.stage.value] != null) f.probability.value = STAGE_PROB[f.stage.value]; });
      f.owner.addEventListener("input", function () { f.team.value = teamOfPerson(f.owner.value) || f.team.value; });
      f.customer.addEventListener("change", function () {
        if (!R.isSalesperson && ACCOUNT_MANAGER[f.customer.value]) { f.owner.value = ACCOUNT_MANAGER[f.customer.value]; f.team.value = teamOfPerson(f.owner.value); }
      });
      /* Mark as won (OPP-12): won value, closed today */
      afterModal("#won-modal", function (host, r, form) {
        r.won_value = form.won_value.value; r.currency = form.won_currency.value || r.currency; r.closed_on = D.today; r.close_note = form.won_note.value; r.probability = 100;
        var last = (r.history || [])[r.history.length - 1];
        if (last && last.to === "Won") last.value = r.currency + " " + r.won_value;
      });
      afterModal("#lost-modal", function (host, r, form) { r.closed_on = D.today; r.close_note = form.lost_note.value; });
      /* Reopen (OPP-15): back to an open stage, the closing details go to the History */
      $("#reopen-modal form").setAttribute("data-toast", "Opportunity reopened.");
      $$('[data-open-modal="reopen-modal"]').forEach(function (b) {
        b.addEventListener("click", function () { var r = U().current(); if (r) $("#reopen-modal [name=reopen_stage]").value = lastOpenStage(r); });
      });
      afterModal("#reopen-modal", function (host, r, form) {
        var removed = ["Closed on " + U().dmy(r.closed_on || r.close)];
        if (r.stage === "Won") removed.push("Won value " + (r.currency || "EGP") + " " + (r.won_value || r.amount));
        if (r.stage === "Lost") removed.push("Loss reason " + r.lost_reason);
        var from = r.stage;
        r.stage = form.reopen_stage.value; r.probability = STAGE_PROB[r.stage];
        delete r.closed_on; delete r.won_value; delete r.close_note; r.lost_reason = "";
        r.updated = U().nowStamp();
        if (r.history) r.history.push({ at: r.updated, by: R.me.name, from: from, to: r.stage, removed: removed.join(" · ") });
        host.setAttribute("data-status", "open");
        U().closeDrawer();
      });
      /* List tabs: Won and Lost show other columns (OPP-16) */
      $$("[data-filter-tabs] .tab").forEach(function (t) { t.addEventListener("click", setTabMode); });
      setTabMode();
    }
  };
  pages.opportunities = opp;

  /* ================= Pipeline (PIPE-01 to PIPE-07) */
  var STAGE_REQ = { New: "Contact identified and initial need captured.", Qualified: "Budget, decision maker, need and timeline confirmed.",
    Proposal: "Technical and commercial proposal sent to the customer.", Negotiation: "Terms, pricing and contract under discussion.",
    Won: "Contract signed or purchase order received.", Lost: "Customer declined. A loss reason is required." };
  pages.pipeline = Object.assign({}, opp, {
    totals: null, filters: null, trash: null,
    ready: function () {
      /* PIPE-02: whose cards; salespersons always see their own */
      var sel = $("[data-board-scope]"), wrap = $("[data-scope-wrap]");
      if (R.isSalesperson) wrap.hidden = true;
      else if (R.isLeader) { sel.innerHTML = '<option value="mine">My opportunities</option><option value="team:' + R.me.team + '">My team</option>'; sel.value = "team:" + R.me.team; }
      else { sel.innerHTML = '<option value="all">All teams</option>' + ["Corporate Sales", "SME Sales", "Government Sales"].map(function (t) { return '<option value="team:' + t + '">' + t + "</option>"; }).join(""); sel.value = "all"; }
      sel.dispatchEvent(new Event("change")); /* the board and the Salesperson hint follow the scope */
      /* PIPE-03: no salesperson filter for a salesperson */
      if (R.isSalesperson) $('[data-combobox="owner"]').hidden = true;
      /* New opportunity: the salesperson is the user, or chosen in the form */
      $$("[data-new][data-preset]").forEach(function (b) {
        var p = JSON.parse(b.getAttribute("data-preset")); p.owner = R.isSalesperson ? R.me.name : ""; p.team = R.isSalesperson ? R.me.team : ""; p.probability = STAGE_PROB[p.stage] || 10;
        b.setAttribute("data-preset", JSON.stringify(p));
      });
      /* PIPE-07: the stage's requirements while a card is over its column (a reminder; it never blocks) */
      $$(".kanban__col").forEach(function (col) {
        var zone = $(".kanban__cards", col), st = col.getAttribute("data-stage");
        function show() {
          if ($(".kanban__hint", col) || !document.querySelector(".kanban-card.is-dragging")) return;
          zone.insertAdjacentHTML("afterbegin", '<div class="kanban__hint">' + V().icon("info", "icon--sm") + "<span><strong>Requirements:</strong> " + esc(STAGE_REQ[st]) + "</span></div>");
        }
        function hide() { var h = $(".kanban__hint", col); if (h) h.remove(); }
        col.addEventListener("dragover", show);
        col.addEventListener("dragleave", function (e) { if (!col.contains(e.relatedTarget)) hide(); });
        col.addEventListener("drop", hide);
      });
      document.addEventListener("dragend", function () { $$(".kanban__hint").forEach(function (h) { h.remove(); }); });
      opp.ready();
    }
  });

  /* ================= Accounts (ACC-01 to ACC-07) */
  var LEADS_OF_ACCOUNT = { "Commercial International Bank": 1, "Orascom Construction": 1 };
  var TICKETING = { "National Bank of Egypt": "4 projects and 2 support contracts", "Commercial International Bank": "2 projects and 1 support contract", "Banque Misr": "1 project",
    "Fawry": "3 projects and 1 support contract", "Aramex Egypt": "1 support contract", "Suez Canal Bank": "1 project" };
  pages.accounts = {
    filters: [
      { key: "industry", label: "Industry", type: "combo", field: "industry", placeholder: "All industries" },
      { key: "manager", label: "Account manager", type: "combo", field: "manager", placeholder: "All managers" },
      { key: "parent", label: "Parent account", type: "combo", field: "parent", placeholder: "All parents" },
      { key: "status", label: "Status", type: "check", get: function (r) { return active(r) ? "Active" : "Archived"; }, options: ["Active", "Archived"] }
    ],
    trash: [{ name: "Nile Logistics", sub: "NILE-LOG", by: "Dina Farouk", owner: "Dina Farouk", on: "03/12/2026, 09:55" }, { name: "Test Account", sub: "TEST", by: "Dina Farouk", owner: "Dina Farouk", on: "20/11/2026, 17:12" }],
    trashNoun: "accounts",
    drawer: function (mode, r, drawer) {
      var f = $("form", drawer);
      fillList($("[data-owner-options]", drawer), SALESPEOPLE.filter(function (p) { return p[3]; }).map(function (p) { return p[0]; }));
      fillList($("[data-account-options]", drawer), accountNames());
      if (mode === "new" && R.isSalesperson) f.manager.value = R.me.name; /* ACC-07 */
      showDuplicates($("[data-dup-notice]", drawer), []);
    },
    ready: function () {
      var drawer = $("[data-record-drawer]"), f = $("form", drawer);
      f.name.addEventListener("input", function () { /* ACC-03 */
        if (U().drawerMode() !== "new") return;
        showDuplicates($("[data-dup-notice]", drawer), duplicates(f.name.value, "", "", ""));
      });
    },
    beforeDelete: function (r) { /* ACC-04 */
      var o = D.deals.filter(function (d) { return d.account === r.name; }).length, l = LEADS_OF_ACCOUNT[r.name] || 0, t = TICKETING[r.name];
      if (o || l || t) {
        var parts = [];
        if (o) parts.push(plural(o, "opportunity", "opportunities"));
        if (l) parts.push(plural(l, "lead"));
        if (t) parts.push("Ticketing data (" + t + ")");
        return ["Cannot delete account", [esc(r.name) + " has " + parts.join(", ").replace(/, ([^,]*)$/, " and $1") + ". Archive it instead: archived accounts are hidden from selection lists."]];
      }
    }
  };

  /* ================= Activities (ACTV-01 to ACTV-08) */
  var CATEGORY = { Call: "Call", Meeting: "Meeting", Email: "Email", "To-Do": "To-Do", "Product Demo": "Meeting", "Upload Signed Contract": "Upload document" };
  var CRM_USERS = SALESPEOPLE.filter(function (p) { return p[3]; }).map(function (p) { return p[0]; }).concat(["Sherif Mansour", "Dina Farouk"]).sort();
  window.CRMRENDER.time = function (v) { return v ? esc(U().hm(v)) : "—"; };
  window.CRMRENDER.file = function (v) { return v ? '<span class="person">' + V().icon("paperclip", "icon--sm") + esc(v) + "</span>" : "—"; };
  function sampleFile(type) { return (type === "Upload Signed Contract" ? "Signed contract" : "Document") + " " + U().dmy(D.today).replace(/\//g, "-") + ".pdf"; }
  /* Shared by the activity dialog (leads, opportunities, pipeline) and the Activities form */
  function activityFields(f, names) {
    var type = f[names.type], done = function () { var c = $("[name=" + names.state + "]:checked", f); return c && c.value === names.doneValue; };
    function sync() {
      $("[data-done-field]", f).hidden = !done();
      $("[data-file-field]", f).hidden = CATEGORY[type.value] !== "Upload document";
      var help = $("[data-file-help]", f); help.classList.remove("field-error");
      help.textContent = "Needed to mark the activity as done. It is also listed in the Attachments tab of the lead or opportunity.";
    }
    if (!f.hasAttribute("data-act-bound")) {
      f.setAttribute("data-act-bound", "");
      type.addEventListener("change", sync);
      $$("[name=" + names.state + "]", f).forEach(function (i) { i.addEventListener("change", sync); });
      $("[data-pick-file]", f).addEventListener("click", function () { f[names.file].value = sampleFile(type.value); sync(); });
    }
    fillList($("[data-crm-users]", f), CRM_USERS);
    sync();
    return function check() {
      if (done() && CATEGORY[type.value] === "Upload document" && !f[names.file].value) {
        var help = $("[data-file-help]", f);
        help.textContent = "Add the document before marking this activity as done."; help.classList.add("field-error");
        f[names.file].focus();
        return false;
      }
    };
  }
  var dialogCheck = null;
  window.CRMACT = {
    form: function (f) { dialogCheck = activityFields(f, { type: "act_type", state: "act_state", doneValue: "done", file: "act_file" }); },
    check: function () { return dialogCheck ? dialogCheck() : undefined; },
    /* ACTV-05: the ✓ button asks for the outcome, and the file for an Upload document activity */
    complete: function (a, rec, cb) {
      var upload = CATEGORY[a.type] === "Upload document";
      var box = $("#complete-modal");
      if (!box) {
        box = document.createElement("div"); box.className = "modal"; box.id = "complete-modal"; box.hidden = true;
        box.innerHTML = '<div class="modal__backdrop"></div><form class="modal__panel modal__panel--form" role="dialog" aria-modal="true" aria-labelledby="complete-title" novalidate><div class="modal__row">' +
          '<span class="modal__icon modal__icon--success">' + V().icon("check", "icon--lg") + '</span><div class="modal__content"><h2 class="modal__title" id="complete-title">Complete activity</h2>' +
          '<p class="modal__message" data-complete-what></p><div class="form-grid modal__form"><div class="form-field form-field--full"><label class="field-label" for="complete-outcome">Outcome</label>' +
          '<textarea class="textarea" id="complete-outcome" name="outcome" placeholder="What happened? (optional)"></textarea></div>' +
          '<div class="form-field form-field--full" data-complete-file><label class="field-label" for="complete-file">File <span class="req">*</span></label><div class="file-input"><input class="input" id="complete-file" name="file" type="text" placeholder="No file chosen" readonly>' +
          '<button class="btn btn--secondary btn--sm" type="button" data-pick-file>' + V().icon("upload") + ' Choose file</button></div><p class="field-help" data-complete-help>Also listed in the Attachments tab of the lead or opportunity.</p></div></div></div></div>' +
          '<div class="modal__actions"><button class="btn btn--secondary" type="button" data-no>Cancel</button><button class="btn btn--success" type="submit">Mark as done</button></div></form>';
        document.body.appendChild(box);
        $(".modal__backdrop", box).addEventListener("click", function () { box.hidden = true; });
        $("[data-no]", box).addEventListener("click", function () { box.hidden = true; });
      }
      var form = $("form", box);
      form.outcome.value = ""; form.file.value = "";
      $("[data-complete-what]", box).textContent = (a.summary || a.type) + " · " + a.type + " · due " + U().dmy(a.due);
      $("[data-complete-file]", box).hidden = !upload;
      $("[data-complete-help]", box).classList.remove("field-error"); $("[data-complete-help]", box).textContent = "Also listed in the Attachments tab of the lead or opportunity.";
      $("[data-pick-file]", box).onclick = function () { form.file.value = sampleFile(a.type); };
      form.onsubmit = function (e) {
        e.preventDefault();
        if (upload && !form.file.value) { var h = $("[data-complete-help]", box); h.textContent = "Add the document before marking this activity as done."; h.classList.add("field-error"); return; }
        a.done = true; a.outcome = form.outcome.value; a.completed = U().dmy(D.today);
        if (form.file.value) { a.file = form.file.value; rec.attachments = rec.attachments || []; rec.attachments.push({ name: a.file, size: "1.1 MB", by: R.me.name, on: U().nowStamp(), activity: a.summary }); }
        box.hidden = true; cb();
      };
      box.hidden = false; form.outcome.focus();
      return false;
    }
  };

  var actCheck = null;
  pages.activities = {
    /* ACTV-08: the team view needs the to-do activities of the other people (js/dashboard-data.js) */
    build: function () {
      if (R.isSalesperson) return;
      var body = $("tbody"), tpl = $("tbody tr[data-record]"), have = {};
      $$("tbody tr[data-record]").forEach(function (t) { have[JSON.parse(t.getAttribute("data-record")).id] = 1; });
      D.activities.forEach(function (a) {
        if (have[a.id] || a.owner === "Ahmed Hassan") return; /* Ahmed's rows are on the page already */
        var r = { name: a.summary, type: a.type, summary: a.summary, due: a.due, time: a.time, assignee: a.owner, related: a.related, customer: a.account, related_kind: a.kind,
          note: "", done: "false", id: a.id, created: "01/12/2026, 09:30", updated: "" };
        var tr = tpl.cloneNode(true);
        tr.setAttribute("data-record", JSON.stringify(r));
        tr.setAttribute("data-status", a.due < D.today ? "overdue" : a.due === D.today ? "today" : "planned");
        tr.classList.remove("is-done");
        var link = $("a.cell-title", tr); if (link) link.setAttribute("href", "#view/" + a.id);
        body.appendChild(tr);
      });
    },
    filters: [
      { key: "type", label: "Activity type", type: "check", field: "type", options: ["Call", "Meeting", "Email", "To-Do", "Product Demo", "Upload Signed Contract"] },
      { key: "kind", label: "Related to", type: "check", field: "related_kind", options: ["opportunity", "lead"], labels: { opportunity: "Opportunity", lead: "Lead" } },
      { key: "assignee", label: "Assigned to", type: "combo", field: "assignee", placeholder: "All users", hideFor: ["salesperson"] },
      { key: "due", label: "Due date", type: "dates", field: "due" }
    ],
    trash: [
      { name: "Call back procurement", sub: "Treasury Management System", by: "Ahmed Hassan", owner: "Ahmed Hassan", team: "Corporate Sales", on: "13/12/2026, 17:05" },
      { name: "Site visit", sub: "Smart Branch Kiosks", by: "Ahmed Hassan", owner: "Ahmed Hassan", team: "Corporate Sales", on: "09/12/2026, 08:50" },
      { name: "Send brochure", sub: "Smart Meters Pilot", by: "Omar Khaled", owner: "Omar Khaled", team: "Corporate Sales", on: "06/12/2026, 12:31" }
    ],
    trashNoun: "activities",
    ready: function () {
      var sel = $("[data-act-scope]"), table = $("table[data-act-table]");
      if (!R.isSalesperson) {
        $("[data-act-scope-wrap]").hidden = false;
        sel.innerHTML = '<option value="mine">My activities</option>' + (R.isLeader ? '<option value="team:' + R.me.team + '">My team</option>' :
          '<option value="all">All teams</option>' + ["Corporate Sales", "SME Sales", "Government Sales"].map(function (t) { return '<option value="team:' + t + '">' + t + "</option>"; }).join(""));
        sel.value = R.isLeader ? "mine" : "all";
      }
      function scope() {
        var v = sel.value || "mine";
        $$("tbody tr[data-record]").forEach(function (t) {
          var r = JSON.parse(t.getAttribute("data-record")), team = teamOfPerson(r.assignee);
          var on = v === "all" || (v === "mine" ? r.assignee === R.me.name : team === v.slice(5));
          t.toggleAttribute("data-scope-out", !on);
        });
        table.setAttribute("data-scope", v === "mine" ? "mine" : "team");
        U().refreshFilters();
      }
      sel.addEventListener("change", scope);
      scope();
      function tabMode() { var t = $("[data-filter-tabs] .tab.is-active"); table.setAttribute("data-tab-mode", t.getAttribute("data-filter") === "done" ? "done" : "todo"); }
      $$("[data-filter-tabs] .tab").forEach(function (t) { t.addEventListener("click", tabMode); });
      tabMode();
    },
    drawer: function (mode, r, drawer) {
      var f = $("form", drawer);
      if (mode === "new" && !f.assignee.value) f.assignee.value = R.me.name;
      actCheck = activityFields(f, { type: "type", state: "done", doneValue: "true", file: "file" });
      if (!f.completed) f.insertAdjacentHTML("beforeend", '<input type="hidden" name="completed">');
      f.completed.value = r.completed || "";
    },
    beforeSave: function (o) {
      if (actCheck && actCheck() === false) return false;
      var done = $("[name=done]:checked", o.form).value === "true";
      o.form.completed.value = done ? (o.form.completed.value || U().dmy(D.today)) : "";
    },
    view: function (r, view) {
      var done = r.done === "true";
      $$("[data-done-only]", view).forEach(function (el) { el.hidden = !done; });
      $$("[data-file-only]", view).forEach(function (el) { el.hidden = !r.file; });
    }
  };

  window.CRMRULES = pages;
  window.CRMDATA = { SALESPEOPLE: SALESPEOPLE, ACC_MANAGED: ACC_MANAGED, openDeals: openDeals, openLeads: openLeads, todo: todo, num: num, money: money, plural: plural };
})();
