/**
 * Human Egg: hotel register → Google Sheet.
 * Paste into Extensions › Apps Script of the spreadsheet, then Deploy › New deployment ›
 * Web app (Execute as: Me, Who has access: Anyone). Put the /exec URL in main.js (SHEET_URL).
 */
const SHEET_NAME = 'Register';
const COLS = ['Received', 'Type', 'Name', 'City / country', 'Wants', 'Message', 'Email', 'Phone / Instagram', 'Addressed to', 'Page'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(COLS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold');
    }
    const p = (e && e.parameter) || {};
    // keep cells as plain text so nobody can inject a formula through the form
    const clean = v => {
      v = String(v == null ? '' : v).slice(0, 2000);
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    };
    sh.appendRow([new Date(), clean(p.type), clean(p.name), clean(p.city), clean(p.wants), clean(p.message),
                  clean(p.email), clean(p.phone), clean(p.to), clean(p.page)]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('Human Egg register is listening.');
}
