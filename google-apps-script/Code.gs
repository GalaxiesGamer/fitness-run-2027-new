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

/** Run once from the editor: creates the tab and asks for permission. */
function setup() {
  getSheet_();
  Logger.log('Ready: ' + SpreadsheetApp.getActiveSpreadsheet().getName());
}

/** Opening the /exec link in a browser should show this. */
function doGet() {
  return reply_({ ok: true, event: 'fitness-run', message: 'fitness-run ready' });
}

function doPost(e) {
  if (!e || !e.parameter) return reply_({ ok: false, error: 'No form data. Submit from the website.' });
  var p = e.parameter;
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
function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
