// 조원별 할 일의 체크, 낸 파일, 아카이브를 저장한다. 구글 시트의 확장 프로그램 > Apps Script 에 붙여넣고 웹 앱으로 배포한다.
// 이 파일은 틀이다. node tools/encrypt.mjs 가 아래 두 값을 채워 private/apps-script.gs 를 만든다. 그것을 붙여넣는다.
// 「기록」 시트에는 줄을 더하기만 하고 고치거나 지우지 않는다. 지금 상태는 이 기록을 처음부터 읽어 만든다.
const TOKEN = "__TOKEN__", FOLDER = "__FOLDER__";
const TYPES = ["check", "file", "link", "hide", "unhide", "archive", "restore"];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName("기록") || ss.insertSheet("기록");
}

function events_(sh) {
  const n = sh.getLastRow();
  return n ? sh.getRange(1, 1, n, 4).getDisplayValues().map((r, i) => Object.assign(JSON.parse(r[3]), { n: i + 1, t: r[0] })) : [];
}

function sub_(parent, name) {
  const found = parent.getFoldersByName(name);
  return found.hasNext() ? found.next() : parent.createFolder(name);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// 처음 한 번 편집기에서 실행해 권한을 승인한다
function 처음설정() {
  sheet_();
  const root = DriveApp.getFolderById(FOLDER);
  // 파일은 이 코드가 올리므로 링크로는 보기만 하게 한다
  root.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  sub_(root, "할 일");
}

function doGet() {
  return out_({ ok: true });
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.token !== TOKEN) return out_({ ok: false, error: "token" });
    if (b.type === "list") return out_({ ok: true, events: events_(sheet_()) });
    if (!TYPES.includes(b.type)) return out_({ ok: false, error: "type" });
    const ev = { type: b.type };
    ["task", "tasks", "on", "file", "name", "url"].forEach((k) => { if (b[k] !== undefined) ev[k] = b[k]; });
    const blob = b.type === "file" ? Utilities.newBlob(Utilities.base64Decode(b.data), b.mime || "application/octet-stream", b.name) : null;
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (blob) ev.id = sub_(sub_(DriveApp.getFolderById(FOLDER), "할 일"), String(b.label).slice(0, 150)).createFile(blob).getId();
      const sh = sheet_();
      // 앞의 ' 는 시트가 날짜나 수식으로 바꾸지 않게 한다
      sh.appendRow(["'" + new Date().toISOString(), b.type, "'" + String(b.label || "").slice(0, 500), "'" + JSON.stringify(ev)]);
      SpreadsheetApp.flush();
      return out_({ ok: true, events: events_(sh) });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}
