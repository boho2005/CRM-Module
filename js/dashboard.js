/* CRM Dashboard: every figure is calculated from the sample records in
   dashboard-data.js, for the chosen period, scope, salesperson and industry.
   The choices are kept in the address (#period=...), so Back restores them. */
(function () {
  "use strict";
  var UI = window.CRMUI, esc = UI.esc, icon = UI.icon;
  var R = window.CRMROLE, ME = R.me.name, MY_TEAM = R.me.team || "Corporate Sales", TEAMS = ["Corporate Sales", "SME Sales", "Government Sales"];
  /* DASH-04: a salesperson opens on own records, a team leader on the team, the sales manager and administrator on all teams */
  var DEFAULTS = { period: "month", show: R.isSalesperson ? "my" : R.isLeader ? "team" : "all", person: "", industry: "", tab: "dash-outcomes" };
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  /* DASH-02: months of the period (year-month) and of the period before it. There is no sample data before 2026. */
  var PERIODS = {
    month: { name: "this month", from: "2026-12", to: "2026-12", months: 1, year: 2026, before: ["2026-11", "2026-11"], label: "vs last month" },
    lastmonth: { name: "last month", from: "2026-11", to: "2026-11", months: 1, year: 2026, before: ["2026-10", "2026-10"], label: "vs the month before" },
    quarter: { name: "this quarter", from: "2026-10", to: "2026-12", months: 3, year: 2026, before: ["2026-07", "2026-09"], label: "vs last quarter" },
    lastquarter: { name: "last quarter", from: "2026-07", to: "2026-09", months: 3, year: 2026, before: ["2026-04", "2026-06"], label: "vs the quarter before" },
    year: { name: "this year", from: "2026-01", to: "2026-12", months: 12, year: 2026, before: null, label: "" },
    lastyear: { name: "last year", from: "2025-01", to: "2025-12", months: 12, year: 2025, before: null, label: "" }
  };
  /* Yearly targets per salesperson (Salespersons screen) and per team (Sales Teams screen) */
  var PERSON_TARGET = { 2025: { "Mona Adel": 10800000, "Ahmed Hassan": 9600000, "Omar Khaled": 6000000, "Youssef Samir": 6600000, "Salma Ibrahim": 6000000, "Hana Mostafa": 3000000, "Karim Fathy": 8400000, "Nour El-Din Hamdy": 8400000 } };
  function personTarget(name, year) { var y = PERSON_TARGET[year]; if (y) return y[name] || 0; var p = CRM.people.filter(function (x) { return x.name === name; })[0]; return p ? p.target : 0; }
  function teamTarget(team, year) { var t = CRM.teams.filter(function (x) { return x.name === team; })[0]; return t ? t.targets[year] || 0 : 0; }
  var ACT = { "Call": ["phone", "call"], "Meeting": ["calendar", "meeting"], "Email": ["mail", "email"], "To-Do": ["square-check", "todo"], "Product Demo": ["calendar", "meeting"], "Upload Signed Contract": ["upload", "upload"] };
  var state = {}, now = {}, expanded = {};

  function $(id) { return document.getElementById(id); }
  function put(id, html) { $(id).innerHTML = html; }
  function num(n) { return Math.round(n).toLocaleString("en-US"); }
  function egp(n) { return "EGP " + num(n); }
  function short(n) { return n >= 1e6 ? +(n / 1e6).toFixed(2) + "M" : n >= 1e3 ? +(n / 1e3).toFixed(1) + "K" : String(n); }
  function pct(part, all) { return all ? Math.round(part / all * 100) : 0; }
  function many(n, one, more) { return num(n) + " " + (n === 1 ? one : more || one + "s"); }
  /* DASH-06: won deals count with their won value */
  function worth(d) { return d.stage === "Won" ? d.won || d.amount : d.amount; }
  function value(list) { return list.reduce(function (s, d) { return s + worth(d); }, 0); }
  function ym(d) { return d.close.slice(0, 7); }
  function month(d) { return Number(d.close.slice(5, 7)); }
  function isOpen(d) { return d.stage !== "Won" && d.stage !== "Lost"; }
  function stageIs(s) { return function (d) { return d.stage === s; }; }
  function byValue(a, b) { return b.amount - a.amount; }
  function person(name) { return '<span class="person"><span class="avatar avatar--sm">' + esc(UI.initials(name)) + "</span>" + esc(name) + "</span>"; }
  function date(iso) { return UI.render.date(iso); }
  function empty(text) { return '<p class="dash-empty">' + esc(text) + "</p>"; }

  /* ---- 1. Scope: Show, then Salesperson and Industry -------------------- */
  /* DASH-03: what each role may choose */
  function peopleOf(show) {
    var seen = R.visiblePeople();
    return CRM.people.filter(function (p) { return seen.indexOf(p.name) !== -1 && (show === "all" || (show === "my" ? p.name === ME : p.team === (show === "team" ? MY_TEAM : show))); });
  }
  function scope() { return peopleOf(state.show).filter(function (p) { return !state.person || p.name === state.person; }); }
  function inScope(people) {
    var names = people.map(function (p) { return p.name; });
    return function (r) { return names.indexOf(r.owner) !== -1 && (!state.industry || r.industry === state.industry); };
  }
  /* DASH-05: a whole team has its own target, all teams the sum of the team targets, one person his own; of the year of the period */
  function target(people, months, year) {
    year = year || now.p.year;
    var yearly = people.length === 1 ? personTarget(people[0].name, year) :
      state.show === "all" && !state.person ? TEAMS.reduce(function (s, t) { return s + teamTarget(t, year); }, 0) :
      !state.person && (state.show === "team" || TEAMS.indexOf(state.show) !== -1) ? teamTarget(state.show === "team" ? MY_TEAM : state.show, year) :
      people.reduce(function (s, p) { return s + personTarget(p.name, year); }, 0);
    return yearly / 12 * months;
  }

  function select() {
    var p = PERIODS[state.period], people = scope(), mine = inScope(people);
    var deals = CRM.deals.filter(mine);
    var closed = deals.filter(function (d) { return !isOpen(d); });
    function between(a, b) { return closed.filter(function (d) { return ym(d) >= a && ym(d) <= b; }).sort(byValue); }
    var here = between(p.from, p.to);
    now = {
      p: p, people: people, closedAll: closed,
      open: deals.filter(isOpen).sort(byValue), closed: here,
      won: here.filter(stageIs("Won")), lost: here.filter(stageIs("Lost")),
      before: p.before ? between(p.before[0], p.before[1]) : [],
      leads: CRM.leads.filter(mine).concat((CRM.unassigned || []).filter(function (l) { /* B6: unassigned leads count for their team */
        return !state.person && !R.isSalesperson && people.some(function (x) { return x.team === l.team; }) && (!state.industry || l.industry === state.industry);
      })).filter(function (l) { var k = "2026-" + (l.month < 10 ? "0" : "") + l.month; return k >= p.from && k <= p.to; }),
      acts: CRM.activities.filter(mine).sort(function (a, b) { return (a.due + UI.hm(a.time)).localeCompare(b.due + UI.hm(b.time)); })
    };
    now.attention = now.open.filter(function (d) { return d.close < CRM.today || !d.next; });
    now.overdue = now.acts.filter(function (a) { return a.due < CRM.today; });
    now.today = now.acts.filter(function (a) { return a.due === CRM.today; });
    now.upcoming = now.acts.filter(function (a) { return a.due > CRM.today; });
  }

  /* ---- 2. Key figures --------------------------------------------------- */
  function card(o) {
    return '<button class="stat stat--link" type="button" data-list="' + o.list + '" title="' + esc(o.title) + '">' +
      '<span class="stat__head"><span class="stat__icon' + (o.danger ? " stat__icon--danger" : "") + '">' + icon(o.icon, "icon--md") + '</span><span class="stat__label">' + esc(o.label) + "</span></span>" +
      '<span class="stat__value' + (o.danger ? " stat__value--danger" : "") + '">' + o.value + "</span>" +
      '<span class="stat__foot"><span class="stat__delta">' + o.foot + "</span>" +
      (o.meter == null ? "" : '<span class="meter' + (o.meter >= 100 ? " meter--success" : "") + '"><span class="meter__fill" style="width:' + Math.min(100, o.meter) + '%"></span></span>') + "</span></button>";
  }
  function grey(t) { return '<span class="stat__delta-label">' + esc(t) + "</span>"; }
  function drawCards() {
    var p = now.p, won = value(now.won), goal = target(now.people, p.months, p.year), reached = pct(won, goal);
    var soon = now.open.filter(function (d) { return d.close <= "2026-12-31"; }).length;
    var expected = now.open.reduce(function (s, d) { return s + d.amount * d.probability / 100; }, 0);
    var rate = pct(now.won.length, now.closed.length), foot = grey(now.won.length + " of " + now.closed.length + " closed");
    if (now.before.length && now.closed.length) {
      var diff = rate - pct(now.before.filter(stageIs("Won")).length, now.before.length);
      foot = (diff ? '<span class="delta delta--' + (diff > 0 ? "good" : "bad") + '">' + icon(diff > 0 ? "trending-up" : "trending-down", "icon--xs") + Math.abs(diff) + "%</span>" : '<span class="delta delta--flat">Same</span>') + grey(p.label);
    }
    var wonLabel = "Won " + p.name.replace(/\b\w/g, function (c) { return c.toUpperCase(); }) + " (EGP)";
    put("dash-cards",
      card({ list: "open", icon: "target", label: "Open Opportunities", value: num(now.open.length), foot: grey(soon + " to close by 31/12/2026"), title: "Show the open opportunities" }) +
      card({ list: "open", icon: "wallet", label: "Pipeline Value (EGP)", value: num(value(now.open)), foot: grey("open, as of today"), title: "Show the open opportunities" }) +
      card({ list: "open", icon: "coins", label: "Expected Revenue (EGP)", value: num(expected), foot: grey("value × win odds"), title: "Show the open opportunities" }) +
      card({ list: "won", icon: "trophy", label: wonLabel, value: num(won), meter: state.industry ? null : reached,
        foot: grey((state.industry ? "" : reached + "% of target · ") + many(now.won.length, "deal")), title: (state.industry ? "" : "Target " + p.name + ": " + egp(goal) + ". ") + "Show the won opportunities" }) +
      card({ list: "closed", icon: "percent", label: "Win Rate", value: now.closed.length ? rate + "%" : "—", foot: foot, title: now.won.length + " won of " + now.closed.length + " closed. Show the closed opportunities" }) +
      card({ list: "overdue", icon: "clock", danger: true, label: "Overdue Activities", value: num(now.overdue.length), foot: grey(now.today.length + " more due today"), title: "Show the overdue activities" }));
  }

  /* ---- 3. Pipeline by stage, won against target ------------------------- */
  function drawStages() {
    var rows = CRM.stages.map(function (s) { var l = now.open.filter(stageIs(s)); return { name: s, n: l.length, v: value(l) }; });
    var top = Math.max.apply(null, rows.map(function (r) { return r.v; })) || 1;
    put("dash-stages", rows.map(function (r) {
      var css = "bg-stage-" + r.name.toLowerCase();
      return '<button class="stage-bar" type="button" data-list="stage:' + r.name + '" title="Show the opportunities in ' + r.name + '"><span class="stage-bar__name"><span class="dot ' + css + '"></span>' + r.name + "</span>" +
        '<span class="stage-bar__track">' + (r.n ? '<span class="stage-bar__fill ' + css + '" style="width:' + Math.max(8, r.v / top * 100).toFixed(1) + '%">' + r.n + "</span>" : "") + "</span>" +
        '<span class="stage-bar__figures"><span class="stage-bar__value">' + egp(r.v) + '</span><span class="stage-bar__count">' + many(r.n, "opportunity", "opportunities") + "</span></span></button>";
    }).join(""));
    put("dash-stages-foot", "<span>Open pipeline: <strong>" + num(now.open.length) + "</strong> " + (now.open.length === 1 ? "opportunity" : "opportunities") + "</span><span>Total open value: <strong>" + egp(value(now.open)) + "</strong></span>");
  }
  function drawRevenue() {
    var whole = now.p.months === 12, yr = whole ? now.p.year : 2026, from = whole ? 1 : 7, count = 13 - from, goal = state.industry ? 0 : target(now.people, 1, yr), all = [];
    for (var m = from; m <= 12; m++) {
      var key = yr + "-" + (m < 10 ? "0" : "") + m;
      all.push({ m: m, key: key, v: value(now.closedAll.filter(function (d) { return d.stage === "Won" && ym(d) === key; })) });
    }
    var max = Math.max.apply(null, all.map(function (x) { return x.v; }).concat(goal, 4000)), unit = Math.pow(10, Math.floor(Math.log10(max / 4)));
    var step = [1, 2, 2.5, 5, 10].map(function (k) { return k * unit; }).filter(function (s) { return s * 4 >= max; })[0];
    function y(v) { return +(208 - v / (step * 4) * 192).toFixed(1); }
    var svg = "", slot = 544 / count, w = Math.min(34, slot * 0.5);
    for (var g = 0; g <= 4; g++) svg += '<line class="grid" x1="48" x2="592" y1="' + y(g * step) + '" y2="' + y(g * step) + '"/><text class="axis-label" x="40" y="' + (y(g * step) + 3) + '" text-anchor="end">' + short(g * step) + "</text>";
    all.forEach(function (x, i) {
      var c = 48 + slot * (i + 0.5);
      if (x.v) svg += '<rect class="bar fill-chart-1" data-list="month:' + x.key + '" x="' + (c - w / 2).toFixed(1) + '" y="' + y(x.v) + '" width="' + w.toFixed(1) + '" height="' + (208 - y(x.v)).toFixed(1) + '"><title>' + MONTHS[x.m - 1] + ": won " + egp(x.v) + (goal ? ", " + pct(x.v, goal) + "% of target" : "") + "</title></rect>";
      svg += '<text class="axis-label" x="' + c.toFixed(1) + '" y="228" text-anchor="middle">' + MONTHS[x.m - 1] + "</text>";
    });
    if (goal) svg += '<line class="target-line" x1="48" x2="592" y1="' + y(goal) + '" y2="' + y(goal) + '"><title>Monthly target: ' + egp(goal) + "</title></line>";
    put("dash-revenue", '<svg class="column-chart" viewBox="0 0 600 236" role="img" aria-label="Won revenue per month' + (goal ? " against the monthly target" : "") + '">' + svg + "</svg>");
    var sum = all.reduce(function (s, x) { return s + x.v; }, 0);
    put("dash-revenue-title", goal ? "Monthly Revenue: Won vs. Target" : "Monthly Revenue: Won");
    put("dash-revenue-sub", (count === 12 ? "January to December " + yr : "Last 6 months") + " · EGP");
    $("dash-revenue-target").hidden = !goal;
    put("dash-revenue-foot", "<span>" + count + "-month won: <strong>" + egp(sum) + "</strong></span><span>" + (goal ? "Target reached: <strong>" + pct(sum, goal * count) + "%</strong>" : "Targets are not set per industry") + "</span>");
  }

  /* ---- 4. Tab 1: won / lost, loss reasons, lead sources ------------------ */
  function donut(rows, caption, none) {
    var all = rows.reduce(function (s, r) { return s + r.n; }, 0), len = 2 * Math.PI * 52, at = 0;
    if (!all) return empty(none);
    var segs = rows.filter(function (r) { return r.n; }).map(function (r) {
      var part = r.n / all * len, gap = part < len && part > 4 ? 2 : 0;
      var s = '<circle class="donut__seg stroke-' + r.color + '" cx="64" cy="64" r="52" stroke-dasharray="' + (part - gap).toFixed(2) + " " + (len - part + gap).toFixed(2) + '" stroke-dashoffset="' + (-at).toFixed(2) + '"><title>' + esc(r.name) + ": " + r.n + "</title></circle>";
      at += part;
      return s;
    }).join("");
    return '<div class="donut"><div class="donut__chart"><svg viewBox="0 0 128 128" role="img" aria-label="' + esc(rows.map(function (r) { return r.name + " " + r.n; }).join(", ")) + '"><circle class="donut__track" cx="64" cy="64" r="52"/>' + segs +
      '</svg><div class="donut__center"><span class="donut__total">' + num(all) + '</span><span class="donut__caption">' + caption + '</span></div></div><ul class="donut__legend">' +
      rows.map(function (r) {
        var inner = '<span class="dot bg-' + r.color + '"></span><span class="donut__label">' + esc(r.name) + '</span><span class="donut__value">' + num(r.n) + '</span><span class="donut__share">' + (r.n / all * 100).toFixed(1) + "%</span>";
        return "<li>" + (r.list ? '<button class="donut__row" type="button" data-list="' + r.list + '">' + inner + "</button>" : '<span class="donut__row">' + inner + "</span>") + "</li>";
      }).join("") + "</ul></div>";
  }
  function drawOutcomes() {
    var name = now.p.name;
    put("dash-outcomes-note", "How opportunities closed " + name + ", why deals were lost, and where new leads came from");
    put("dash-wonlost-sub", "Closed opportunities " + name);
    put("dash-wonlost", donut([{ name: "Won", n: now.won.length, color: "success", list: "won" }, { name: "Lost", n: now.lost.length, color: "danger", list: "lost" }], "closed", "No opportunities closed " + name + "."));
    put("dash-wonlost-foot", "Win rate <strong>" + (now.closed.length ? pct(now.won.length, now.closed.length) + "%" : "—") + "</strong>");
    var reasons = CRM.reasons.map(function (r) { return { name: r, n: now.lost.filter(function (d) { return d.reason === r; }).length }; })
      .filter(function (r) { return r.n; }).sort(function (a, b) { return b.n - a.n; });
    put("dash-reasons-sub", many(now.lost.length, "lost opportunity", "lost opportunities") + " " + name);
    put("dash-reasons", reasons.length ? '<div class="bar-list">' + reasons.map(function (r) {
      return '<button class="bar-list__row" type="button" data-list="reason:' + esc(r.name) + '"><span class="bar-list__meta"><span class="bar-list__label">' + esc(r.name) + ' <span class="bar-list__hint">· ' + pct(r.n, now.lost.length) + '%</span></span><span class="bar-list__value">' + r.n + "</span></span>" +
        '<span class="bar-list__track"><span class="bar-list__fill bg-chart-2" style="width:' + (r.n / reasons[0].n * 100).toFixed(1) + '%"></span></span></button>';
    }).join("") + "</div>" : empty("No opportunities lost " + name + "."));
    put("dash-reasons-foot", "Lost value: <strong>" + egp(value(now.lost)) + "</strong>");
    var sources = CRM.sources.map(function (s, i) { return { name: s, color: "chart-" + (i + 1), n: now.leads.reduce(function (t, l) { return t + (l.source === s ? l.count : 0); }, 0) }; });
    put("dash-sources-sub", many(sources.reduce(function (t, s) { return t + s.n; }, 0), "new lead") + " " + name);
    put("dash-sources", donut(sources, "leads", "No new leads " + name + "."));
  }

  /* ---- 5. Tables --------------------------------------------------------- */
  function cls(c, i, cols) { return ((i ? "" : "first ") + (i === cols.length - 1 ? "last " : "") + (c[1] || "")).trim(); }
  function table(cols, rows) {
    return '<table class="table table--wrap"><thead><tr>' + cols.map(function (c, i) { return '<th class="' + cls(c, i, cols) + '">' + c[0] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr" + (r.me ? ' class="is-me"' : "") + ">" + r.cells.map(function (c, i) { return '<td class="' + cls(cols[i], i, cols) + '">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
  }
  /* extra: [heading, function (deal)] adds a last column */
  function dealTable(list, extra, closed) {
    var cols = [["Opportunity"], ["Account"], ["Salesperson"], ["Stage"], [closed ? "Value" : "Expected revenue", "num"], [closed ? "Closed on" : "Expected closing", "nowrap"]];
    if (extra) cols.push([extra[0]]);
    return table(cols, list.map(function (d) {
      var cells = ['<a class="cell-title" href="opportunities.html#view/' + esc(encodeURIComponent(d.id)) + '">' + esc(d.name) + "</a>", esc(d.account), person(d.owner),
        '<span class="badge badge--stage-' + d.stage.toLowerCase() + '">' + d.stage + "</span>", egp(worth(d)), date(d.close)];
      if (extra) cells.push(extra[1](d));
      return { cells: cells };
    }));
  }
  function whyBadges(d) {
    return '<span class="dash-badges">' + (d.close < CRM.today ? '<span class="badge badge--danger">Past closing</span>' : "") + (d.next ? "" : '<span class="badge badge--warning">No next activity</span>') + "</span>";
  }
  function shownOf(list, key, limit, one, more) {
    if (!list.length) return "";
    return "<span>Showing " + Math.min(limit, list.length) + " of " + many(list.length, one, more) + "</span>" +
      (list.length > limit ? '<button class="link" type="button" data-list="' + key + '">Show all ' + num(list.length) + " " + icon("arrow-right") + "</button>" : "");
  }
  function drawTables() {
    var pill = $("dash-attention-count");
    pill.textContent = now.attention.length; pill.hidden = !now.attention.length;
    put("dash-attention-table", now.attention.length ? dealTable(now.attention.slice(0, 8), ["Reason", whyBadges]) : empty("Nothing needs attention: every open opportunity has a next activity and a closing date ahead."));
    put("dash-attention-foot", shownOf(now.attention, "attention", 8, "opportunity", "opportunities"));
    put("dash-opps-table", now.open.length ? dealTable(now.open.slice(0, 6), ["Probability<br>(Win Odds)", function (d) {
      return '<div class="meter-cell"><span class="meter' + (d.probability >= 70 ? " meter--success" : "") + '"><span class="meter__fill" style="width:' + d.probability + '%"></span></span><span class="meter-cell__value">' + d.probability + "%</span></div>";
    }]) : empty("No open opportunities."));
    put("dash-opps-foot", shownOf(now.open, "open", 6, "open opportunity", "open opportunities"));
  }
  /* One salesperson has nobody to be compared with, so the whole team is ranked */
  /* DASH-07: hidden for a salesperson; a team leader sees the team; the sales manager and administrator see the salespersons in the chosen scope */
  function drawLeaderboard() {
    if (R.isSalesperson) return;
    var one = now.people.length === 1 ? now.people[0] : null, people = R.isLeader ? peopleOf(MY_TEAM) : one ? peopleOf(one.team) : now.people, p = now.p, goals = !state.industry;
    var mine = inScope(people), won = CRM.deals.filter(mine).filter(function (d) { return d.stage === "Won" && ym(d) >= p.from && ym(d) <= p.to; });
    var rows = people.map(function (who) {
      var l = won.filter(function (d) { return d.owner === who.name; });
      return { who: who, n: l.length, v: value(l), goal: personTarget(who.name, p.year) / 12 * p.months };
    }).sort(function (a, b) { return b.v - a.v || a.who.name.localeCompare(b.who.name); });
    put("dash-leader-note", "Ranked by revenue won " + p.name + (one ? " · " + esc(one.team) + ", " + (one.name === ME ? "your row" : esc(one.name)) + " highlighted" : "") + (goals ? "" : " · targets are not set per industry"));
    var cols = [["Rank", "center"], ["Salesperson"], ["Sales team"], ["Deals won", "num"], ["Revenue won", "num"]];
    if (goals) cols.push(["Target achievement"]);
    put("dash-leader-table", table(cols, rows.map(function (r, i) {
      var reached = pct(r.v, r.goal), c = ['<span class="rank' + (r.v && i < 3 ? " rank--" + (i + 1) : "") + '">' + (i + 1) + "</span>", person(r.who.name), esc(r.who.team), r.n, egp(r.v)];
      if (goals) c.push('<div class="target-cell"><span class="meter' + (reached >= 100 ? " meter--success" : "") + '"><span class="meter__fill" style="width:' + Math.min(100, reached) + '%"></span></span><span class="target-cell__text"><strong>' + reached + "%</strong> of " + egp(r.goal) + "</span></div>");
      return { cells: c, me: r.who === one };
    })));
    put("dash-leader-total", "Total: <strong>" + num(won.length) + "</strong> " + (won.length === 1 ? "deal" : "deals") + " won · <strong>" + egp(value(won)) + "</strong>");
  }

  /* ---- 6. Activities ------------------------------------------------------ */
  function drawActivities() {
    var one = now.people.length === 1 ? now.people[0].name : "", mine = one === ME;
    put("dash-act-name", mine ? "My Activities" : "Activities");
    put("dash-act-note", "Open calls, meetings, emails and to-dos assigned to " + (mine ? "you" : esc(one) || "these salespersons"));
    $("dash-act-page").hidden = false; /* DASH-08: always links to Activities */
    ["overdue", "today", "upcoming"].forEach(function (kind) {
      var list = now[kind], shown = expanded[kind] ? list : list.slice(0, 6);
      document.querySelectorAll('[data-act-count="' + kind + '"]').forEach(function (e) { e.textContent = list.length; });
      put("act-" + kind, shown.map(function (a) {
        var t = ACT[a.type], url = esc("activities.html#view/" + encodeURIComponent(a.id));
        return '<li class="activity"><span class="activity__icon activity__icon--' + t[1] + '" title="' + esc(a.type) + '">' + icon(t[0], "icon--md") + '</span><div class="activity__main"><p class="activity__summary"><a href="' + url + '">' + esc(a.summary) + "</a></p>" +
          '<p class="activity__related"><a href="' + (a.kind === "lead" ? "leads" : "opportunities") + ".html#view/" + esc(UI.slug(a.related)) + '">' + esc(a.related) + "</a> · " + esc(a.account) + (one ? "" : " · " + esc(a.owner)) + "</p></div>" +
          '<span class="activity__due' + (kind === "upcoming" ? "" : " activity__due--" + kind) + '">' + icon("clock", "icon--xs") + (kind === "today" ? "Today" + (a.time ? ", " + esc(UI.hm(a.time)) : "") : date(a.due)) + "</span>" +
          '<a class="icon-btn icon-btn--row" href="' + url + '" title="View" aria-label="View">' + icon("eye", "icon--md") + "</a></li>";
      }).join("") + (list.length > shown.length ? '<li class="dash-more"><button class="link" type="button" data-expand="' + kind + '">Show all ' + list.length + "</button></li>" : "") ||
        "<li>" + empty({ overdue: "No overdue activities.", today: "Nothing due today.", upcoming: "No upcoming activities." }[kind]) + "</li>");
    });
  }

  /* ---- 7. The records behind a figure ------------------------------------- */
  var modal = $("dash-list"), opener = null;
  function openTab(id) { document.querySelector('.dash-tabs-card > .tabs [aria-controls="' + id + '"]').click(); }
  function openList(key) {
    if (key === "overdue") {
      openTab("dash-activities");
      document.querySelector('[aria-controls="act-overdue"]').click();
      document.querySelector(".dash-tabs-card").scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    var part = key.split(":"), p = now.p.name, closed = ["won", "lost", "closed", "reason", "month"].indexOf(part[0]) !== -1;
    var l = {
      open: function () { return ["Open opportunities", now.open]; },
      won: function () { return ["Won " + p, now.won]; },
      lost: function () { return ["Lost " + p, now.lost]; },
      closed: function () { return ["Closed " + p, now.closed]; },
      attention: function () { return ["Opportunities that need attention", now.attention]; },
      stage: function () { return ["Open opportunities in " + part[1], now.open.filter(stageIs(part[1]))]; },
      reason: function () { return ["Lost " + p + ": " + part[1], now.lost.filter(function (d) { return d.reason === part[1]; })]; },
      month: function () { return ["Won in " + MONTHS[Number(part[1].slice(5)) - 1] + " " + part[1].slice(0, 4), now.closedAll.filter(function (d) { return d.stage === "Won" && ym(d) === part[1]; }).sort(byValue)]; }
    }[part[0]]();
    var show = $("f-show"), who = state.person || (state.show === "my" ? ME : show.options[show.selectedIndex] ? show.options[show.selectedIndex].text : "");
    $("dash-list-title").textContent = l[0];
    $("dash-list-sub").textContent = [many(l[1].length, "opportunity", "opportunities"), egp(value(l[1])), who, state.industry || "All industries"].join(" · ");
    var extra = part[0] === "attention" ? ["Reason", whyBadges] : part[0] === "lost" || part[0] === "closed" ? ["Loss reason", function (d) { return esc(d.reason) || "—"; }] : null;
    put("dash-list-body", l[1].length ? dealTable(l[1], extra, closed) : empty("No opportunities."));
    modal.hidden = false;
    $("dash-list-body").scrollTop = 0;
    modal.querySelector("button[data-list-close]").focus();
  }
  function closeList() {
    if (modal.hidden) return;
    modal.hidden = true;
    if (opener && opener.isConnected && opener.focus) opener.focus();
  }

  /* ---- 8. Filters ----------------------------------------------------------- */
  function names(list) { return list.map(function (p) { return p.name; }); }
  function valid(s) {
    if (!PERIODS[s.period]) s.period = DEFAULTS.period;
    if (!peopleOf(s.show).length) s.show = DEFAULTS.show;
    if (s.show === "my" || names(peopleOf(s.show)).indexOf(s.person) === -1) s.person = "";
    if (CRM.industries.indexOf(s.industry) === -1) s.industry = "";
    if (!document.querySelector('.dash-tabs-card > .tabs [aria-controls="' + s.tab + '"]')) s.tab = DEFAULTS.tab;
    return s;
  }
  function read() {
    var s = Object.assign({}, DEFAULTS);
    new URLSearchParams(location.hash.slice(1)).forEach(function (v, k) { if (k in s) s[k] = v; });
    return valid(s);
  }
  function save() {
    var q = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) { if (state[k] !== DEFAULTS[k]) q.set(k, state[k]); });
    history.replaceState(null, "", "#" + q);
  }
  function draw() {
    $("f-period").value = state.period; $("f-show").value = state.show;
    UI.setCombo("person", state.person); UI.setCombo("industry", state.industry);
    $("combo-person").placeholder = state.show === "my" ? ME : R.isLeader && state.show !== "all" ? "All team members" : "All salespersons";
    $("dash-clear").hidden = ["period", "show", "person", "industry"].every(function (k) { return state[k] === DEFAULTS[k]; });
    select(); drawCards(); drawStages(); drawRevenue(); drawOutcomes(); drawTables(); drawLeaderboard(); drawActivities();
  }
  function change(part) { Object.assign(state, part); valid(state); expanded = {}; save(); draw(); }
  function combo(key, values, offers, changed) {
    var box = document.querySelector('[data-combobox="' + key + '"]');
    box.querySelector("[role=listbox]").insertAdjacentHTML("afterbegin", values.map(function (v, i) {
      return '<li role="option" id="combo-' + key + "-" + i + '" aria-selected="false" data-value="' + esc(v) + '">' + esc(v) + "</li>";
    }).join(""));
    UI.initCombo(box, offers, changed);
  }
  /* "My records" is one person already: there, picking a salesperson widens Show to all teams */
  combo("person", names(CRM.people).sort(), function () { return names(peopleOf(state.show === "my" ? (R.isLeader ? "team" : "all") : state.show)); },
    function (v) { change(v && state.show === "my" ? { person: v, show: R.isLeader ? "team" : "all" } : { person: v }); });
  combo("industry", CRM.industries, function () { return CRM.industries; }, function (v) { change({ industry: v }); });
  $("f-period").addEventListener("change", function () { change({ period: this.value }); });
  $("f-show").addEventListener("change", function () { change({ show: this.value }); });
  $("dash-clear").addEventListener("click", function () { change({ period: DEFAULTS.period, show: DEFAULTS.show, person: "", industry: "" }); });
  document.querySelectorAll(".dash-tabs-card > .tabs .tab").forEach(function (t) {
    t.addEventListener("click", function () { state.tab = t.getAttribute("aria-controls"); save(); });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-list]"), x = e.target.closest("[data-expand]");
    if (b) { opener = b; openList(b.getAttribute("data-list")); }
    if (x) { expanded[x.getAttribute("data-expand")] = true; drawActivities(); }
    if (e.target.closest("[data-list-close]")) closeList();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeList(); });
  window.addEventListener("hashchange", function () { state = read(); draw(); openTab(state.tab); });

  /* DASH-03: the Show list per role; a salesperson has no Show and no Salesperson filter */
  (function () {
    var sel = $("f-show");
    if (R.isSalesperson) { sel.closest("[data-show-field]").hidden = true; document.querySelector('[data-combobox="person"]').closest(".filter-field").hidden = true; }
    else if (R.isLeader) sel.innerHTML = '<option value="my">My records</option><option value="team">My team</option>';
    else sel.innerHTML = '<option value="all">All teams</option><optgroup label="One team">' + TEAMS.map(function (t) { return "<option>" + t + "</option>"; }).join("") + "</optgroup>";
    if (R.isSalesperson) { var t = document.querySelector("[data-leaderboard-tab]"); t.hidden = true; document.getElementById("dash-leaderboard").hidden = true; }
    var h = new Date(2026, 11, 15, 9, 12).getHours();
    $("dash-greeting").textContent = (h < 12 ? "Good morning, " : h < 18 ? "Good afternoon, " : "Good evening, ") + ME.split(" ")[0] + " · Tuesday, 15 December 2026";
  })();

  state = read(); draw(); openTab(state.tab);
})();
