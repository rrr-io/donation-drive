function publicDrive(r) {
  return {
    id: r.id, name: r.name, description: r.description, goal: r.goal || null,
    state: r.state, payments: parseJson(r.payments, [])
  };
}

function parseJson(value, fallback) {
  try { return JSON.parse(value); } catch (err) { return fallback; }
}

function cleanPayments(list) {
  return (Array.isArray(list) ? list : []).slice(0, 6).map(function (p) {
    return {
      method: text(p.method, 60),
      details: text(p.details, 300),
      qr: /^[\w-]{10,100}$/.test(String(p.qr || '')) ? p.qr : ''
    };
  }).filter(function (p) { return p.method && (p.details || p.qr); });
}

function adminSaveDrive(data, admin) {
  var name = text(data.name, 60);
  if (!name) throw new AppError('INVALID', 'Give the drive a name.');
  var goal = data.goal === '' || data.goal === null || data.goal === undefined ? '' : money(data.goal);
  if (goal === null) throw new AppError('INVALID', 'The goal must be more than zero, or empty.');
  var payments = cleanPayments(data.payments);
  var state = data.state === 'open' ? 'open' : 'closed';
  if (state === 'open' && !payments.length) throw new AppError('INVALID', 'Add at least one payment method before opening the drive.');

  return withLock(function () {
    var rows = readAll('Drives');
    var clash = rows.some(function (r) { return r.id !== data.id && r.name.toLowerCase() === name.toLowerCase(); });
    if (clash) throw new AppError('INVALID', 'Another drive already has that name.');
    var row = data.id ? findBy(rows, 'id', data.id) : null;
    if (data.id && !row) throw new AppError('NOT_FOUND', 'Drive not found.');
    var before = row ? row.state + ' ' + row.payments : '';
    var isNew = !row;
    if (isNew) row = { id: newDriveId(name, rows), createdAt: nowIso() };
    row.name = name;
    row.description = text(data.description, 500);
    row.goal = goal;
    row.state = state;
    row.payments = JSON.stringify(payments);
    row.tabId = syncDriveTab(row);
    if (isNew) insertRow('Drives', row); else updateRow('Drives', row);
    var paymentsChanged = !isNew && before !== row.state + ' ' + row.payments;
    log(admin.email, isNew ? 'Created drive' : 'Changed drive', name, state + (paymentsChanged ? ', payment details or status changed' : ''));
    publicChanged();
    return readAll('Drives').map(publicDrive);
  });
}

function newDriveId(name, rows) {
  var base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'drive';
  var id = base;
  for (var n = 2; findBy(rows, 'id', id); n++) id = base + '-' + n;
  return id;
}

/*
 * Every drive has its own tab that lists its donations. The tab is a live view (a formula) of the
 * Donations tab, so there is one copy of each donation and the two can never disagree.
 */
function syncDriveTab(drive) {
  var ss = book();
  var sheet = drive.tabId && ss.getSheets().filter(function (s) { return String(s.getSheetId()) === drive.tabId; })[0];
  var columns = TABLES.Donations;
  if (!sheet) {
    sheet = ss.insertSheet(freeTabName(ss, drive.name));
    sheet.getRange(1, 1, 1, columns.length).setValues([columns]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange(2, 1).setFormula('=IFERROR(FILTER(Donations!A2:' + String.fromCharCode(64 + columns.length) + ',Donations!E2:E="' + drive.id + '"),"")');
  } else if (sheet.getName() !== tabName(drive.name)) {
    sheet.setName(freeTabName(ss, drive.name));
  }
  return String(sheet.getSheetId());
}

function tabName(name) {
  return 'Drive: ' + name.replace(/[\[\]*?:\/\\']/g, ' ');
}

function freeTabName(ss, name) {
  var base = tabName(name);
  var candidate = base;
  for (var n = 2; ss.getSheetByName(candidate); n++) candidate = base + ' ' + n;
  return candidate;
}
