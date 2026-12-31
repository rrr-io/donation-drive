/*
 * Emails are a courtesy: a failed or skipped one never blocks a donation or a review.
 * The words come from Admin > Appearance > Emails. The details and the status link are always added.
 */

function mailReceived(row) {
  return sendMail('received', row);
}

function mailReviewed(row) {
  if (MailApp.getRemainingDailyQuota() <= LIMITS.emailsForConfirmations) return;
  sendMail(row.status === STATUS.VERIFIED ? 'verified' : 'rejected', row);
}

/* Returns whether the email was handed to Google. */
function sendMail(kind, row) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    var settings = getSettings();
    var mail = composeMail(kind, row, settings, prop('SITE_URL').replace(/\/+$/, ''));
    var message = { to: row.email, subject: mail.subject, name: settings.emailSignature, body: mail.body };
    if (settings.contactEmail) message.replyTo = settings.contactEmail;
    MailApp.sendEmail(message);
    return true;
  } catch (err) {
    console.warn('Email not sent for ' + row.tracking + ': ' + err);
    return false;
  }
}

/* src/lib/emails.js builds the preview the same way (a test compares them). */
function composeMail(kind, row, settings, site) {
  var values = {
    name: mailText(row.donorName),
    tracking: row.tracking,
    amount: settings.currency + (kind === 'verified' ? row.verifiedAmount : row.declaredAmount),
    drive: row.driveName,
    site: settings.siteName
  };
  var details = [['Tracking number', row.tracking]];
  if (kind === 'received') {
    details.push(
      ['Drive', row.driveName],
      ['Amount declared', values.amount],
      ['Payment channel', mailText(row.channel)],
      ['Reference number', mailText(row.reference)],
      ['Sent on', row.submittedAt.slice(0, 16).replace('T', ' ') + ' UTC']
    );
  }
  var parts = [
    fillTemplate(settings.emails[kind].body, values),
    /* Not last: Gmail hides an ending that is the same in every email. The link differs each time. */
    settings.emailSignature,
    details.filter(function (d) { return d[1]; }).map(function (d) { return d[0] + ': ' + d[1]; }).join('\n')
  ];
  if (site) parts.push('Check its status: ' + site + '/track?number=' + row.tracking);
  return { subject: fillTemplate(settings.emails[kind].subject, values), body: parts.join('\n\n') };
}

/* One pass, so a placeholder typed by a donor is never filled in. "Hi {name}," without a name becomes "Hi,". */
function fillTemplate(template, values) {
  return template.replace(/( ?)\{(\w+)\}/g, function (all, space, key) {
    if (!Object.prototype.hasOwnProperty.call(values, key)) return all;
    return values[key] === '' ? '' : space + values[key];
  });
}

/* Anyone can type any address in the form, so text that contains a link is never emailed. */
function mailText(value) {
  var s = String(value).replace(/\s+/g, ' ').trim();
  return /:\/\/|www\.|[a-z0-9]\.[a-z]{2,}/i.test(s) ? '' : s;
}
