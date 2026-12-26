/* Images live in two private Drive folders: payment screenshots, and artwork for the site. */

function saveImage(dataUrl, folderProp, name) {
  var match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!match) throw new AppError('INVALID', 'Use a PNG, JPG or WebP image.');
  if (match[2].length * 0.75 > LIMITS.imageBytes) throw new AppError('INVALID', 'That image is too large.');
  var bytes = Utilities.base64Decode(match[2]);
  if (!hasImageSignature(bytes, match[1])) throw new AppError('INVALID', 'That file is not a valid image.');
  var blob = Utilities.newBlob(bytes, 'image/' + match[1], name + '.' + (match[1] === 'jpeg' ? 'jpg' : match[1]));
  return DriveApp.getFolderById(prop(folderProp)).createFile(blob).getId();
}

function hasImageSignature(bytes, type) {
  var signatures = { png: [0x89, 0x50, 0x4e, 0x47], jpeg: [0xff, 0xd8, 0xff], webp: [0x52, 0x49, 0x46, 0x46] };
  return signatures[type].every(function (b, i) { return (bytes[i] & 0xff) === b; });
}

function readImage(id) {
  var blob = DriveApp.getFileById(id).getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

/* Public, so it only serves files from the artwork folder and never a screenshot. */
function getAsset(id) {
  var missing = new AppError('NOT_FOUND', 'Image not found.');
  if (!/^[\w-]{10,100}$/.test(String(id || ''))) throw missing;
  var parents;
  try {
    parents = DriveApp.getFileById(id).getParents();
  } catch (err) {
    throw missing;
  }
  while (parents.hasNext()) {
    if (parents.next().getId() === prop('ASSETS_FOLDER_ID')) return { image: readImage(id) };
  }
  throw missing;
}

function adminUploadAsset(data, admin) {
  var id = saveImage(data.image, 'ASSETS_FOLDER_ID', 'artwork-' + Date.now());
  withLock(function () { log(admin.email, 'Uploaded image', id, ''); });
  return { id: id };
}
