// =====================================================================
// overdue.js - late tasks (status Overdue, or past their date), by team
// =====================================================================

function lateRows(list) {
  var rows = "";
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    var late = t.dateObj ? daysBetween(t.dateObj, today) : null;
    var b = blockers(t);
    rows += '<tr data-task="' + esc(t.id) + '" tabindex="0"><td data-l="Task"><b>' + esc(t.id) + '</b> · ' + esc(t.title) + '</td>' +
      '<td data-l="Owner">' + esc(t.owner) + '</td>' +
      '<td data-l="Expected date" class="nowrap">' + esc(niceDate(t.dateObj)) + '</td>' +
      '<td data-l="Days late" class="num">' + (late !== null && late > 0 ? late : "-") + '</td>' +
      '<td data-l="Status">' + statusPill(t) + '</td>' +
      '<td data-l="Waiting on">' + (b.length ? '<span class="blk" style="display:inline">' + esc(b.join(", ")) + '</span>' : '<span class="muted">Nothing</span>') + '</td></tr>';
  }
  return rows;
}

function drawOverdue() {
  var html = "", total = [], i;
  var head = '<thead><tr><th>Task</th><th>Owner</th><th>Expected date</th><th class="num">Days late</th><th>Status</th><th>Waiting on</th></tr></thead>';
  var groups = ALL_TEAMS.slice();
  groups.push("__none");
  for (var g = 0; g < groups.length; g++) {
    var list = [];
    for (i = 0; i < tasks.length; i++) {
      var t = tasks[i];
      if (!isLate(t)) continue;
      var inGroup = groups[g] === "__none" ? t.teamList.length === 0 : t.teamList.indexOf(groups[g]) >= 0;
      if (!inGroup) continue;
      list.push(t);
      if (total.indexOf(t.id) < 0) total.push(t.id);
    }
    if (!list.length) continue;
    sortByDate(list);
    var name = groups[g] === "__none" ? "No team" : groups[g];
    html += '<article class="panel ogroup"><h3 class="gtitle"><span class="gbar" style="background:' + (groups[g] === "__none" ? "#64748b" : teamColour(groups[g])) + '"></span>' +
      esc(name) + ' <span class="muted" style="font:500 14px Inter,sans-serif">' + list.length + ' late</span></h3>' +
      '<table class="tbl stack">' + head + '<tbody>' + lateRows(list) + '</tbody></table></article>';
  }
  document.getElementById("groups").innerHTML = html ||
    '<div class="panel" style="padding:28px;text-align:center"><h3>Nothing is overdue</h3><p class="muted">Every task with a date before today is done.</p></div>';
  document.getElementById("lateCount").textContent = total.length + (total.length === 1 ? " late task" : " late tasks") +
    (total.length ? " · a task shared by two teams shows under both" : "");
}

startPage(drawOverdue);
