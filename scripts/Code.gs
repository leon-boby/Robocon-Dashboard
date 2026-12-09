/**
 * Robocon Project Dashboard - Google Apps Script Web App
 *
 * Paste this into the Robocon sheet (Extensions > Apps Script) and deploy it as a Web App.
 * It reads three tabs and sends back only what the dashboard shows, as JSON:
 *   - Timeline                    -> tasks
 *   - TeamStructure               -> members (name, team, role only - phone numbers are NOT sent)
 *   - Phase & Epic descriptions   -> phases and epics
 *
 * Columns are found by their heading text, so moving a column around in the sheet is fine.
 */

var TAB_TIMELINE = "Timeline";
var TAB_TEAM = "TeamStructure";
var TAB_PHASES = "Phase & Epic descriptions";

function doGet(e) {
  var result;
  try {
    result = getDashboardData();
  } catch (error) {
    result = { success: false, error: String(error) };
  }
  var json = JSON.stringify(result);

  // The dashboard asks for ?callback=someName and loads the answer like a script file.
  // This works even with college (IITGN) accounts, where a normal fetch gets blocked.
  var callback = e && e.parameter ? e.parameter.callback : "";
  if (callback && /^[A-Za-z_][A-Za-z0-9_]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + json + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  // Opening the link directly in a browser still shows the plain data.
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function getDashboardData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("This script must be attached to the Robocon Google Sheet.");
  var zone = ss.getSpreadsheetTimeZone();
  return {
    success: true,
    lastUpdated: new Date().toISOString(),
    tasks: readTasks(ss, zone),
    members: readMembers(ss),
    phases: readTable(ss, zone, "Phase ID", "Phase Title", "Expected Date"),
    epics: readTable(ss, zone, "Epic ID", "Epic Title", "Expected date")
  };
}

// ---------- helpers ----------

function getTab(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) throw new Error('Tab "' + name + '" not found in the sheet.');
  var rows = sheet.getLastRow(), cols = sheet.getLastColumn();
  if (rows === 0 || cols === 0) return [];
  return sheet.getRange(1, 1, rows, cols).getValues();
}

function clean(text) {
  return String(text === null || text === undefined ? "" : text).trim().toLowerCase();
}

// Finds the row that contains firstHeading, and returns { row: index, col: {heading: columnIndex} }.
// Each heading is looked for from firstHeading's column rightwards, so two tables side by side
// (like Phases and Epics, which both have an "Expected Date" column) each get their own column.
function findHeader(values, firstHeading, wanted) {
  for (var r = 0; r < values.length; r++) {
    for (var c = 0; c < values[r].length; c++) {
      if (clean(values[r][c]) !== clean(firstHeading)) continue;
      var map = {};
      for (var w = 0; w < wanted.length; w++) {
        map[wanted[w]] = -1;
        for (var k = c; k < values[r].length; k++) {
          if (clean(values[r][k]) === clean(wanted[w])) { map[wanted[w]] = k; break; }
        }
      }
      return { row: r, col: map };
    }
  }
  return null;
}

function cell(row, index) {
  if (index < 0 || index >= row.length) return "";
  var v = row[index];
  return v === null || v === undefined ? "" : v;
}

function asText(value) {
  return String(value).trim();
}

function asDate(value, zone) {
  if (value instanceof Date) return Utilities.formatDate(value, zone, "yyyy-MM-dd");
  return String(value).trim();          // already text, e.g. "05/11/2026" or empty
}

// ---------- the three tabs ----------

function readTasks(ss, zone) {
  var values = getTab(ss, TAB_TIMELINE);
  var headings = ["Task", "Task Owner", "Epic", "Task Title", "Phase", "Expected Date", "Status",
    "Assigned Team", "Assigned People", "Task Dependecies", "Task Description", "Defn of Done"];
  var h = findHeader(values, "Task", headings);
  if (!h) throw new Error('Could not find the "Task" heading in the Timeline tab.');
  var c = h.col, tasks = [];
  for (var r = h.row + 1; r < values.length; r++) {
    var row = values[r];
    var id = asText(cell(row, c["Task"]));
    if (id === "") continue;                               // skip empty rows
    tasks.push({
      id: id,
      owner: asText(cell(row, c["Task Owner"])),
      epic: asText(cell(row, c["Epic"])),
      title: asText(cell(row, c["Task Title"])),
      phase: asText(cell(row, c["Phase"])),
      date: asDate(cell(row, c["Expected Date"]), zone),
      status: asText(cell(row, c["Status"])),
      teams: asText(cell(row, c["Assigned Team"])),
      people: asText(cell(row, c["Assigned People"])),
      deps: asText(cell(row, c["Task Dependecies"])),
      desc: String(cell(row, c["Task Description"])),
      done: String(cell(row, c["Defn of Done"]))
    });
  }
  return tasks;
}

function readMembers(ss) {
  var values = getTab(ss, TAB_TEAM);
  var h = findHeader(values, "Name", ["Name", "Team", "Role"]);
  if (!h) throw new Error('Could not find the "Name" heading in the TeamStructure tab.');
  var members = [];
  for (var r = h.row + 1; r < values.length; r++) {
    var name = asText(cell(values[r], h.col["Name"]));
    if (name === "") continue;
    members.push({
      name: name,
      team: asText(cell(values[r], h.col["Team"])),
      role: asText(cell(values[r], h.col["Role"]))
    });
  }
  return members;
}

// Phases and epics sit side by side in one tab, so each is read by its own headings
function readTable(ss, zone, idHeading, titleHeading, dateHeading) {
  var values = getTab(ss, TAB_PHASES);
  var h = findHeader(values, idHeading, [idHeading, titleHeading, dateHeading]);
  if (!h) return [];
  var out = [];
  for (var r = h.row + 1; r < values.length; r++) {
    var id = asText(cell(values[r], h.col[idHeading]));
    if (id === "") continue;
    out.push({
      id: id,
      title: asText(cell(values[r], h.col[titleHeading])),
      date: asDate(cell(values[r], h.col[dateHeading]), zone)
    });
  }
  return out;
}
