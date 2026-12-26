/* Shared constants. Apps Script loads every file into one global scope. */

var TABLES = {
  Donations: ['tracking', 'submittedAt', 'donorName', 'email', 'driveId', 'driveName', 'declaredAmount', 'channel', 'reference',
    'screenshotId', 'status', 'verifiedAmount', 'adminNote', 'reviewedBy', 'reviewedAt', 'requestId'],
  Drives: ['id', 'name', 'description', 'goal', 'state', 'payments', 'createdAt', 'tabId'],
  Settings: ['key', 'value'],
  Admins: ['email', 'role', 'addedBy', 'addedAt'],
  Log: ['at', 'by', 'action', 'target', 'details']
};

/* These columns hold numbers; every other column is forced to plain text. */
var NUMBER_COLUMNS = ['declaredAmount', 'verifiedAmount', 'goal'];

var STATUS = { PENDING: 'pending', VERIFIED: 'verified', REJECTED: 'rejected' };

var LIMITS = {
  imageBytes: 2 * 1024 * 1024,
  amount: 10000000,
  submissionsPerHour: 200,
  /* When only this many emails are left today, they are kept for confirmations of new donations. */
  emailsForConfirmations: 30,
  publicCacheSeconds: 120
};

/* An error whose message is safe to show to the person using the site. */
function AppError(code, message) {
  this.name = 'AppError';
  this.code = code;
  this.message = message;
}

function prop(name) {
  return PropertiesService.getScriptProperties().getProperty(name) || '';
}

function setProp(name, value) {
  PropertiesService.getScriptProperties().setProperty(name, String(value));
}

function nowIso() {
  return new Date().toISOString();
}

function text(value, max) {
  return String(value === undefined || value === null ? '' : value).trim().slice(0, max);
}

function money(value) {
  var n = Math.round(Number(value) * 100) / 100;
  return isFinite(n) && n > 0 && n <= LIMITS.amount ? n : null;
}

/* One writer at a time: two people can submit or review at the same moment. */
function withLock(work) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new AppError('BUSY', 'The site is busy right now. Try again in a few seconds.');
  try {
    var result = work();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}
