// =====================================================================
// data.js - where the dashboard's data comes from (shared by all pages)
// =====================================================================

// 1. SETTINGS -----------------------------------------------------------
// Paste the Google Apps Script Web App URL here (it ends in /exec).
// See scripts/Code.gs and the README for how to get it.
// While it is empty, the dashboard uses the built-in data below.
var API_URL = "https://script.google.com/a/macros/iitgn.ac.in/s/AKfycbyNK6-il25hrPZruo8z-Sq2CN3zTCBRIy_XEb6vn8x8Gwqgp8qAokFunsE3EVHDMyAV/exec";

var ALL_TEAMS = ["Design", "Electrical", "ML and CV", "Algos", "Spons"];

var STATUS_COLOURS = {
  "Done": "#16a34a",
  "On-Track": "#2563eb",
  "Not-Started": "#64748b",
  "Overdue": "#e11d48",
  "Backlog": "#8b5cf6"
};

// 2. BUILT-IN COPY OF THE SHEET ------------------------------------------
var tasks = [
  { id: "T1", owner: "Pranav Vaidiya, Shekhar Kumar", epic: "E1", title: "Design Structures", phase: "P1", date: "2026-10-31", status: "Done",
    teams: "Design, Electrical", people: "", deps: "None",
    desc: "• Listing down all the Robot tasks\n• Listing down all the Design structures within each robot task",
    done: "- Each robot task has at least 1 proposed design structure" },
  { id: "T2", owner: "Pranav Vaidiya, Shekhar Kumar", epic: "E1", title: "Mechanism Ideation", phase: "P1", date: "2026-11-05", status: "Done",
    teams: "Design, Electrical", people: "", deps: "T1",
    desc: "• Listing possible mechanisms for the decided design structures\n• Developing a rough idea of each listed mechanism's feasibility",
    done: "- Each design structure has at least 1 proposed mechanism that has passed initial scrutiny" },
  { id: "T3", owner: "Pranav Vaidiya, Shekhar Kumar", epic: "E1", title: "Documentation", phase: "P1", date: "2026-11-12", status: "Overdue",
    teams: "Design, Electrical", people: "", deps: "T2",
    desc: "• An in-depth explanation of each mechanism; the assigned person must develop their confidence in the details of each mechanism\n• With the given mechanisms, rank them based on a set of suitable criteria\n• Break down each mechanism into individual parts, along with explaining their required attributes.\n• Rough calculations for each mechanism",
    done: "- 1 document per assignee, containing\n1. List of all parts of the mechanism referring to a diagram/animation/sketch\n2. List of suitable criteria used to evaluate each mechanism\n3. Rough calculations for each mechanism\n4. Ranking list of mechanisms based on feasibility (can have separate ranking tables for mechanisms based on single criteria as well)" },
  { id: "T4", owner: "Pranav Vaidiya, Shekhar Kumar", epic: "E1", title: "Constraints", phase: "P1", date: "2026-11-15", status: "Not-Started",
    teams: "Design, Electrical", people: "", deps: "T3",
    desc: "• Everyone must explain the final outcome of their documentation process\n• Developing the Rough constraints for each mechanism based on their compatibility with others and following the Rule-book conditions\n• If a stated mechanism needs a proper revision due to it not meeting with several other mechanisms, the assigned person must perform T3 task once more to develop a suitable mechanism (Roughly two days' time)",
    done: "- Developing a full shell/preliminary design of both robots (sketch/diagram)" },
  { id: "T5", owner: "Pranav Vaidiya, Shekhar Kumar", epic: "E1", title: "Simulation", phase: "P1", date: "", status: "Not-Started",
    teams: "Design, Electrical", people: "", deps: "T4, T3",
    desc: "• Run a kinematic simulation of individual mechanisms on a software like Cinderella keeping in mind the desired range of motion decided by the contraints. See if this is realizable in practice and if it is, it will be the backbone of CAD.\n• Run a kinematic simulation of the entire robot (all mechanisms together)\n• If any clashes occur, recheck T4, potentially T3 and T2 and repeat from there.",
    done: "- Simulation of each mechanism (final) in the said software obeying all constraints\n- Simulation of both assembled robots in the said software obeying all constraints" }
];

var members = [
  { name: "Pranjalpranay Joshi", team: "", role: "Leader" },
  { name: "Soureen Dutta", team: "", role: "Leader" },
  { name: "Pranav Vaidiya", team: "", role: "Leader" },
  { name: "Shekhar Kumar", team: "", role: "Leader" },
  { name: "Jashan Saini", team: "", role: "Leader" }
];

var phases = [{ id: "P1", title: "Rough Budget & Rough Shell", date: "2026-11-30" }];
var epics = [{ id: "E1", title: "Rough Robot Shell", date: "2026-11-14" }];

var isLive = false;          // true once the Google Sheet has loaded
var loadProblem = false;     // true if links were set but could not be reached
var loadedAt = new Date();

// 3. LOADING THE LIVE DATA FROM THE APPS SCRIPT ----------------------------
// The data is loaded like a script file (<script src="...?callback=...">), because a
// normal fetch() is blocked when the script belongs to a college Google account.
function useLiveData(result) {
  if (!result || result.success === false) throw new Error(result ? result.error : "No data");
  if (result.tasks && result.tasks.length) tasks = result.tasks;
  if (result.members && result.members.length) members = result.members;
  if (result.phases && result.phases.length) phases = result.phases;
  if (result.epics && result.epics.length) epics = result.epics;
  isLive = true;
  loadedAt = new Date();
}

function loadData() {
  if (!API_URL) return Promise.resolve();
  return new Promise(function (resolve) {
    var finished = false;
    var tag = document.createElement("script");
    function finish(problem) {
      if (finished) return;
      finished = true;
      if (problem) {
        loadProblem = true;                    // keep showing the built-in data
        if (window.console) console.warn("Could not load live data:", problem);
      }
      window.roboconData = function () {};     // ignore a late answer
      resolve();
    }
    window.roboconData = function (result) {   // the Apps Script calls this with the data
      try { useLiveData(result); finish(null); }
      catch (err) { finish(err.message); }
    };
    tag.onerror = function () { finish("The Apps Script link could not be reached. Check API_URL in js/data.js."); };
    setTimeout(function () { finish("The live data took longer than 20 seconds."); }, 20000);
    tag.src = API_URL + (API_URL.indexOf("?") >= 0 ? "&" : "?") + "callback=roboconData&t=" + Date.now();
    document.head.appendChild(tag);
  });
}

// 4. GETTING THE DATA READY ------------------------------------------------
var today = new Date();
today = new Date(today.getFullYear(), today.getMonth(), today.getDate());

function toDate(text) {            // "2026-11-05" or "05/11/2026" -> Date (local time)
  text = String(text || "").trim();
  if (text === "") return null;
  var p;
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(text)) { p = text.split("-"); return new Date(+p[0], +p[1] - 1, parseInt(p[2], 10)); }
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) { p = text.split("/"); return new Date(+p[2], +p[1] - 1, +p[0]); } // DD/MM/YYYY
  var d = new Date(text);
  return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function splitList(text) {
  var out = [], parts = String(text || "").split(",");
  for (var i = 0; i < parts.length; i++) {
    var v = parts[i].trim();
    if (v !== "" && v.toLowerCase() !== "none") out.push(v);
  }
  return out;
}

function prepareData() {
  for (var i = 0; i < tasks.length; i++) {
    tasks[i].dateObj = toDate(tasks[i].date);
    tasks[i].teamList = splitList(tasks[i].teams);
  }
  // Each member's team: the Team column first; if empty, the teams of the tasks they own or are assigned to.
  for (var m = 0; m < members.length; m++) {
    var person = members[m];
    person.teamList = splitList(person.team);
    person.fromTasks = false;
    if (person.teamList.length > 0) continue;
    for (var t = 0; t < tasks.length; t++) {
      var names = splitList(tasks[t].owner).concat(splitList(tasks[t].people));
      if (names.indexOf(person.name) < 0) continue;
      for (var k = 0; k < tasks[t].teamList.length; k++) {
        if (person.teamList.indexOf(tasks[t].teamList[k]) < 0) person.teamList.push(tasks[t].teamList[k]);
      }
    }
    if (person.teamList.length > 0) person.fromTasks = true;
  }
  // teams named in the sheet that are not in ALL_TEAMS get added at the end
  for (i = 0; i < tasks.length; i++) {
    for (var j = 0; j < tasks[i].teamList.length; j++) {
      if (ALL_TEAMS.indexOf(tasks[i].teamList[j]) < 0) ALL_TEAMS.push(tasks[i].teamList[j]);
    }
  }
}
