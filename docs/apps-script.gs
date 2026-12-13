// ============================================================
//  VVBDX Studio — سكريبت استقبال البريفات
//  نسخة مرجعية. السكريبت اللي شغال فعلاً موجود في حسابك على
//  script.google.com. لو لزقت النسخة دي فوقه، لازم تدخل القيم
//  الأربعة تحت من جديد وتعمل Deploy بنسخة جديدة.
//  ملاحظة: النسخة اللي شغالة عندك دلوقتي فيها حد ٢٠ بريف في
//  الساعة، والنسخة دي مفيش فيها الحد ده.
// ============================================================

// ١) SHEET_ID — الـ ID بتاع الشيت.
//    تلاقيه في لينك الشيت: الجزء اللي بين /d/ و /edit
var SHEET_ID = 'PUT_SHEET_ID_HERE';

// ٢) FOLDER_ID — الـ ID بتاع فولدر الدرايف اللي اللوجوهات بتتحفظ جواه.
//    تلاقيه في لينك الفولدر: الجزء اللي بعد /folders/
var FOLDER_ID = 'PUT_FOLDER_ID_HERE';

// ٣) RECAPTCHA_SECRET — المفتاح السري بتاع reCAPTCHA v3.
//    ده سر: ميبانش في الصفحة ولا يتشير. مكانه هنا بس.
var RECAPTCHA_SECRET = 'PUT_RECAPTCHA_SECRET_HERE';

// ٤) MIN_SCORE — أقل درجة تتحسب مقبولة (من 0 لـ 1).
//    جوجل بتنصح تبدأ بـ 0.5 وتظبطها بعدين.
var MIN_SCORE = 0.3;

// لو الدرجة واطية أو التحقق فشل:
//   'flag'   = يكتب الصف ويحفظ الملف ويعلّمه للمراجعة
//   'reject' = يرفض الصف والملف خالص
var ON_LOW_SCORE = 'flag';

// اسم العملية اللي الصفحة بتبعت التوكن بيها
var RECAPTCHA_ACTION = 'brief';

var HEADERS = [
  'التاريخ',
  'الاسم',
  'اسم البيزنس',
  'رقم واتساب',
  'الإيميل',
  'المجال',
  'تفاصيل المجال',
  'الستايل',
  'الألوان',
  'الغرض',
  'أنواع التصاميم',
  'عدد التصاميم',
  'السعر',
  'الرفرنسات',
  'الملاحظات',
  'لينك اللوجو',
  'ملف اللوجو',
  'تحقق reCAPTCHA'
];

function doPost(e) {
  if (!RECAPTCHA_SECRET || RECAPTCHA_SECRET.indexOf('PUT_') === 0) {
    return reply({ ok: false, error: 'recaptcha secret not set' });
  }

  var d = readData(e);
  var check = verifyToken(d.token, d.action);
  var mark = check.ok ? ('سليم ' + check.score) : ('مراجعة ' + check.score + ' - ' + check.reasons.join(', '));

  if (!check.ok && ON_LOW_SCORE === 'reject') {
    return reply({
      ok: false,
      error: 'recaptcha',
      score: check.score,
      reasons: check.reasons
    });
  }

  var out = {
    ok: true,
    sheet: false,
    drive: false,
    recaptcha: check.ok,
    score: check.score,
    reasons: check.reasons,
    errors: []
  };
  var fileUrl = '';

  // ١) الدرايف: فولدر باسم العميل، وملف باسم العميل والبيزنس
  //    لو ده فشل، الصف في الشيت بيتكتب عادي.
  try {
    if (d.logoBase64) {
      if (String(d.logoBase64).length > 14000000) {
        throw new Error('logo too large');
      }
      var folder = clientFolder(d.name);
      var blob = Utilities.newBlob(
        Utilities.base64Decode(String(d.logoBase64)),
        d.logoMime || 'application/octet-stream',
        fileName(d.name, d.biz, d.logoName)
      );
      fileUrl = folder.createFile(blob).getUrl();
      out.drive = true;
    }
  } catch (err) {
    out.errors.push('drive: ' + err.message);
  }

  // ٢) الشيت: صف واحد لكل بريف
  //    لو ده فشل، الملف في الدرايف بيتحفظ عادي.
  try {
    var sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    ensureHeader(sh);

    var row = sh.getLastRow() + 1;
    // رقم الواتساب والسعر كنص، عشان الصفر اللي في أول الرقم ميتشالش
    sh.getRange(row, 4).setNumberFormat('@');
    sh.getRange(row, 13).setNumberFormat('@');

    sh.getRange(row, 1, 1, HEADERS.length).setValues([[
      stamp(), txt(d.name), txt(d.biz), txt(d.phone), txt(d.email),
      txt(d.sector), txt(d.sectorDetail), txt(d.style), txt(d.palette),
      txt(d.purpose), txt(d.types), txt(d.count), txt(d.price),
      long(d.refs), long(d.notes), txt(d.logoLink), fileUrl, mark
    ]]);
    out.sheet = true;
  } catch (err) {
    out.errors.push('sheet: ' + err.message);
  }

  out.ok = out.sheet || out.drive;
  return reply(out);
}

function doGet() {
  return reply({ ok: true, message: 'This endpoint receives website briefs only.' });
}

// بيكتب أو يصلّح صف العناوين، وكمان بيضيف العمود الأخير لو الشيت قديم
function ensureHeader(sh) {
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    return;
  }
  var have = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (String(have[HEADERS.length - 1] || '') !== HEADERS[HEADERS.length - 1]) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
}

// زرار التجربة: بيكتب صف اختبار وملف اختبار من غير توكن
function testSetup() {
  var sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  ensureHeader(sh);
  var folder = clientFolder('اختبار');
  var f = folder.createFile(
    Utilities.newBlob('test', 'text/plain', 'اختبار - لوجو.txt')
  );
  var row = sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, HEADERS.length).setValues([[
    stamp(), 'اختبار', 'اختبار', '01000000000', '', '', '', '', '', '',
    '', '', '0 ج', '', 'test row from testSetup', '', f.getUrl(), 'اختبار'
  ]]);
  return 'OK: test row and test file created.';
}

// بيتحقق من التوكن مع جوجل. مبيوقفش التنفيذ لو حصل خطأ.
function verifyToken(token, action) {
  if (!token) {
    return { ok: false, score: 0, reasons: ['no token'] };
  }
  try {
    var res = UrlFetchApp.fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'post',
      payload: { secret: RECAPTCHA_SECRET, response: String(token) },
      muteHttpExceptions: true
    });
    var body = JSON.parse(res.getContentText());
    var reasons = [];
    var score = typeof body.score === 'number' ? body.score : 0;
    if (!body.success) {
      reasons.push('verification failed');
      if (body['error-codes']) reasons.push(body['error-codes'].join(' '));
    }
    if (body.action && action && body.action !== action) {
      reasons.push('action mismatch');
    }
    if (body.success && score < MIN_SCORE) {
      reasons.push('low score');
    }
    return { ok: reasons.length === 0, score: score, reasons: reasons };
  } catch (err) {
    return { ok: false, score: 0, reasons: ['verify failed: ' + err.message] };
  }
}

function readData(e) {
  var out = {};
  if (e && e.postData && e.postData.contents) {
    try { out = JSON.parse(e.postData.contents); } catch (err) { out = {}; }
  }
  if (e && e.parameter) {
    for (var k in e.parameter) {
      if (!(k in out)) out[k] = e.parameter[k];
    }
  }
  return out;
}

function reply(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function clientFolder(name) {
  var parent = DriveApp.getFolderById(FOLDER_ID);
  var safe = clean(name) || 'عميل بدون اسم';
  var found = parent.getFoldersByName(safe);
  return found.hasNext() ? found.next() : parent.createFolder(safe);
}

function fileName(name, biz, original) {
  var base = clean(name) || 'عميل';
  var b = clean(biz);
  if (b) base = base + ' - ' + b;
  base = base + ' - لوجو';
  if (base.length > 100) base = base.substring(0, 100);
  return base + '.' + extOf(original);
}

function extOf(original) {
  var m = String(original || '').match(/\.([a-z0-9]{2,5})$/i);
  var ext = m ? m[1].toLowerCase() : 'png';
  var ok = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'pdf', 'ai', 'psd', 'eps'];
  if (ok.indexOf(ext) < 0) ext = 'png';
  return ext === 'jpeg' ? 'jpg' : ext;
}

function clean(v) {
  return String(v == null ? '' : v)
    .replace(/[\\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function txt(v) {
  return clean(v).substring(0, 500);
}

function long(v) {
  return String(v == null ? '' : v).trim().substring(0, 2000);
}

function stamp() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
}
