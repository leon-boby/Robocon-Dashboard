// =====================================================================
// dashboard.js - summary boxes and one gear status display per team
// =====================================================================

var scope = "due";      // "due" = tasks due till today, "all" = every task
var TEETH = 16;         // number of teeth on each gear

function inScope(list) {
  if (scope === "all") return list;
  var out = [];
  for (var i = 0; i < list.length; i++) if (list[i].dateObj && list[i].dateObj <= today) out.push(list[i]);
  return out;
}
function band(score) {             // colour + words, so colour is never the only signal
  if (score >= 75) return { colour: "#16a34a", word: "On track" };
  if (score >= 40) return { colour: "#f59e0b", word: "Catching up" };
  return { colour: "#e11d48", word: "Behind" };
}

// Gear: the share of teeth lit up = the share of tasks done (filling clockwise from the top)
function gearSvg(score, hasTasks) {
  var colour = hasTasks ? band(score).colour : "#64748b";
  var lit = hasTasks ? Math.round(score / 100 * TEETH) : 0;
  if (hasTasks && score > 0 && lit === 0) lit = 1;
  var teeth = "";
  for (var i = 0; i < TEETH; i++) {
    var angle = i * 360 / TEETH;
    if (i < lit) {
      teeth += '<rect class="tooth on" x="88" y="10" width="24" height="30" rx="5" fill="' + colour + '" ' +
        'transform="rotate(' + angle + ' 100 100)" style="animation-delay:' + (i * 45) + 'ms"/>';
    } else {
      teeth += '<rect class="tooth" x="88" y="10" width="24" height="30" rx="5" fill="currentColor" fill-opacity=".14" transform="rotate(' + angle + ' 100 100)"/>';
    }
  }
  return '<svg class="gear" viewBox="0 0 200 200" role="img" aria-label="' + (hasTasks ? score + " percent of tasks done" : "No tasks yet") + '">' +
    teeth +
    '<circle cx="100" cy="100" r="66" fill="none" stroke="' + colour + '" stroke-opacity="' + (hasTasks ? 1 : .3) + '" stroke-width="20"/>' +
    '<circle cx="100" cy="100" r="56" fill="' + colour + '" fill-opacity=".14" stroke="currentColor" stroke-opacity=".18" stroke-width="2"/>' +
    '<text x="100" y="113" text-anchor="middle" class="gear-num">' + (hasTasks ? score + "%" : "–") + '</text></svg>';
}

function drawKpis() {
  var dueCount = 0, i;
  for (i = 0; i < tasks.length; i++) if (tasks[i].dateObj && tasks[i].dateObj <= today) dueCount++;
  var doneCount = countStatus(tasks, "Done"), lateCount = 0;
  for (i = 0; i < tasks.length; i++) if (isLate(tasks[i])) lateCount++;
  var scores = [], sum = 0;
  for (i = 0; i < ALL_TEAMS.length; i++) {
    var list = inScope(tasksForTeam(ALL_TEAMS[i]));
    if (list.length) { scores.push(percent(list)); sum += percent(list); }
  }
  var avg = scores.length ? Math.round(sum / scores.length) : 0;
  var doneDue = 0;
  for (i = 0; i < tasks.length; i++) if (tasks[i].status === "Done" && tasks[i].dateObj && tasks[i].dateObj <= today) doneDue++;
  document.getElementById("kpis").innerHTML =
    '<div class="panel kpi"><span class="k-label">Average team score</span><b>' + avg + '%</b><span class="k-sub">Across ' + scores.length + ' active team' + (scores.length === 1 ? "" : "s") + ' (' + (scope === "due" ? "tasks due so far" : "all tasks") + ')</span><div class="bar"><i style="width:' + avg + '%"></i></div></div>' +
    '<div class="panel kpi"><span class="k-label">Tasks due till date</span><b>' + dueCount + '</b><span class="k-sub">' + tasks.length + ' total · ' + (tasks.length - dueCount) + ' not yet due or undated</span></div>' +
    '<div class="panel kpi"><span class="k-label">Completed tasks</span><b style="color:var(--done)">' + doneCount + '</b><span class="k-sub">' + (dueCount ? Math.round(doneDue * 100 / dueCount) : 0) + '% of tasks due so far</span></div>' +
    '<a class="panel kpi alert" href="overdue.html"><span class="k-label">Overdue tasks</span><b style="color:var(--late)">' + lateCount + '</b><span class="k-sub">Overdue or past their date · see all</span></a>';
}

function drawTeamCards() {
  var html = "";
  for (var i = 0; i < ALL_TEAMS.length; i++) {
    var team = ALL_TEAMS[i];
    var all = tasksForTeam(team), list = inScope(all);
    var score = percent(list), has = list.length > 0;
    var done = countStatus(list, "Done"), late = 0, k;
    for (k = 0; k < list.length; k++) if (isLate(list[k])) late++;
    var word = has ? band(score).word : (all.length ? "Nothing due yet" : "No tasks yet");
    var chips = "";
    for (k = 0; k < all.length; k++) {
      chips += '<button class="tchip" data-task="' + esc(all[k].id) + '"><span class="dot" style="background:' + colourFor(all[k].status) + '"></span>' + esc(all[k].id) + '</button>';
    }
    html += '<article class="panel tcard">' + gearSvg(score, has) +
      '<h3>' + esc(team) + '</h3>' +
      '<div class="bandword">' + esc(word) + '</div>' +
      (all.length
        ? '<div class="gstat ok">✓ ' + done + ' Completed</div>' +
          '<div class="gstat bad">' + late + ' Overdue</div>' +
          '<div class="gsub">' + list.length + ' of ' + all.length + ' tasks ' + (scope === "due" ? "due so far" : "counted") + '</div>' +
          '<div class="tchips">' + chips + '</div>'
        : '<div class="gsub">No tasks assigned yet</div>') +
      '</article>';
  }
  document.getElementById("teamCards").innerHTML = html;
}

function drawAll() { drawKpis(); drawTeamCards(); }

var segBtns = document.querySelectorAll("#scopeSeg button");
for (var sb = 0; sb < segBtns.length; sb++) {
  segBtns[sb].addEventListener("click", function () {
    scope = this.getAttribute("data-scope");
    for (var j = 0; j < segBtns.length; j++) segBtns[j].classList.toggle("on", segBtns[j] === this);
    drawKpis(); drawTeamCards();
  });
}

startPage(drawAll);
