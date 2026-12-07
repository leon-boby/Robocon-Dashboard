// =====================================================================
// calendar.js - month calendar + task list (with dependencies)
// =====================================================================

var shown = new Date(today.getFullYear(), today.getMonth(), 1);

function filteredTasks() {
  var q = document.getElementById("taskSearch").value.trim().toLowerCase();
  var st = document.getElementById("statusFilter").value;
  var tm = document.getElementById("teamFilter").value;
  var list = [];
  for (var i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    var text = (t.id + " " + t.title + " " + t.owner + " " + t.desc).toLowerCase();
    if (q && text.indexOf(q) < 0) continue;
    if (st && t.status !== st) continue;
    if (tm && t.teamList.indexOf(tm) < 0) continue;
    list.push(t);
  }
  return list;
}
function depCell(t) {
  var deps = splitList(t.deps);
  if (!deps.length) return '<span class="muted">None</span>';
  var b = blockers(t);
  return '<b class="nowrap">' + esc(deps.join(", ")) + '</b>' +
    (b.length ? '<span class="blk">Waiting on ' + esc(b.join(", ")) + '</span>' : '<span class="okd">All done</span>');
}

function drawCalendar() {
  var list = filteredTasks(), i;
  document.getElementById("monthName").textContent = MONTHS[shown.getMonth()] + " " + shown.getFullYear();
  var first = new Date(shown.getFullYear(), shown.getMonth(), 1);
  var offset = (first.getDay() + 6) % 7;
  var cursor = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  var html = "";
  for (var cell = 0; cell < 42; cell++) {
    var evs = "";
    for (i = 0; i < list.length; i++) {
      var d = list[i].dateObj;
      if (d && d.getTime() === cursor.getTime()) {
        evs += '<button class="ev" data-task="' + esc(list[i].id) + '" style="background:' + colourFor(list[i].status) + '" aria-label="' +
          esc(list[i].id + " " + list[i].title) + '">' + esc(list[i].id + " " + list[i].title) + '</button>';
      }
    }
    var cls = "day" + (cursor.getMonth() !== shown.getMonth() ? " out" : "") + (cursor.getTime() === today.getTime() ? " now" : "");
    html += '<div class="' + cls + '"><span class="n">' + cursor.getDate() + '</span>' + evs + '</div>';
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    if (cell === 34 && cursor.getMonth() !== shown.getMonth()) break;
  }
  document.getElementById("days").innerHTML = html;

  sortByDate(list);
  var rows = "";
  for (i = 0; i < list.length; i++) {
    var t = list[i];
    rows += '<tr data-task="' + esc(t.id) + '" tabindex="0"><td data-l="Task"><b>' + esc(t.id) + '</b> · ' + esc(t.title) + '</td>' +
      '<td data-l="Owner">' + esc(t.owner) + '</td>' +
      '<td data-l="Status">' + statusPill(t) + '</td>' +
      '<td data-l="Expected date" class="nowrap">' + esc(niceDate(t.dateObj)) + '</td>' +
      '<td data-l="Description"><span class="desc">' + esc(String(t.desc || "").replace(/•/g, "").replace(/\s*\n\s*/g, " ").trim()) + '</span></td>' +
      '<td data-l="Dependencies">' + depCell(t) + '</td>' +
      '<td data-l="Teams">' + esc(t.teamList.join(", ")) + '</td></tr>';
  }
  document.getElementById("taskRows").innerHTML = rows || '<tr><td colspan="7" class="empty">No tasks match.</td></tr>';
}

function fillFilters() {
  var sel = document.getElementById("statusFilter"), s, o;
  for (s in STATUS_COLOURS) { o = document.createElement("option"); o.textContent = s; sel.appendChild(o); }
  var tsel = document.getElementById("teamFilter");
  for (var i = 0; i < ALL_TEAMS.length; i++) { o = document.createElement("option"); o.textContent = ALL_TEAMS[i]; tsel.appendChild(o); }
  document.getElementById("legend").innerHTML = statusLegend();
}

document.getElementById("prevM").addEventListener("click", function () { shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1); drawCalendar(); });
document.getElementById("nextM").addEventListener("click", function () { shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1); drawCalendar(); });
document.getElementById("todayM").addEventListener("click", function () { shown = new Date(today.getFullYear(), today.getMonth(), 1); drawCalendar(); });
document.getElementById("taskSearch").addEventListener("input", drawCalendar);
document.getElementById("statusFilter").addEventListener("change", drawCalendar);
document.getElementById("teamFilter").addEventListener("change", drawCalendar);

startPage(function () {
  fillFilters();
  // open on the month of the most urgent unfinished task, or this month
  var open = null;
  for (var i = 0; i < tasks.length; i++) {
    if (tasks[i].status !== "Done" && tasks[i].dateObj && (!open || tasks[i].dateObj < open)) open = tasks[i].dateObj;
  }
  if (open) shown = new Date(open.getFullYear(), open.getMonth(), 1);
  drawCalendar();
});
