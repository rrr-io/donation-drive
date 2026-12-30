/* Everything ENCODE can change from Admin > Appearance. */

var DEFAULT_SETTINGS = {
  siteName: 'ENCODE',
  headline: 'Donation transparency',
  intro: 'Every amount on this site was checked by an admin against the payment received.',
  thankYou: 'Thank you. An admin will check your payment before it is added to the totals.',
  footer: '',
  contactEmail: '',
  privacyNote: 'Your name, email and screenshot are only visible to the admins who verify donations.',
  announcement: '',
  currency: '₱',
  logo: '',
  headerImage: '',
  headerAlign: 'left',
  colorPrimary: '#1A1A1A',
  colorAccent: '#E3E3E3',
  colorBackground: '#FFFFFF',
  colorSurface: '#F5F5F5',
  colorText: '#1A1A1A',
  fontHeading: 'Public Sans',
  fontBody: 'Public Sans',
  corners: 'soft',
  links: [],
  emailSignature: 'ENCODE GLOBAL',
  emails: {
    received: {
      subject: 'We received your donation: {tracking}',
      body: 'Hi {name},\n\nThis confirms that we received your donation details.\n\nThis is not yet a confirmation of the payment. An admin will check it, and it is added to the public totals once verified.'
    },
    verified: {
      subject: 'Your donation is verified: {tracking}',
      body: 'Hi {name},\n\nWe confirmed {amount} for {drive}. It now counts toward the public totals. Thank you!'
    },
    rejected: {
      subject: 'We could not verify your donation: {tracking}',
      body: 'Hi {name},\n\nWe could not match your donation with a payment we received, so it is not in the totals. If you think this is a mistake, contact us with your tracking number.'
    }
  }
};

var SETTING_LENGTHS = {
  siteName: 60, headline: 120, intro: 400, thankYou: 400, footer: 300, privacyNote: 400, announcement: 200, currency: 5, emailSignature: 60
};

function getSettings() {
  var out = {};
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) { out[k] = DEFAULT_SETTINGS[k]; });
  readAll('Settings').forEach(function (r) {
    if (Object.prototype.hasOwnProperty.call(out, r.key)) out[r.key] = parseJson(r.value, out[r.key]);
  });
  return out;
}

var PLACEHOLDERS = ['name', 'tracking', 'amount', 'drive', 'site'];

/* An empty subject or message goes back to the original text. */
function cleanEmails(value) {
  var out = {};
  Object.keys(DEFAULT_SETTINGS.emails).forEach(function (kind) {
    var original = DEFAULT_SETTINGS.emails[kind];
    var mail = (value && value[kind]) || {};
    out[kind] = {
      subject: text(mail.subject, 150).replace(/\s+/g, ' ') || original.subject,
      body: text(mail.body, 2000).replace(/\r\n?/g, '\n') || original.body
    };
    (out[kind].subject + out[kind].body).replace(/\{(\w*)\}/g, function (all, name) {
      if (PLACEHOLDERS.indexOf(name) < 0) throw new AppError('INVALID', all + ' is not something the emails can fill in. Check the spelling.');
    });
  });
  return out;
}

function cleanSetting(key, value) {
  if (key === 'emails') return cleanEmails(value);
  if (SETTING_LENGTHS[key]) return text(value, SETTING_LENGTHS[key]);
  if (key === 'contactEmail') {
    var email = text(value, 200);
    if (email && !isEmail(email)) throw new AppError('INVALID', 'Enter a valid contact email.');
    return email;
  }
  if (/^color/.test(key)) {
    if (!/^#[0-9a-f]{6}$/i.test(String(value))) throw new AppError('INVALID', 'Colors must look like #1A2B3C.');
    return value;
  }
  if (/^font/.test(key)) {
    if (!/^[A-Za-z0-9 ]{1,50}$/.test(String(value))) throw new AppError('INVALID', 'Choose a font from the list.');
    return value;
  }
  if (key === 'logo' || key === 'headerImage') return /^[\w-]{10,100}$/.test(String(value)) ? value : '';
  if (key === 'headerAlign') return value === 'center' ? 'center' : 'left';
  if (key === 'corners') return ['square', 'soft', 'round'].indexOf(value) >= 0 ? value : 'soft';
  if (key === 'links') {
    return (Array.isArray(value) ? value : []).slice(0, 8).map(function (l) {
      return { label: text(l.label, 40), url: text(l.url, 300) };
    }).filter(function (l) { return l.label && /^https:\/\/[^\s"'<>]+$/.test(l.url); });
  }
}

function adminSaveSettings(data, admin) {
  var clean = {};
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (data.settings && data.settings[k] !== undefined) clean[k] = cleanSetting(k, data.settings[k]);
  });
  if (clean.emailSignature === '') throw new AppError('INVALID', 'The emails need a signature.');
  if (clean.siteName === '') throw new AppError('INVALID', 'The site needs a name.');
  return withLock(function () {
    var rows = readAll('Settings');
    var current = getSettings();
    var changed = Object.keys(clean).filter(function (k) { return JSON.stringify(current[k]) !== JSON.stringify(clean[k]); });
    changed.forEach(function (k) {
      var row = findBy(rows, 'key', k);
      var value = JSON.stringify(clean[k]);
      if (row) { row.value = value; updateRow('Settings', row); } else insertRow('Settings', { key: k, value: value });
    });
    if (changed.length) {
      log(admin.email, 'Changed appearance', '', changed.join(', '));
      CacheService.getScriptCache().remove('public');
    }
    return getSettings();
  });
}
