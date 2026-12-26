/* Emails are a courtesy: a failed or skipped one never blocks a donation or a review. */

function mailReceived(row) {
  sendMail(row, 'We received your donation: ' + row.tracking,
    'Your tracking number is ' + row.tracking + '.\n\n' +
    'An admin will compare your payment with the details you sent. ' +
    'Your donation is added to the public totals once it is verified.');
}

function mailReviewed(row) {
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

function sendMail(row, subject, message) {
  if (!row.email) return;
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    var name = getSettings().siteName;
    var site = prop('SITE_URL').replace(/\/+$/, '');
    var link = site ? '\n\nCheck its status: ' + site + '/track?number=' + row.tracking : '';
    MailApp.sendEmail({ to: row.email, subject: subject, name: name, body: 'Hi ' + row.donorName + ',\n\n' + message + link + '\n\n' + name });
  } catch (err) {
    console.warn('Email not sent for ' + row.tracking + ': ' + err);
  }
}
