/* The only file that reads and writes spreadsheet rows. */

function book() {
  var id = prop('SPREADSHEET_ID');
  if (!id) throw new AppError('NOT_READY', 'The site is not set up yet.');
  return SpreadsheetApp.openById(id);
}

function table(name) {
  return book().getSheetByName(name);
}

/* A cell that starts with = or + would run as a formula, so donors' text gets a leading space. */
function toCell(value) {
  if (typeof value === 'number') return value;
  var s = String(value === undefined || value === null ? '' : value);
  return /^[=+\-@]/.test(s) ? ' ' + s : s;
}

function fromCell(column, value) {
  if (value instanceof Date) return value.toISOString();
  if (NUMBER_COLUMNS.indexOf(column) >= 0) return value === '' ? '' : Number(value);
  return String(value).trim();
}

function formatsFor(columns) {
  return [columns.map(function (c) { return NUMBER_COLUMNS.indexOf(c) >= 0 ? '0.00' : '@'; })];
}

/* Rows come back as objects with `_row`, their 1-based position in the sheet. */
function readAll(name) {
  var columns = TABLES[name];
  var sheet = table(name);
  var last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, columns.length).getValues().map(function (cells, i) {
    var row = { _row: i + 2 };
    columns.forEach(function (c, j) { row[c] = fromCell(c, cells[j]); });
    return row;
  }).filter(function (row) { return row[columns[0]] !== ''; });
}

function writeRow(name, position, row) {
  var columns = TABLES[name];
  var sheet = table(name);
  if (position > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 50);
  sheet.getRange(position, 1, 1, columns.length)
    .setNumberFormats(formatsFor(columns))
    .setValues([columns.map(function (c) { return toCell(row[c]); })]);
}

function insertRow(name, row) {
  writeRow(name, table(name).getLastRow() + 1, row);
}

function updateRow(name, row) {
  writeRow(name, row._row, row);
}

function deleteRow(name, row) {
  table(name).deleteRow(row._row);
}

function findBy(rows, column, value) {
  return rows.filter(function (r) { return r[column] === value; })[0] || null;
}

function log(by, action, target, details) {
  insertRow('Log', { at: nowIso(), by: by, action: action, target: target, details: text(details, 500) });
}
