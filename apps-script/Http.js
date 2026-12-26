/* Entry points of the web app. */

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'public';
  return respond(function () {
    if (action === 'public') return getPublicData();
    if (action === 'asset') return getAsset(e.parameter.id);
    throw new AppError('UNKNOWN', 'Unknown action.');
  });
}

function doPost(e) {
  return respond(function () {
    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (err) {
      throw new AppError('BAD_REQUEST', 'The request could not be read.');
    }
    var data = body.data || {};
    var open = { donate: donate, track: track };
    var restricted = {
      'admin.load': adminLoad,
      'admin.screenshot': adminScreenshot,
      'admin.review': adminReview,
      'admin.saveDrive': adminSaveDrive,
      'admin.saveSettings': adminSaveSettings,
      'admin.uploadAsset': adminUploadAsset,
      'admin.addAdmin': adminAddAdmin,
      'admin.removeAdmin': adminRemoveAdmin
    };
    if (Object.prototype.hasOwnProperty.call(open, body.action)) return open[body.action](data);
    if (Object.prototype.hasOwnProperty.call(restricted, body.action)) {
      return restricted[body.action](data, requireAdmin(body.token));
    }
    throw new AppError('UNKNOWN', 'Unknown action.');
  });
}

function respond(work) {
  var out;
  try {
    out = { ok: true, data: work() };
  } catch (err) {
    if (err instanceof AppError) {
      out = { ok: false, code: err.code, message: err.message };
    } else {
      console.error(err && err.stack ? err.stack : err);
      out = { ok: false, code: 'SERVER', message: 'Something went wrong on our side. Try again in a minute.' };
    }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
