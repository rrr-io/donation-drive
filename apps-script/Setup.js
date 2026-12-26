/*
 * Run `setup` once from the Apps Script editor. It creates the spreadsheet and the Drive folders
 * and makes the current account the first owner. Running it again changes nothing that exists.
 */
function setup() {
  if (!prop('ROOT_FOLDER_ID')) setProp('ROOT_FOLDER_ID', DriveApp.createFolder('Donation drive').getId());
  var root = DriveApp.getFolderById(prop('ROOT_FOLDER_ID'));
  if (!prop('SCREENSHOTS_FOLDER_ID')) setProp('SCREENSHOTS_FOLDER_ID', root.createFolder('Payment screenshots').getId());
  if (!prop('ASSETS_FOLDER_ID')) setProp('ASSETS_FOLDER_ID', root.createFolder('Site artwork').getId());
  if (!prop('SPREADSHEET_ID')) {
    var created = SpreadsheetApp.create('Donation drive data (private)');
    DriveApp.getFileById(created.getId()).moveTo(root);
    setProp('SPREADSHEET_ID', created.getId());
  }

  var ss = book();
  Object.keys(TABLES).forEach(function (name) {
    if (ss.getSheetByName(name)) return;
    var sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, TABLES[name].length).setValues([TABLES[name]]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  });
  /* A new spreadsheet comes with one empty tab, named differently in every language. */
  ss.getSheets().forEach(function (s) { if (s.getLastRow() === 0) ss.deleteSheet(s); });

  if (!readAll('Admins').length) {
    insertRow('Admins', { email: Session.getEffectiveUser().getEmail().toLowerCase(), role: 'owner', addedBy: 'setup', addedAt: nowIso() });
  }
  if (!readAll('Drives').length) {
    ['Comeback Funds', 'General Donations', 'Other Voting Projects'].forEach(function (name) {
      var row = { id: newDriveId(name, []), name: name, description: '', goal: '', state: 'closed', payments: '[]', createdAt: nowIso() };
      row.tabId = syncDriveTab(row);
      insertRow('Drives', row);
    });
  }
  publicChanged();

  console.log('Spreadsheet: ' + ss.getUrl());
  ['GOOGLE_CLIENT_ID', 'SITE_URL'].forEach(function (name) {
    if (!prop(name)) console.log('Still missing in Project Settings > Script properties: ' + name);
  });
}
