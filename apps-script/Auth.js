/* Admins sign in with Google on the site; the site sends the ID token with every request. */

function requireAdmin(token) {
  var email = emailFromToken(token);
  var admin = findBy(readAll('Admins'), 'email', email);
  if (!admin) throw new AppError('FORBIDDEN', email + ' is not on the admin list. Ask an owner to add it.');
  return { email: email, role: admin.role };
}

function requireOwner(admin) {
  if (admin.role !== 'owner') throw new AppError('FORBIDDEN', 'Only an owner can change the team.');
}

function emailFromToken(token) {
  var expired = new AppError('SIGN_IN', 'Your session has ended. Sign in again.');
  var clientId = prop('GOOGLE_CLIENT_ID');
  if (!clientId) throw new AppError('NOT_READY', 'Admin sign-in is not set up yet.');
  if (!token || typeof token !== 'string' || token.length > 4000) throw expired;

  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token);
  var key = 'token:' + Utilities.base64Encode(digest);
  var cache = CacheService.getScriptCache();
  var known = cache.get(key);
  if (known) return known;

  /* Google checks the signature; we check that the token was issued for this site. */
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw expired;
  var claims = JSON.parse(res.getContentText());
  var left = Number(claims.exp) - Math.floor(Date.now() / 1000);
  var issuerOk = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  if (claims.aud !== clientId || !issuerOk || String(claims.email_verified) !== 'true' || !(left > 0)) throw expired;

  var email = String(claims.email).toLowerCase();
  cache.put(key, email, Math.max(1, Math.min(300, left)));
  return email;
}

function adminAddAdmin(data, admin) {
  requireOwner(admin);
  var email = text(data.email, 200).toLowerCase();
  if (!isEmail(email)) throw new AppError('INVALID', 'Enter a valid email address.');
  var role = data.role === 'owner' ? 'owner' : 'admin';
  return withLock(function () {
    if (findBy(readAll('Admins'), 'email', email)) throw new AppError('INVALID', email + ' is already on the team.');
    insertRow('Admins', { email: email, role: role, addedBy: admin.email, addedAt: nowIso() });
    log(admin.email, 'Added to team', email, role);
    return teamList();
  });
}

function adminRemoveAdmin(data, admin) {
  requireOwner(admin);
  return withLock(function () {
    var rows = readAll('Admins');
    var row = findBy(rows, 'email', data.email);
    if (!row) throw new AppError('INVALID', 'That person is no longer on the team.');
    var owners = rows.filter(function (r) { return r.role === 'owner'; });
    if (row.role === 'owner' && owners.length === 1) throw new AppError('INVALID', 'Add another owner before removing the last one.');
    deleteRow('Admins', row);
    log(admin.email, 'Removed from team', row.email, row.role);
    return teamList();
  });
}

function teamList() {
  return readAll('Admins').map(function (r) { return { email: r.email, role: r.role }; });
}

function isEmail(s) {
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(s);
}
