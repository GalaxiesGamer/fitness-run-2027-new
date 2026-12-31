/**
 * RUN INTO 2027 - registration backend.
 * Open from your Google Sheet (Extensions > Apps Script), paste this whole file,
 * run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Full steps are in README.md.
 */
var SHEET_NAME = 'Registrations';
var HEADERS = ['Registration Timestamp', 'Registration ID', 'Full Name', 'Mobile Number', 'Email Address',
  'Age', 'Gender', 'Run Category', 'T-shirt Size', 'Emergency Contact Number', 'Payment Status'];
var CATEGORIES = { Female: ['2 KM'], Male: ['5 KM', '10 KM'] };
var SIZES = ['S', 'M', 'L', 'XL'];

/* Payment screenshot upload */
var SCREENSHOT_HEADER = 'Payment Screenshot URL';
var SCREENSHOT_FOLDER = 'RUN INTO 2027 - Payment Screenshots';
var MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
var PENDING_VERIFICATION = 'Pending Verification';

/** Run once from the editor: creates the tab and Drive folder, and asks for permission. */
function setup() {
  screenshotColumn_(getSheet_());
  Logger.log('Screenshot folder: ' + getFolder_().getUrl());
  Logger.log('Ready: ' + SpreadsheetApp.getActiveSpreadsheet().getName());
}

/** Opening the /exec link in a browser should show this. */
function doGet() {
  return reply_({ ok: true, event: 'fitness-run', message: 'fitness-run ready' });
}

function doPost(e) {
  if (!e || !e.parameter) return reply_({ ok: false, error: 'No form data. Submit from the website.' });
  var p = e.parameter;
  if (p.action === 'uploadScreenshot') return uploadScreenshot_(p);
  var d = {
    id: text_(p.registrationId), name: text_(p.fullName), phone: text_(p.phone), email: text_(p.email),
    age: Number(p.age), gender: text_(p.gender), category: text_(p.category),
    size: text_(p.tshirtSize), emergency: text_(p.emergency)
  };
  var problem = validate_(d);
  if (problem) return reply_({ ok: false, error: problem });

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var sh = getSheet_();
    var row = [new Date(), safe_(d.id), safe_(d.name), safe_(d.phone), safe_(d.email), d.age,
      d.gender, d.category, d.size, safe_(d.emergency)];
    var last = sh.getLastRow();
    var rows = last > 1 ? sh.getRange(2, 1, last - 1, HEADERS.length).getDisplayValues() : [];

    for (var i = 0; i < rows.length; i++) {
      // Same ID: the person edited or retried. Update the row, keep its payment status.
      if (rows[i][1] === d.id) {
        sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
        SpreadsheetApp.flush();
        return success_(d.id, false);
      }
    }
    for (var j = 0; j < rows.length; j++) {
      // Same mobile and name: already registered, do not add a second row.
      if (rows[j][3] === d.phone && rows[j][2].toLowerCase() === d.name.toLowerCase()) {
        return success_(rows[j][1], true);
      }
    }
    sh.appendRow(row.concat('Pending'));
    SpreadsheetApp.flush();
    return success_(d.id, false);
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'Your registration could not be saved. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Saves a payment screenshot to Drive and links it to the participant's existing row.
 * Never adds a row, and never marks a payment as verified.
 */
function uploadScreenshot_(p) {
  var id = text_(p.registrationId), phone = text_(p.phone);
  if (!/^RIN27-[A-Z0-9]{6}$/.test(id) || !/^[6-9]\d{9}$/.test(phone)) {
    return fail_('Invalid registration details. Refresh the page.');
  }
  var data = String(p.fileData || '');
  if (!data) return fail_('Please choose a screenshot to upload.');
  if (data.length > Math.ceil(MAX_SCREENSHOT_BYTES / 3) * 4) return fail_('The image must be 5 MB or smaller.');

  try {
    var bytes = Utilities.base64Decode(data);
    if (bytes.length > MAX_SCREENSHOT_BYTES) return fail_('The image must be 5 MB or smaller.');
    var type = imageType_(bytes);
    if (!type) return fail_('Only JPG, JPEG and PNG images are accepted.');

    // Check the registration before writing anything to Drive.
    var sh = getSheet_();
    var found = findRow_(sh, id, phone);
    if (!found) return fail_('We could not find your registration. Please contact the organisers.');
    if (!canUpload_(found.status)) return fail_('Your payment has already been reviewed. Please contact the organisers.');

    // The name includes a fingerprint of the image, so a retry reuses the same file.
    var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes)
      .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
    var fileName = id + '_' + hash + (type === 'image/png' ? '.png' : '.jpg');
    var folder = getFolder_();
    var existing = folder.getFilesByName(fileName);
    var file = existing.hasNext() ? existing.next()
      : folder.createFile(Utilities.newBlob(bytes, type, fileName));

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      found = findRow_(sh, id, phone); // the sheet may have changed during the upload
      if (!found) return fail_('We could not find your registration. Please contact the organisers.');
      if (!canUpload_(found.status)) return fail_('Your payment has already been reviewed. Please contact the organisers.');
      sh.getRange(found.row, screenshotColumn_(sh)).setValue(file.getUrl());
      sh.getRange(found.row, HEADERS.indexOf('Payment Status') + 1).setValue(PENDING_VERIFICATION);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    return reply_({ ok: true, event: 'fitness-run', action: 'uploadScreenshot', registrationId: id,
      paymentStatus: PENDING_VERIFICATION });
  } catch (err) {
    console.error(err);
    return fail_('Your screenshot could not be saved. Please try again.');
  }
}

/** The participant's row, matched on both Registration ID and mobile number. */
function findRow_(sh, id, phone) {
  var last = sh.getLastRow();
  if (last < 2) return null;
  var rows = sh.getRange(2, 1, last - 1, HEADERS.length).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][1] === id && rows[i][3] === phone) {
      return { row: i + 2, status: rows[i][HEADERS.indexOf('Payment Status')] };
    }
  }
  return null;
}

/** A status the organiser has set (e.g. Verified, Paid) is never overwritten. */
function canUpload_(status) {
  return ['', 'pending', 'pending verification', 'rejected'].indexOf(status.trim().toLowerCase()) >= 0;
}

/** Finds the screenshot column by its heading; adds it after the last used column if missing. */
function screenshotColumn_(sh) {
  var last = sh.getLastColumn();
  var index = sh.getRange(1, 1, 1, last).getDisplayValues()[0].indexOf(SCREENSHOT_HEADER);
  if (index >= 0) return index + 1;
  if (sh.getMaxColumns() <= last) sh.insertColumnAfter(last);
  sh.getRange(1, last + 1).setValue(SCREENSHOT_HEADER);
  return last + 1;
}

/** The dedicated (private) Drive folder. Its ID is remembered, so renaming or moving it is safe. */
function getFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SCREENSHOT_FOLDER_ID');
  if (id) {
    try {
      var saved = DriveApp.getFolderById(id);
      if (!saved.isTrashed()) return saved;
    } catch (err) {
      console.warn(err);
    }
  }
  var folder = DriveApp.createFolder(SCREENSHOT_FOLDER);
  props.setProperty('SCREENSHOT_FOLDER_ID', folder.getId());
  return folder;
}

/** Looks at the first bytes of the file, not its name. */
function imageType_(bytes) {
  var head = bytes.slice(0, 4).map(function (b) { return b & 255; }).join(',');
  if (head.indexOf('255,216,255') === 0) return 'image/jpeg';
  if (head === '137,80,78,71') return 'image/png';
  return '';
}

function validate_(d) {
  var mobile = /^[6-9]\d{9}$/;
  if (!/^RIN27-[A-Z0-9]{6}$/.test(d.id)) return 'Invalid registration ID. Refresh the page.';
  if (d.name.length < 2) return 'Please enter your full name.';
  if (!mobile.test(d.phone)) return 'Enter a valid 10-digit mobile number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return 'Enter a valid email address.';
  if (!(d.age >= 5 && d.age <= 100)) return 'Enter an age between 5 and 100.';
  if (!CATEGORIES.hasOwnProperty(d.gender)) return 'Please contact the organisers to confirm your category.';
  if (CATEGORIES[d.gender].indexOf(d.category) < 0) return 'Please select a valid run category.';
  if (SIZES.indexOf(d.size) < 0) return 'Please select a T-shirt size.';
  if (!mobile.test(d.emergency) || d.emergency === d.phone) return 'Enter a different, valid emergency contact number.';
  return '';
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function text_(v) { return String(v || '').trim().slice(0, 100); }
/** Stops typed text from running as a spreadsheet formula. */
function safe_(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }
function success_(id, duplicate) {
  return reply_({ ok: true, event: 'fitness-run', registrationId: id, duplicate: duplicate });
}
function fail_(message) {
  return reply_({ ok: false, event: 'fitness-run', error: message });
}
function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
