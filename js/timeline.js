// =====================================================================
// timeline.js - week-by-week grid: one row per team, one column per week
// =====================================================================

function mondayOf(d) {
  var day = (d.getDay() + 6) % 7;            // Monday = 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
}
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }

function drawGrid() {
  var dated = [], undated = [], i;
  for (i = 0; i < tasks.length; i++) (tasks[i].dateObj ? dated : undated).push(tasks[i]);
  var box = document.getElementById("grid");
  if (!dated.length) { box.innerHTML = '<p class="empty" style="padding:16px">No dated tasks yet.</p>'; drawUndated(undated); return; }

  // weeks from the earliest task to the latest of (last task, phase targets, today)
  var first = dated[0].dateObj, last = dated[0].dateObj;
  for (i = 0; i < dated.length; i++) {
    if (dated[i].dateObj < first) first = dated[i].dateObj;
    if (dated[i].dateObj > last) last = dated[i].dateObj;
  }
  for (i = 0; i < phases.length; i++) { var pd = toDate(phases[i].date); if (pd && pd > last) last = pd; }
  if (today > last) last = today;
  var weeks = [], w = mondayOf(first);
  while (w <= last && weeks.length < 60) { weeks.push(w); w = addDays(w, 7); }
  var thisWeek = mondayOf(today).getTime();

  // phase / epic targets, shown as flags in the week header
  var flags = {};
  function addFlag(dateText, label) {
    var d = toDate(dateText);
    if (!d) return;
    var k = mondayOf(d).getTime();
    flags[k] = (flags[k] ? flags[k] + " · " : "") + label;
  }
  for (i = 0; i < phases.length; i++) addFlag(phases[i].date, phases[i].id + " target");
  for (i = 0; i < epics.length; i++) addFlag(epics[i].date, epics[i].id + " target");

  var cols = "var(--tc) repeat(" + weeks.length + ", minmax(150px, 1fr))";
  var html = '<div class="wgrid" style="grid-template-columns:' + cols + ';min-width:calc(var(--tc) + ' + (weeks.length * 150) + 'px)">';
  html += '<div class="wh corner">Team</div>';
  for (i = 0; i < weeks.length; i++) {
    var end = addDays(weeks[i], 6), now = weeks[i].getTime() === thisWeek;
    html += '<div class="wh' + (now ? ' now' : '') + '"><b>Week ' + (i + 1) + '</b><span>' + shortDate(weeks[i]) + ' - ' + shortDate(end) + '</span>' +
      (flags[weeks[i].getTime()] ? '<em>' + esc(flags[weeks[i].getTime()]) + '</em>' : '') + (now ? '<em class="nowtag">This week</em>' : '') + '</div>';
  }
  for (var t = 0; t < ALL_TEAMS.length; t++) {
    var list = tasksForTeam(ALL_TEAMS[t]);
    html += '<div class="wrow"><b>' + esc(ALL_TEAMS[t]) + '</b><span>' + list.length + (list.length === 1 ? ' task' : ' tasks') + '</span></div>';
    for (i = 0; i < weeks.length; i++) {
      var from = weeks[i], to = addDays(weeks[i], 7), cell = "";
      for (var k = 0; k < list.length; k++) {
        var d = list[k].dateObj;
        if (d && d >= from && d < to) {
          cell += '<button class="wtask" data-task="' + esc(list[k].id) + '" style="--c:' + colourFor(list[k].status) + '">' +
            '<span class="wt-top"><b>' + esc(list[k].id) + '</b><span class="nowrap">' + esc(shortDate(d)) + '</span></span>' +
            esc(list[k].title) + '<span class="wt-st">' + esc(list[k].status) + (isPastDue(list[k]) ? ' · past due' : '') + '</span></button>';
        }
      }
      html += '<div class="wc' + (weeks[i].getTime() === thisWeek ? ' now' : '') + (list.length ? '' : ' quiet') + '">' + cell + '</div>';
    }
  }
  html += '</div>';
  box.innerHTML = html;
  drawUndated(undated);
}

function drawUndated(list) {
  var box = document.getElementById("undated");
  if (!list.length) { box.innerHTML = ""; return; }
  var chips = "";
  for (var i = 0; i < list.length; i++) {
    chips += '<button class="chip" data-task="' + esc(list[i].id) + '"><span class="dot" style="background:' + colourFor(list[i].status) + '"></span>' +
      esc(list[i].id) + ' · ' + esc(list[i].title) + ' <span class="muted">(' + esc(list[i].teamList.join(", ") || "no team") + ')</span></button>';
  }
  box.innerHTML = '<div class="sechead"><h2>No date yet</h2></div><div class="panel" style="padding:16px"><p class="muted" style="margin:0 0 10px;font-size:14px">These tasks do not have an expected date yet, so they are not on the grid.</p><div class="chips">' + chips + '</div></div>';
}

startPage(function () {
  document.getElementById("legend").innerHTML = statusLegend() + '<span><span class="dot" style="border:2px solid var(--coral);background:transparent"></span>This week</span>';
  drawGrid();
});
