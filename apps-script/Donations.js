function donate(data) {
  /* `website` is a field people never see; only bots fill it in. */
  if (data.website) throw new AppError('INVALID', 'The donation could not be sent.');
  var requestId = text(data.requestId, 60);
  if (!/^[\w-]{16,60}$/.test(requestId)) throw new AppError('INVALID', 'Reload the page and try again.');

  var row = {
    submittedAt: nowIso(),
    donorName: text(data.donorName, 100),
    email: text(data.email, 200).toLowerCase(),
    driveId: text(data.driveId, 60),
    declaredAmount: money(data.amount),
    channel: text(data.channel, 60),
    reference: text(data.reference, 80),
    status: STATUS.PENDING,
    verifiedAmount: '', adminNote: '', reviewedBy: '', reviewedAt: '',
    requestId: requestId
  };
  if (!row.donorName) throw new AppError('INVALID', 'Enter your name.');
  if (!isEmail(row.email)) throw new AppError('INVALID', 'Enter a valid email address.');
  if (row.declaredAmount === null) throw new AppError('INVALID', 'Enter the amount you sent.');
  if (!row.channel) throw new AppError('INVALID', 'Choose how you sent the payment.');
  if (!row.reference) throw new AppError('INVALID', 'Enter the payment reference number.');

  /* Check before the upload, then again under the lock. */
  var sent = checkSubmission(row);
  if (sent) return { tracking: sent.tracking };

  row.screenshotId = saveImage(data.screenshot, 'SCREENSHOTS_FOLDER_ID', 'payment-' + requestId);
  var saved = false;
  try {
    var result = withLock(function () {
      var again = checkSubmission(row);
      if (again) return { tracking: again.tracking, repeated: true };
      row.tracking = newTracking(readAll('Donations'));
      insertRow('Donations', row);
      saved = true;
      return { tracking: row.tracking };
    });
  } finally {
    if (!saved) DriveApp.getFileById(row.screenshotId).setTrashed(true);
  }
  /* `emailed` is left out for a retry: the first request already dealt with the email. */
  return result.repeated ? { tracking: result.tracking } : { tracking: result.tracking, emailed: mailReceived(row) };
}

/* Returns the earlier donation if this is a retry of the same request. */
function checkSubmission(row) {
  var rows = readAll('Donations');
  var earlier = findBy(rows, 'requestId', row.requestId);
  if (earlier) return earlier;
  var drive = findBy(readAll('Drives'), 'id', row.driveId);
  if (!drive || drive.state !== 'open') throw new AppError('INVALID', 'This drive is closed. Choose another one.');
  row.driveName = drive.name;
  var hourAgo = new Date(Date.now() - 3600000).toISOString();
  var recent = rows.filter(function (r) { return r.submittedAt > hourAgo; }).length;
  if (recent >= LIMITS.submissionsPerHour) throw new AppError('BUSY', 'We are receiving a lot of donations. Try again in an hour.');
  return null;
}

function newTracking(rows) {
  for (;;) {
    var code = 'EN-' + String(Math.floor(100000000 + Math.random() * 900000000));
    if (!findBy(rows, 'tracking', code)) return code;
  }
}

function track(data) {
  var digits = text(data.tracking, 40).replace(/\D/g, '');
  var row = digits.length === 9 && findBy(readAll('Donations'), 'tracking', 'EN-' + digits);
  if (!row) throw new AppError('NOT_FOUND', 'No donation has that tracking number. Check the digits and try again.');
  var drive = findBy(readAll('Drives'), 'id', row.driveId);
  return {
    tracking: row.tracking,
    date: row.submittedAt,
    drive: drive ? drive.name : row.driveName,
    status: row.status,
    amount: row.status === STATUS.VERIFIED ? row.verifiedAmount : null
  };
}

/* What everyone can see. Names, emails, references, notes and screenshots never go in here. */
function getPublicData() {
  var cached = readPublicCache();
  if (cached) return cached;
  var data = {
    settings: getSettings(),
    drives: readAll('Drives').map(publicDrive),
    donations: readAll('Donations')
      .filter(function (r) { return r.status === STATUS.VERIFIED; })
      .map(function (r) { return { tracking: r.tracking, date: r.submittedAt, driveId: r.driveId, amount: r.verifiedAmount }; })
      .reverse(),
    updatedAt: prop('UPDATED_AT'),
    googleClientId: prop('GOOGLE_CLIENT_ID')
  };
  writePublicCache(data);
  return data;
}

/* A cache entry holds at most 100 KB, so the data is split into pieces. */
function writePublicCache(data) {
  var json = JSON.stringify(data);
  var size = 30000;
  var version = Utilities.getUuid();
  var parts = {};
  var count = Math.ceil(json.length / size);
  for (var i = 0; i < count; i++) parts['public:' + version + ':' + i] = json.substr(i * size, size);
  var cache = CacheService.getScriptCache();
  try {
    cache.putAll(parts, LIMITS.publicCacheSeconds + 30);
    cache.put('public', version + '|' + count, LIMITS.publicCacheSeconds);
  } catch (err) {
    console.warn('Public data was not cached: ' + err);
  }
}

function readPublicCache() {
  var cache = CacheService.getScriptCache();
  var head = cache.get('public');
  if (!head) return null;
  var version = head.split('|')[0];
  var keys = [];
  for (var i = 0; i < Number(head.split('|')[1]); i++) keys.push('public:' + version + ':' + i);
  var parts = cache.getAll(keys);
  if (keys.some(function (k) { return !parts[k]; })) return null;
  return JSON.parse(keys.map(function (k) { return parts[k]; }).join(''));
}

function publicChanged() {
  setProp('UPDATED_AT', nowIso());
  CacheService.getScriptCache().remove('public');
}

/* ---------- admin ---------- */

function adminLoad(data, admin) {
  return {
    me: admin,
    donations: readAll('Donations').reverse().map(adminDonation),
    team: teamList(),
    log: readAll('Log').slice(-100).reverse().map(function (r) { delete r._row; return r; }),
    emailsLeft: MailApp.getRemainingDailyQuota()
  };
}

function adminDonation(r) {
  var copy = {};
  TABLES.Donations.forEach(function (c) { if (c !== 'requestId') copy[c] = r[c]; });
  return copy;
}

/* The screenshot is found through its donation, so no other Drive file can be requested. */
function adminScreenshot(data) {
  var row = findBy(readAll('Donations'), 'tracking', data.tracking);
  if (!row) throw new AppError('NOT_FOUND', 'Donation not found.');
  return { image: readImage(row.screenshotId) };
}

function adminReview(data, admin) {
  var changed = false;
  var row = withLock(function () {
    var r = findBy(readAll('Donations'), 'tracking', data.tracking);
    if (!r) throw new AppError('NOT_FOUND', 'Donation not found.');
    if (r.reviewedAt !== (data.expectedReviewedAt || '')) {
      throw new AppError('CONFLICT', 'Another admin just reviewed this donation. Refresh to see their changes.');
    }
    if ([STATUS.PENDING, STATUS.VERIFIED, STATUS.REJECTED].indexOf(data.status) < 0) throw new AppError('INVALID', 'Choose a status.');
    var amount = data.status === STATUS.VERIFIED ? money(data.verifiedAmount) : '';
    if (amount === null) throw new AppError('INVALID', 'Enter the amount you received.');
    var drive = findBy(readAll('Drives'), 'id', data.driveId);
    if (!drive) throw new AppError('INVALID', 'Choose a drive.');

    var before = [r.status, r.verifiedAmount, r.driveName].join(' ').replace(/\s+/g, ' ');
    changed = r.status !== data.status;
    r.status = data.status;
    r.verifiedAmount = amount;
    r.driveId = drive.id;
    r.driveName = drive.name;
    r.adminNote = text(data.adminNote, 500);
    r.reviewedBy = admin.email;
    r.reviewedAt = nowIso();
    updateRow('Donations', r);
    log(admin.email, 'Reviewed donation', r.tracking,
      before + ' > ' + [r.status, r.verifiedAmount, r.driveName].join(' ').replace(/\s+/g, ' '));
    publicChanged();
    return r;
  });
  if (changed && row.status !== STATUS.PENDING) mailReviewed(row);
  return adminDonation(row);
}
