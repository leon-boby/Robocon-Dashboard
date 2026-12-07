// =====================================================================
// team.js - the team roster: every member, their team and role
// =====================================================================

function fillTeamFilter() {
  var sel = document.getElementById("teamFilter");
  for (var i = 0; i < ALL_TEAMS.length; i++) {
    var o = document.createElement("option");
    o.textContent = ALL_TEAMS[i];
    sel.appendChild(o);
  }
  var none = document.createElement("option");
  none.value = "__none"; none.textContent = "Not assigned to a team";
  sel.appendChild(none);
}

function memberCard(m) {
  var ring = m.teamList.length ? teamColour(m.teamList[0]) : "#64748b";
  var teamChips = "";
  for (var i = 0; i < m.teamList.length; i++) teamChips += '<span class="tag">' + esc(m.teamList[i]) + '</span>';
  if (!teamChips) teamChips = '<span class="tag muted">No team yet</span>';
  var owned = 0;
  for (i = 0; i < tasks.length; i++) {
    if (splitList(tasks[i].owner).concat(splitList(tasks[i].people)).indexOf(m.name) >= 0) owned++;
  }
  return '<article class="panel mcard">' +
    '<span class="bigav" style="background:' + avatarColour(m.name) + ';box-shadow:0 0 0 3px var(--bg),0 0 0 6px ' + ring + '">' + esc(initials(m.name)) + '</span>' +
    '<h3>' + esc(m.name) + '</h3>' +
    '<div class="mrole">' + esc(m.role || "Member") + (m.teamList.length ? " · " + esc(m.teamList.join(" & ")) : "") + '</div>' +
    '<div class="tags">' + teamChips + '</div>' +
    '<div class="mnote">' + owned + (owned === 1 ? " task" : " tasks") + (m.fromTasks ? " · team taken from their tasks" : "") + '</div></article>';
}

function drawRoster() {
  var q = document.getElementById("search").value.trim().toLowerCase();
  var wanted = document.getElementById("teamFilter").value;
  var groups = ALL_TEAMS.slice();
  groups.push("__none");
  var html = "", shownPeople = [], i, j;
  for (var g = 0; g < groups.length; g++) {
    var team = groups[g];
    if (wanted && wanted !== team) continue;
    var cards = "";
    for (i = 0; i < members.length; i++) {
      var m = members[i];
      var inGroup = team === "__none" ? m.teamList.length === 0 : m.teamList.indexOf(team) >= 0;
      if (!inGroup) continue;
      var text = (m.name + " " + m.role + " " + m.teamList.join(" ")).toLowerCase();
      if (q && text.indexOf(q) < 0) continue;
      cards += memberCard(m);
      if (shownPeople.indexOf(m.name) < 0) shownPeople.push(m.name);
    }
    if (!cards && (q || team === "__none")) continue;
    var title = team === "__none" ? "Not assigned to a team" : team;
    html += '<section class="tgroup"><h3 class="gtitle"><span class="gbar" style="background:' + (team === "__none" ? "#64748b" : teamColour(team)) + '"></span>' + esc(title) + '</h3>' +
      '<div class="mgrid">' + (cards || '<p class="empty">No members listed for this team yet.</p>') + '</div></section>';
  }
  document.getElementById("roster").innerHTML = html || '<p class="empty">No one matches the search.</p>';
  document.getElementById("rosterCount").textContent = "Active roster (" + (q || wanted ? shownPeople.length + " of " : "") + members.length + " members)";
}

document.getElementById("search").addEventListener("input", drawRoster);
document.getElementById("teamFilter").addEventListener("change", drawRoster);

startPage(function () { fillTeamFilter(); drawRoster(); });
