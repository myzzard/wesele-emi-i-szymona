/**
 * Wesele Emilki i Szymona – zbieranie zdjęć od gości.
 * Backend Google Apps Script: zapisuje pliki gości do folderu na Dysku Google.
 *
 * KONFIGURACJA: wklej poniżej ID folderu z Dysku Google
 * (to ciąg znaków z adresu folderu: drive.google.com/drive/folders/<TO_JEST_ID>).
 */
var CONFIG = {
  FOLDER_ID: 'WKLEJ_TUTAJ_ID_FOLDERU',
  // Maksymalny rozmiar jednego pliku (w MB). Filmy z telefonu potrafią być duże.
  MAX_FILE_MB: 1024,
  // Po weselu ustaw na false, żeby zamknąć przyjmowanie zdjęć.
  UPLOADS_OPEN: true,
  // Czy tworzyć osobny podfolder dla każdego gościa (wg wpisanego imienia).
  FOLDER_PER_GUEST: true,
  // Galeria: goście widzą na stronie zdjęcia i filmy wgrane przez innych.
  // Wymaga udostępnienia folderu „każdy z linkiem” (robi to funkcja test()).
  GALLERY: true
};

var UPLOAD_URL_PREFIX = 'https://www.googleapis.com/upload/drive/v3/files?';

/** Strona dla gości (gdy strona jest serwowana bezpośrednio z Apps Script). */
function doGet(e) {
  if (e && e.parameter && e.parameter.status) {
    return json_({ ok: true, open: CONFIG.UPLOADS_OPEN });
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Zdjęcia z wesela Emilki i Szymona')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Wejście dla strony hostowanej osobno (np. GitHub Pages) – fetch POST. */
function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    return json_(api(req));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/** Wspólne API – wołane przez google.script.run albo przez doPost. */
function api(req) {
  if (req.action === 'list') return listGallery_(req);
  if (!CONFIG.UPLOADS_OPEN) throw new Error('Przyjmowanie zdjęć zostało już zamknięte. Dziękujemy!');
  if (req.action === 'init') return initUpload_(req);
  if (req.action === 'chunk') return uploadChunk_(req);
  if (req.action === 'note') return saveNote_(req);
  throw new Error('Nieznana akcja');
}

function initUpload_(req) {
  var mime = String(req.mimeType || '');
  var name = String(req.filename || 'plik');
  var size = Number(req.size);
  if (!/^(image|video)\//.test(mime) && !/\.(heic|heif|jpe?g|png|mov|mp4|m4v|webp|dng)$/i.test(name)) {
    throw new Error('Można przesyłać tylko zdjęcia i filmy.');
  }
  if (!(size > 0) || size > CONFIG.MAX_FILE_MB * 1024 * 1024) {
    throw new Error('Plik jest za duży (limit ' + CONFIG.MAX_FILE_MB + ' MB).');
  }
  var guest = cleanName_(req.guest) || 'Bez podpisu';
  var folderId = targetFolderId_(guest);
  var stamp = Utilities.formatDate(new Date(), 'Europe/Warsaw', 'yyyy-MM-dd_HH-mm-ss');
  var fileName = stamp + ' - ' + guest + ' - ' + cleanName_(name, 120);

  var res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': mime || 'application/octet-stream',
      'X-Upload-Content-Length': String(size)
    },
    payload: JSON.stringify({ name: fileName, parents: [folderId], description: 'Od: ' + guest }),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('Dysk Google odrzucił plik (' + res.getResponseCode() + ').');
  var headers = res.getAllHeaders(), location = '';
  for (var h in headers) if (String(h).toLowerCase() === 'location') location = String(headers[h]);
  if (location.indexOf(UPLOAD_URL_PREFIX) !== 0) throw new Error('Dysk Google nie zwrócił adresu przesyłania.');
  // Zwracamy cały adres sesji przesyłania (jest jednorazowy i ważny ok. tydzień).
  return { ok: true, uploadId: location };
}

function uploadChunk_(req) {
  var url = String(req.uploadId || '');
  if (url.indexOf(UPLOAD_URL_PREFIX) !== 0) throw new Error('Błędny identyfikator przesyłania.');
  var start = Number(req.start), total = Number(req.total);
  var bytes = Utilities.base64Decode(req.data);
  var end = start + bytes.length - 1;
  var res = UrlFetchApp.fetch(url, {
    method: 'put',
    contentType: 'application/octet-stream',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + total
    },
    payload: bytes,
    followRedirects: false,
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  if (code === 308) return { ok: true, done: false };
  if (code === 200 || code === 201) {
    try {
      var meta = JSON.parse(res.getContentText());
      addToGallery_({ id: meta.id, v: /^video\//.test(meta.mimeType) ? 1 : 0, g: cleanName_(req.guest) || '', ts: Date.now() });
    } catch (err) { console.warn('Galeria: ' + err); }
    return { ok: true, done: true };
  }
  throw new Error('Błąd zapisu na Dysku (' + code + ').');
}

/** Krótkie życzenia od gościa – zapisywane jako plik tekstowy. */
function saveNote_(req) {
  var text = String(req.text || '').slice(0, 5000).trim();
  if (!text) return { ok: true };
  var guest = cleanName_(req.guest) || 'Bez podpisu';
  var folder = DriveApp.getFolderById(targetFolderId_(guest));
  var stamp = Utilities.formatDate(new Date(), 'Europe/Warsaw', 'yyyy-MM-dd_HH-mm-ss');
  folder.createFile(stamp + ' - ' + guest + ' - zyczenia.txt', 'Od: ' + guest + '\n\n' + text, MimeType.PLAIN_TEXT);
  return { ok: true };
}

/* ===== Galeria ===== */
var GALLERY_CACHE_KEY = 'gallery';

function galleryFile_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('galleryFileId');
  if (id) { try { return DriveApp.getFileById(id); } catch (e) {} }
  var f = DriveApp.getFolderById(CONFIG.FOLDER_ID).createFile('_galeria (nie usuwac).json', '[]', 'application/json');
  props.setProperty('galleryFileId', f.getId());
  return f;
}

function readGallery_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(GALLERY_CACHE_KEY);
  if (hit) return JSON.parse(hit);
  var list = JSON.parse(galleryFile_().getBlob().getDataAsString() || '[]');
  var str = JSON.stringify(list);
  if (str.length < 95000) cache.put(GALLERY_CACHE_KEY, str, 60);
  return list;
}

function addToGallery_(entry) {
  if (!CONFIG.GALLERY) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var f = galleryFile_();
    var list = JSON.parse(f.getBlob().getDataAsString() || '[]');
    list.push(entry);
    f.setContent(JSON.stringify(list));
    CacheService.getScriptCache().remove(GALLERY_CACHE_KEY);
  } finally {
    lock.releaseLock();
  }
}

/** Zwraca najnowsze pliki (od końca), stronicowane. */
function listGallery_(req) {
  if (!CONFIG.GALLERY) return { ok: true, enabled: false, items: [], total: 0 };
  var trashed = trashedIds_();
  var list = readGallery_().filter(function (it) { return !trashed[it.id]; });
  var offset = Math.max(0, Number(req.offset) || 0);
  var limit = Math.min(100, Math.max(1, Number(req.limit) || 48));
  var items = list.slice().reverse().slice(offset, offset + limit);
  return { ok: true, enabled: true, items: items, total: list.length };
}

/**
 * Pliki przeniesione do kosza na Dysku nadal mają działające miniatury,
 * dlatego galeria pomija wszystko, co jest w koszu (lista odświeżana co minutę).
 * Pliki usunięte na stałe znikają same, bo nie da się już wczytać ich miniatur.
 */
function trashedIds_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('trashed');
  if (hit) return JSON.parse(hit);
  var ids = {}, pageToken = '';
  do {
    var url = 'https://www.googleapis.com/drive/v3/files?pageSize=1000&fields=nextPageToken,files(id)' +
      '&q=' + encodeURIComponent("trashed = true and (mimeType contains 'image/' or mimeType contains 'video/')") +
      (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    var res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) { console.warn('Kosz: ' + res.getContentText()); break; }
    var data = JSON.parse(res.getContentText());
    (data.files || []).forEach(function (f) { ids[f.id] = 1; });
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  var str = JSON.stringify(ids);
  if (str.length < 95000) cache.put('trashed', str, 60);
  return ids;
}

function targetFolderId_(guest) {
  if (!CONFIG.FOLDER_PER_GUEST) return CONFIG.FOLDER_ID;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties();
    var key = 'f:' + guest.toLowerCase();
    var cached = props.getProperty(key);
    if (cached) return cached;
    var parent = DriveApp.getFolderById(CONFIG.FOLDER_ID);
    var it = parent.getFoldersByName(guest);
    var folder = it.hasNext() ? it.next() : parent.createFolder(guest);
    props.setProperty(key, folder.getId());
    return folder.getId();
  } finally {
    lock.releaseLock();
  }
}

function cleanName_(s, max) {
  return String(s || '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 60);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Uruchom raz ręcznie w edytorze (▶), żeby nadać uprawnienia i sprawdzić folder. */
function test() {
  var folder = DriveApp.getFolderById(CONFIG.FOLDER_ID);
  Logger.log('Folder: ' + folder.getName());
  if (CONFIG.GALLERY) {
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    Logger.log('Folder udostępniony do oglądania (galeria włączona).');
    galleryFile_();
  }
  Logger.log('Token OK: ' + !!ScriptApp.getOAuthToken());
}
