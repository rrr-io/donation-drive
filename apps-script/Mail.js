/* Emails are a courtesy: a failed or skipped one never blocks a donation or a review. */

function mailReceived(row) {
  var details = [
    ['Tracking number', row.tracking],
    ['Drive', row.driveName],
    ['Amount declared', getSettings().currency + row.declaredAmount],
    ['Payment channel', mailText(row.channel)],
    ['Reference number', mailText(row.reference)],
    ['Sent on', row.submittedAt.slice(0, 16).replace('T', ' ') + ' UTC']
  ].filter(function (d) { return d[1]; }).map(function (d) { return d[0] + ': ' + d[1]; });
  return sendMail(row, 'We received your donation: ' + row.tracking,
    'This confirms that we received your donation details.\n\n' + details.join('\n') + '\n\n' +
    'This is not yet a confirmation of the payment. An admin will check it, and it is added to the public totals once verified.');
}

/* Anyone can type any address in the form, so text that contains a link is never emailed. */
function mailText(value) {
  var s = String(value).replace(/\s+/g, ' ').trim();
  return /:\/\/|www\.|[a-z0-9]\.[a-z]{2,}/i.test(s) ? '' : s;
}

function mailReviewed(row) {
  if (MailApp.getRemainingDailyQuota() <= LIMITS.emailsForConfirmations) return;
  if (row.status === STATUS.VERIFIED) {
    sendMail(row, 'Your donation is verified: ' + row.tracking,
      'We confirmed ' + getSettings().currency + row.verifiedAmount + ' for ' + row.driveName + '. ' +
      'It now counts toward the public totals. Thank you!');
  } else {
    sendMail(row, 'We could not verify your donation: ' + row.tracking,
      'We could not match donation ' + row.tracking + ' with a payment we received, so it is not in the totals. ' +
      'If you think this is a mistake, contact us with your tracking number.');
  }
}

/* Returns whether the email was handed to Google. */
function sendMail(row, subject, message) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    var name = getSettings().siteName;
    var site = prop('SITE_URL').replace(/\/+$/, '');
    var link = site ? '\n\nCheck its status: ' + site + '/track?number=' + row.tracking : '';
    var hello = ('Hi ' + mailText(row.donorName)).trim() + ',\n\n';
    MailApp.sendEmail({ to: row.email, subject: subject, name: name, body: hello + message + link + '\n\n' + name });
    return true;
  } catch (err) {
    console.warn('Email not sent for ' + row.tracking + ': ' + err);
    return false;
  }
}
