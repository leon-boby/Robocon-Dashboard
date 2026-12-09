// =====================================================================
// common.js - helpers, theme switch, task pop-out and full view
// (used by every page)
// =====================================================================

var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var AV_COLOURS = ["#ff6b4a", "#14b8a6", "#3b82f6", "#f59e0b", "#8b5cf6", "#ec4899"];
var TEAM_COLOURS = { "Design": "#2563eb", "Electrical": "#f59e0b", "ML and CV": "#14b8a6", "Algos": "#8b5cf6", "Spons": "#ec4899" };

// ---------- small helpers ----------
function esc(text) {
  return String(text == null ? "" : text).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function niceDate(d) { return d ? d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3) + " " + d.getFullYear() : "No date yet"; }
function shortDate(d) { return d ? d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3) : "-"; }
function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
function colourFor(status) { return STATUS_COLOURS[status] || "#64748b"; }
function teamColour(team) { return TEAM_COLOURS[team] || "#64748b"; }
function isPastDue(t) { return t.dateObj && t.dateObj < today && t.status !== "Done" && t.status !== "Overdue"; }
function isLate(t) { return t.status === "Overdue" || isPastDue(t); }
function percent(list) {
  if (list.length === 0) return 0;
  var done = 0;
  for (var i = 0; i < list.length; i++) if (list[i].status === "Done") done++;
  return Math.round(done * 100 / list.length);
}
function countStatus(list, status) {
  var n = 0;
  for (var i = 0; i < list.length; i++) if (list[i].status === status) n++;
  return n;
}
function initials(name) {
  var p = String(name).trim().split(/\s+/);
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
function avatarColour(name) {
  var sum = 0;
  for (var i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AV_COLOURS[sum % AV_COLOURS.length];
}
function findTask(id) {
  for (var i = 0; i < tasks.length; i++) if (tasks[i].id === id) return tasks[i];
  return null;
}
function tasksIn(field, value) {
  var list = [];
  for (var i = 0; i < tasks.length; i++) if (tasks[i][field] === value) list.push(tasks[i]);
  return list;
}
function tasksForTeam(team) {
  var list = [];
  for (var i = 0; i < tasks.length; i++) if (tasks[i].teamList.indexOf(team) >= 0) list.push(tasks[i]);
  return list;
}
function roleOf(name) {
  for (var i = 0; i < members.length; i++) if (members[i].name === name) return members[i].role;
  return "";
}
function blockers(t) {                       // dependencies that are not Done yet
  var out = [], deps = splitList(t.deps);
  for (var i = 0; i < deps.length; i++) {
    var d = findTask(deps[i]);
    if (!d || d.status !== "Done") out.push(deps[i]);
  }
  return out;
}
function bullets(text) {                     // "• a\n• b" -> <ul>
  var lines = String(text || "").split("\n"), html = "";
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i].replace(/^\s*[•\-]\s*/, "").trim();
    if (l !== "") html += "<li>" + esc(l) + "</li>";
  }
  return html ? "<ul>" + html + "</ul>" : "<p class='muted'>Not filled in yet.</p>";
}
function statusPill(t) {
  return '<span class="pill" style="background:' + colourFor(t.status) + '">' + esc(t.status) + '</span>' +
    (isPastDue(t) ? '<span class="late">Past due</span>' : '');
}
function sortByDate(list) {
  list.sort(function (a, b) {
    if (!a.dateObj && !b.dateObj) return 0;
    if (!a.dateObj) return 1;
    if (!b.dateObj) return -1;
    return a.dateObj - b.dateObj;
  });
  return list;
}
function statusLegend() {
  var h = "";
  for (var s in STATUS_COLOURS) h += '<span><span class="dot" style="background:' + STATUS_COLOURS[s] + '"></span>' + esc(s) + '</span>';
  return h;
}

// ---------- light / dark switch ----------
function savedTheme() { try { return localStorage.getItem("robocon-theme"); } catch (e) { return null; } }
function applyTheme(mode) {
  if (mode) document.documentElement.setAttribute("data-theme", mode);
  var btn = document.getElementById("themeBtn");
  if (!btn) return;
  var dark = document.documentElement.getAttribute("data-theme") === "dark" ||
    (!document.documentElement.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
  btn.innerHTML = dark
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
}
applyTheme(savedTheme());

// ---------- task pop-out ----------
var pop, popAnchor = null, popPinned = false, popTaskId = null, hideTimer = null, showTimer = null;
var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function popHtml(t) {
  var owners = splitList(t.owner), leaders = "", i;
  for (i = 0; i < owners.length; i++) {
    var role = roleOf(owners[i]);
    leaders += '<div class="leader"><span class="av" style="background:' + avatarColour(owners[i]) + '">' + esc(initials(owners[i])) + '</span>' +
      esc(owners[i]) + (role ? '<span class="role ' + esc(role) + '">' + esc(role) + '</span>' : '') + '</div>';
  }
  var deps = splitList(t.deps), depHtml = "";
  for (i = 0; i < deps.length; i++) {
    var d = findTask(deps[i]);
    depHtml += '<button class="dep" data-task="' + esc(deps[i]) + '"><b>' + esc(deps[i]) + '</b>' + (d ? esc(d.title) : "") +
      (d ? '<span class="pill" style="background:' + colourFor(d.status) + '">' + esc(d.status) + '</span>' : '') + '</button>';
  }
  var b = blockers(t), readyHtml = "";
  if (t.status !== "Done") {
    readyHtml = b.length ? '<div class="ready wait">Waiting on ' + esc(b.join(", ")) + ' to be done first</div>'
      : '<div class="ready ok">All dependencies done: ready to work on</div>';
  }
  var people = splitList(t.people), teams = splitList(t.teams), ep = null;
  for (i = 0; i < epics.length; i++) if (epics[i].id === t.epic) ep = epics[i];
  return '<button class="pop-x" id="popX" aria-label="Close">✕</button>' +
    '<div class="pop-head">' + statusPill(t) +
    '<h4>' + esc(t.id) + ' · ' + esc(t.title) + '</h4>' +
    '<div class="meta"><span>Due <b>' + esc(niceDate(t.dateObj)) + '</b></span><span>' + esc(t.phase) + ' · ' + esc(t.epic + (ep ? " " + ep.title : "")) + '</span></div></div>' +
    '<div class="pop-body">' +
    '<h5>Leaders (task owners)</h5>' + (leaders || '<p class="muted">No owner set.</p>') +
    '<h5>Task dependencies</h5>' + (depHtml || '<p class="muted">None, this task can start right away.</p>') + readyHtml +
    '<h5>Assigned teams</h5><p>' + (teams.length ? esc(teams.join(", ")) : '<span class="muted">None</span>') + '</p>' +
    '<h5>Assigned people</h5><p>' + (people.length ? esc(people.join(", ")) : '<span class="muted">Not assigned yet</span>') + '</p>' +
    '<h5>Task description</h5>' + bullets(t.desc) +
    '<h5>Definition of done</h5>' + bullets(t.done) + '</div>' +
    '<div class="pop-foot"><span>' + (popPinned ? "Click outside or press Esc to close" : "Click the task to keep this open") + '</span>' +
    '<button id="popFull" data-full="' + esc(t.id) + '">Full view</button></div>';
}
function placePop() {
  if (!popAnchor || !pop.classList.contains("show")) return;
  if (!document.body.contains(popAnchor)) { hidePop(); return; }      // the task was redrawn
  var r = popAnchor.getBoundingClientRect();
  var gap = 10, edge = 8, vw = window.innerWidth, vh = window.innerHeight;
  pop.style.maxHeight = "";
  var w = pop.offsetWidth, h = pop.offsetHeight;
  var below = vh - r.bottom - gap - edge, above = r.top - gap - edge;
  var top, left = r.left;
  if (h <= below) top = r.bottom + gap;
  else if (h <= above) top = r.top - gap - h;
  else if (Math.max(below, above) >= 240) {
    pop.style.maxHeight = Math.max(below, above) + "px";
    h = pop.offsetHeight;
    top = below >= above ? r.bottom + gap : r.top - gap - h;
  } else {
    var right = vw - r.right - gap - edge, leftRoom = r.left - gap - edge;
    pop.style.maxHeight = (vh - 2 * edge) + "px";
    h = pop.offsetHeight;
    top = Math.min(Math.max(edge, r.top + r.height / 2 - h / 2), vh - h - edge);
    if (right >= w) left = r.right + gap;
    else if (leftRoom >= w) left = r.left - gap - w;
    else top = Math.max(edge, vh - h - edge);
  }
  if (left + w > vw - edge) left = vw - w - edge;
  if (left < edge) left = edge;
  pop.style.top = top + "px";
  pop.style.left = left + "px";
}
function showPop(id, anchor, pin) {
  var t = findTask(id);
  if (!t) return;
  clearTimeout(hideTimer);
  popTaskId = id; popAnchor = anchor; popPinned = pin;
  pop.classList.toggle("pinned", pin);
  pop.innerHTML = popHtml(t);
  pop.classList.add("show");
  pop.scrollTop = 0;
  placePop();
}
function hidePop() {
  clearTimeout(showTimer);
  pop.classList.remove("show", "pinned");
  popPinned = false; popAnchor = null; popTaskId = null;
}

// ---------- full task view ----------
var lastFocus = null;
function openTask(id) {
  var t = findTask(id);
  if (!t) return;
  var deps = splitList(t.deps), depHtml = "", i;
  for (i = 0; i < deps.length; i++) {
    var dt = findTask(deps[i]);
    depHtml += '<button class="chip" data-task="' + esc(deps[i]) + '">' +
      (dt ? '<span class="dot" style="background:' + colourFor(dt.status) + '"></span>' + esc(dt.id + " · " + dt.title + " (" + dt.status + ")") : esc(deps[i])) + '</button>';
  }
  function chipList(text, empty) {
    var items = splitList(text), h = "";
    for (var j = 0; j < items.length; j++) h += '<span class="chip">' + esc(items[j]) + '</span>';
    return h ? '<div class="chips">' + h + '</div>' : '<p class="muted">' + empty + '</p>';
  }
  var ep = null;
  for (i = 0; i < epics.length; i++) if (epics[i].id === t.epic) ep = epics[i];
  document.getElementById("modal").innerHTML =
    '<div class="m-head"><button class="m-x" id="closeM" aria-label="Close">✕</button>' + statusPill(t) +
    '<h3 id="mTitle">' + esc(t.id) + ' · ' + esc(t.title) + '</h3>' +
    '<div class="meta"><span>Owner <b>' + esc(t.owner) + '</b></span><span>Expected <b>' + esc(niceDate(t.dateObj)) + '</b></span>' +
    '<span>Phase <b>' + esc(t.phase) + '</b></span><span>Epic <b>' + esc(t.epic + (ep ? " · " + ep.title : "")) + '</b></span></div></div>' +
    '<div class="m-body">' +
    '<h4>Task dependencies</h4>' + (depHtml ? '<div class="chips">' + depHtml + '</div>' : '<p class="muted">None, this task can start right away.</p>') +
    '<h4>Assigned people</h4>' + chipList(t.people, "Not assigned yet.") +
    '<h4>Assigned teams</h4>' + chipList(t.teams, "No team assigned.") +
    '<h4>Task description</h4>' + bullets(t.desc) +
    '<h4>Definition of done</h4>' + bullets(t.done) + '</div>';
  var shade = document.getElementById("shade");
  if (!shade.classList.contains("open")) lastFocus = document.activeElement;
  shade.classList.add("open");
  document.getElementById("closeM").focus();
}
function closeTask() {
  document.getElementById("shade").classList.remove("open");
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

// ---------- events shared by every page ----------
function wireTaskEvents() {
  document.addEventListener("click", function (e) {
    if (e.target.closest("#shade")) {
      var inModal = e.target.closest("#modal [data-task]");
      if (inModal) { openTask(inModal.getAttribute("data-task")); return; }
      if (e.target.id === "shade" || e.target.closest("#closeM")) closeTask();
      return;
    }
    if (e.target.closest("#pop")) {
      if (e.target.closest("#popX")) { hidePop(); return; }
      var full = e.target.closest("#popFull");
      if (full) { var fid = full.getAttribute("data-full"); hidePop(); openTask(fid); return; }
      var dep = e.target.closest("[data-task]");
      if (dep) showPop(dep.getAttribute("data-task"), popAnchor, true);
      return;
    }
    var el = e.target.closest("[data-task]");
    if (el) {
      if (popPinned && popAnchor === el && popTaskId === el.getAttribute("data-task")) { hidePop(); return; }
      clearTimeout(showTimer);
      showPop(el.getAttribute("data-task"), el, true);
      return;
    }
    if (popPinned) hidePop();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (document.getElementById("shade").classList.contains("open")) closeTask();
      else hidePop();
    }
    if (e.key === "Enter" && e.target.matches("[data-task]:not(button)")) showPop(e.target.getAttribute("data-task"), e.target, true);
  });
  document.addEventListener("mouseover", function (e) {
    if (!canHover || popPinned) return;
    var el = e.target.closest("[data-task]");
    if (!el || el.closest("#pop") || el.closest("#shade")) return;
    clearTimeout(hideTimer); clearTimeout(showTimer);
    showTimer = setTimeout(function () { showPop(el.getAttribute("data-task"), el, false); }, 160);
  });
  document.addEventListener("mouseout", function (e) {
    if (!canHover || popPinned) return;
    var el = e.target.closest("[data-task]");
    if (!el || el.closest("#pop")) return;
    clearTimeout(showTimer);
    hideTimer = setTimeout(hidePop, 220);
  });
  pop.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
  pop.addEventListener("mouseleave", function () { if (!popPinned) hideTimer = setTimeout(hidePop, 220); });
  window.addEventListener("scroll", placePop, { passive: true });
  window.addEventListener("resize", placePop);
}

// ---------- notice when the live data could not load ----------
// Some browsers (Incognito/private windows, in-app browsers like WhatsApp's, many phones)
// block what the live data needs. Tell the person instead of quietly showing old data.
function showBrowserNotice() {
  var wrap = document.querySelector(".wrap");
  if (!wrap || document.getElementById("liveNotice")) return;
  var box = document.createElement("div");
  box.className = "notice";
  box.id = "liveNotice";
  box.setAttribute("role", "alert");
  box.innerHTML =
    '<div class="notice-text"><b>The latest data could not load in this browser.</b> ' +
    'You are seeing an older saved copy, so some statuses may be out of date.<br>' +
    '<span class="muted">This happens in Incognito/private windows, in-app browsers (like the one inside WhatsApp) and on some phones. ' +
    'For the latest data, open this page in Google Chrome on a laptop, in a normal window.</span></div>' +
    '<div class="notice-btns"><button class="btn hot" id="noticeRetry">Try again</button>' +
    '<button class="btn" id="noticeClose" aria-label="Hide this message">Hide</button></div>';
  wrap.insertBefore(box, wrap.firstChild);
  document.getElementById("noticeRetry").addEventListener("click", function () { location.reload(); });
  document.getElementById("noticeClose").addEventListener("click", function () { box.parentNode.removeChild(box); });
}

// ---------- starting a page ----------
// Every page calls startPage(drawFunction) at the end of its own script.
function startPage(draw) {
  // pop-out and full view boxes
  var holder = document.createElement("div");
  holder.innerHTML = '<div class="pop" id="pop" role="dialog" aria-label="Task summary"></div>' +
    '<div class="shade" id="shade"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle" id="modal"></div></div>';
  while (holder.firstChild) document.body.appendChild(holder.firstChild);
  pop = document.getElementById("pop");
  wireTaskEvents();

  // light / dark button
  var themeBtn = document.getElementById("themeBtn");
  if (themeBtn) {
    applyTheme(null);
    themeBtn.addEventListener("click", function () {
      var dark = document.documentElement.getAttribute("data-theme") === "dark" ||
        (!document.documentElement.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
      var next = dark ? "light" : "dark";
      try { localStorage.setItem("robocon-theme", next); } catch (e) { /* storage not available */ }
      applyTheme(next);
      if (window.onThemeChange) window.onThemeChange();
    });
  }
  // on narrow screens, scroll the nav bar so the current page's link is visible
  var nav = document.querySelector(".navpill"), on = document.querySelector(".navpill a.on");
  if (nav && on && nav.scrollWidth > nav.clientWidth) {
    nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  }
  var refresh = document.getElementById("refreshBtn");
  if (refresh) refresh.addEventListener("click", function () { location.reload(); });

  var slowNote = setTimeout(function () {                // Apps Script can take a few seconds to wake up
    var msg = document.querySelector(".ld-msg");
    if (msg) msg.textContent = "Fetching the latest data… this can take a few seconds.";
  }, 4000);
  loadData().then(function () {
    clearTimeout(slowNote);
    prepareData();
    var stamp = document.getElementById("stamp");
    if (stamp) {
      if (loadProblem) {
        stamp.textContent = "saved copy (live data could not load)";
        stamp.style.color = "var(--late)";
      } else {
        stamp.textContent = niceDate(loadedAt) + ", " + loadedAt.toLocaleTimeString();
      }
    }
    if (loadProblem) showBrowserNotice();
    try { draw(); }
    catch (err) {
      if (window.console) console.error(err);
      var main = document.querySelector("main");
      if (main) main.innerHTML = '<div class="panel" style="padding:24px"><h3>Something went wrong while drawing this page.</h3><p class="muted">Press F12 and open the Console tab to see the error.</p></div>';
    }
    if (window.loaderDone) loaderDone();
  });

  // leaving for another dashboard page: show the battery straight away
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href$='.html']");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank" || !window.loaderStartAgain) return;
    e.preventDefault();
    loaderStartAgain();
    var href = a.getAttribute("href");
    requestAnimationFrame(function () { setTimeout(function () { location.href = href; }, 0); });
  });
}
