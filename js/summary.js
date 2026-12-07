// =====================================================================
// summary.js - phases & epics, team end dates, team progress lanes
// =====================================================================

function phaseState(p, due) {
  if (p === 100) return { word: "Completed", colour: "#16a34a" };
  if (!due) return { word: "No target date", colour: "#64748b" };
  var d = daysBetween(today, due);
  if (d < 0) return { word: "Passed · " + (-d) + " days ago", colour: "#e11d48" };
  if (d === 0) return { word: "Due today", colour: "#f59e0b" };
  return { word: "Upcoming · " + d + " days left", colour: "#2563eb" };
}

function currentId(list, field) {          // first phase/epic that still has unfinished tasks
  for (var i = 0; i < list.length; i++) {
    var ts = tasksIn(field, list[i].id);
    if (ts.length && percent(ts) < 100) return list[i].id;
  }
  return null;
}
function drawPhases() {
  var html = "", curPhase = currentId(phases, "phase"), curEpic = currentId(epics, "epic");
  for (var i = 0; i < phases.length; i++) {
    var ph = phases[i], list = tasksIn("phase", ph.id), p = percent(list), due = toDate(ph.date);
    var st = phaseState(p, due);
    var epicHtml = "";
    for (var e = 0; e < epics.length; e++) {
      var ep = epics[e], eps = [];
      for (var k = 0; k < list.length; k++) if (list[k].epic === ep.id) eps.push(list[k]);
      if (!eps.length) continue;
      var chips = "";
      sortByDate(eps);
      for (k = 0; k < eps.length; k++) {
        chips += '<button class="chip" data-task="' + esc(eps[k].id) + '"><span class="dot" style="background:' + colourFor(eps[k].status) + '"></span>' +
          esc(eps[k].id) + ' · ' + esc(eps[k].title) + '</button>';
      }
      var epDue = toDate(ep.date), ep_p = percent(eps), epSt = phaseState(ep_p, epDue);
      epicHtml += '<div class="epic"><div class="epic-top"><span><span class="muted">Epic ' + esc(ep.id) + '</span> · ' + esc(ep.title) + (ep.id === curEpic ? '<span class="curtag">Current epic</span>' : '') + '</span>' +
        '<span>' + ep_p + '% · target ' + esc(niceDate(epDue)) + ' · <span style="color:' + epSt.colour + '">' + esc(epSt.word) + '</span></span></div>' +
        '<div class="bar"><i style="width:' + ep_p + '%"></i></div><div class="chips" style="margin-top:10px">' + chips + '</div></div>';
    }
    html += '<article class="panel milestone' + (ph.id === curPhase ? ' current' : '') + '"><div class="ms-top"><div><span class="ms-kind">Phase ' + esc(ph.id) + '</span>' +
      '<h3>' + esc(ph.title) + (ph.id === curPhase ? '<span class="curtag">Current phase</span>' : '') + '</h3><span class="muted ms-date">Target date: <b>' + esc(niceDate(due)) + '</b></span></div>' +
      '<span class="pill ms-pill" style="background:' + st.colour + '">' + esc(st.word) + '</span></div>' +
      '<div class="bar big"><i style="width:' + p + '%"></i></div>' +
      '<div class="muted" style="font-size:14px">' + p + '% complete · ' + countStatus(list, "Done") + ' of ' + list.length + ' tasks done</div>' +
      '<div class="epics">' + (epicHtml || '<p class="empty">No tasks linked to this phase yet.</p>') + '</div></article>';
  }
  document.getElementById("phaseList").innerHTML = html || '<p class="empty">No phases yet.</p>';
}

function drawEndDates() {
  var rows = "";
  for (var i = 0; i < ALL_TEAMS.length; i++) {
    var list = tasksForTeam(ALL_TEAMS[i]), last = null, undated = 0;
    for (var k = 0; k < list.length; k++) {
      if (!list[k].dateObj) { undated++; continue; }
      if (!last || list[k].dateObj > last) last = list[k].dateObj;
    }
    var p = percent(list), remain;
    if (!list.length) remain = '<span class="muted">No tasks yet</span>';
    else if (p === 100) remain = '<span class="pill" style="background:#16a34a">Completed</span>';
    else if (!last) remain = '<span class="muted">No dates yet</span>';
    else {
      var d = daysBetween(today, last);
      remain = d < 0 ? '<span class="pill" style="background:#e11d48">' + (-d) + ' days late</span>'
        : '<span class="pill" style="background:#2563eb">' + d + ' days left</span>';
    }
    rows += '<tr><td data-l="Team"><span class="dot" style="background:' + teamColour(ALL_TEAMS[i]) + '"></span> <b>' + esc(ALL_TEAMS[i]) + '</b></td>' +
      '<td data-l="Tasks" class="num">' + list.length + (undated ? ' <span class="muted">(' + undated + ' undated)</span>' : '') + '</td>' +
      '<td data-l="Done" class="num">' + (list.length ? p + '%' : '-') + '</td>' +
      '<td data-l="Target end date" class="nowrap">' + (last ? esc(niceDate(last)) : '-') + '</td>' +
      '<td data-l="Remaining">' + remain + '</td></tr>';
  }
  document.getElementById("endRows").innerHTML = rows;
}

function drawLanes() {
  var start = null, end = new Date(today), i;
  for (i = 0; i < tasks.length; i++) {
    var d = tasks[i].dateObj;
    if (!d) continue;
    if (!start || d < start) start = d;
    if (d > end) end = d;
  }
  for (i = 0; i < phases.length; i++) { var pd = toDate(phases[i].date); if (pd && pd > end) end = pd; }
  var box = document.getElementById("lanes");
  if (!start) { box.innerHTML = '<p class="empty">No dated tasks yet.</p>'; return; }
  start = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 3);
  end = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 3);
  var span = end - start;
  function pos(date) { return ((date - start) / span * 100).toFixed(2) + "%"; }
  var html = "";
  for (var t = 0; t < ALL_TEAMS.length; t++) {
    var list = tasksForTeam(ALL_TEAMS[t]), pins = "", undated = 0;
    for (i = 0; i < list.length; i++) {
      if (!list[i].dateObj) { undated++; continue; }
      pins += '<button class="pin" data-task="' + esc(list[i].id) + '" style="left:' + pos(list[i].dateObj) + ';background:' + colourFor(list[i].status) + '" aria-label="' + esc(list[i].id + " " + list[i].title) + '"></button>';
    }
    var sub = list.length ? countStatus(list, "Done") + " of " + list.length + " done" + (undated ? " · " + undated + " undated" : "") : "No tasks yet";
    html += '<div class="lane"><div class="lane-name">' + esc(ALL_TEAMS[t]) + '<small>' + sub + '</small></div>' +
      '<div class="trackline"><span class="todayline" style="left:' + pos(today) + '"></span>' + pins + '</div>' +
      '<div class="pct">' + (list.length ? percent(list) + "%" : "-") + '</div></div>';
  }
  html += '<div class="axis"><span></span><div><span>' + niceDate(start) + '</span><span>' + niceDate(end) + '</span></div><span></span></div>' +
    '<div class="legend" style="margin-top:12px">' + statusLegend() + '<span><span class="dot" style="background:var(--coral);border-radius:2px;width:3px;height:14px"></span>Today</span></div>';
  box.innerHTML = html;
}

startPage(function () { drawPhases(); drawEndDates(); drawLanes(); });
