/* =========================================================
   VVBDX Studio — studio logic: state -> preview -> price -> brief
   No API keys, no network calls. Everything runs in the browser.
   ========================================================= */
(function () {
  'use strict';

  document.documentElement.classList.remove('no-js');

  /* ---------- the two settings you may need to change ----------
     SHEET_ENDPOINT      the Apps Script /exec URL that writes the
                         Sheet row and saves the logo to Drive.
     RECAPTCHA_SITE_KEY  the PUBLIC reCAPTCHA key. Empty for now:
                         it gets filled once the site has a domain.
     ------------------------------------------------------------ */
  var SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwZB7rMC2Py7YOsuSOpYdCJVvsYBvAoNqykgu8UIizAC49ZCjRpJaxFW-OsNglIb3Hw/exec';
  var RECAPTCHA_SITE_KEY = '';
  var RECAPTCHA_ACTION = 'brief';

  /* ---------- pricing (his table, already 30% off) ---------- */
  var PRICES = { 1: 560, 4: 490, 8: 420, 10: 420, 15: 385, 20: 350, 30: 315 };

  var BIZ = {
    restaurant:  { label: 'مطعم',           kick: 'مطعم',       h: 'عرض الأسبوع',      p: 'طعم البيت في طبق، كل يوم',     cta: 'اطلب دلوقتي',  url: '@yourbrand', form: 'مطعم' },
    roastery:    { label: 'مطحنة بن',       kick: 'مطحنة بن',   h: 'بن مختص',          p: 'تحميص طازة كل أسبوع',          cta: 'اطلب بنك',     url: '@yourbrand', form: 'مطحنة بن' },
    cafe:        { label: 'كافيه',          kick: 'كافيه',      h: 'قهوة الصبح',       p: 'جلسة هادية وقهوة على مزاجك',   cta: 'شوف الجديد',   url: '@yourbrand', form: 'كافيه' },
    accessories: { label: 'متجر إكسسوارات', kick: 'إكسسوارات',  h: 'وصل الجديد',       p: 'قطع محدودة، اختار اللي يعجبك', cta: 'شوف الكوليكشن', url: '@yourbrand', form: 'متجر إكسسوارات' },
    clothing:    { label: 'متجر هدوم',      kick: 'هدوم',       h: 'كولكشن الشتاء',    p: 'قطن مريح ومقاسات لكل الأجسام', cta: 'تسوّق دلوقتي', url: '@yourbrand', form: 'متجر هدوم' },
    other:       { label: 'مجال تاني',      kick: 'بيزنسك',     h: 'شكل يليق بشغلك',   p: 'هوية واضحة ورسالة توصل',       cta: 'ابدأ',         url: '@yourbrand', form: 'مجال تاني' }
  };

  var COPY = {
    restaurant:  { promo: ['خصم ٢٠٪', 'توصيل مجاني', 'عرض الغدا', 'طبق اليوم', '٢ في ١', 'آخر يوم'], quote: ['طعم البيت', 'كل حاجة طازة', 'مشويات على الفحم', 'الطبق اللي بتحبه', 'أكل بيفرّح', 'سفرة مليانة'] },
    roastery:    { promo: ['خصم ١٥٪', 'تحميص طازة', 'عرض الكيلو', 'اشترك ووفّر', 'تجربة مجانية', 'آخر كمية'], quote: ['بن مختص', 'تحميص كل أسبوع', 'ريحة الصبح', 'حبة بحبة', 'من المزرعة للفنجان', 'درجة تحميصك'] },
    cafe:        { promo: ['عرض الفطار', 'خصم ٢٥٪', '١ + ١', 'عرض الطلبة', 'قهوة الصبح', 'آخر الأسبوع'], quote: ['قهوة على مزاجك', 'جلسة هادية', 'حلويات البيت', 'مكانك المفضل', 'بين الشغل والراحة', 'قهوة مختصة'] },
    accessories: { promo: ['خصم ٣٠٪', 'وصل الجديد', 'قطعة واحدة', 'توصيل مجاني', 'عرض الأسبوع', 'هدية'], quote: ['تفاصيل صغيرة', 'ستايلك إنت', 'قطع محدودة', 'كل قطعة حكاية', 'إطلالة مختلفة', 'خامات مختارة'] },
    clothing:    { promo: ['خصم ٤٠٪', 'كولكشن جديد', '٢ في ١', 'مقاسات لكل حد', 'عرض الشتاء', 'آخر قطع'], quote: ['قطن ١٠٠٪', 'مريح وانيق', 'ستايل يومي', 'خامة تلمسها', 'مقاسك موجود', 'كولكشن الشتاء'] },
    other:       { promo: ['خصم ٢٠٪', 'عرض خاص', 'ابدأ دلوقتي', 'استشارة مجانية', 'باقة مميزة', 'لفترة محدودة'], quote: ['شغل يفرق', 'تفاصيل مدروسة', 'جودة قبل الكمية', 'سمعتك تهمنا', 'خطوة بخطوة', 'خدمة تستاهل'] }
  };


  /* ---------- feed photos: one set per named sector (illustrative samples) ---------- */
  var PHOTOS = {
    restaurant:  ['assets/img/feed/restaurant-1.webp','assets/img/feed/restaurant-2.webp','assets/img/feed/restaurant-3.webp','assets/img/feed/restaurant-4.webp','assets/img/feed/restaurant-5.webp','assets/img/feed/restaurant-6.webp'],
    roastery:    ['assets/img/feed/roastery-1.webp','assets/img/feed/roastery-2.webp','assets/img/feed/roastery-3.webp','assets/img/feed/roastery-4.webp','assets/img/feed/roastery-5.webp','assets/img/feed/roastery-6.webp'],
    cafe:        ['assets/img/feed/cafe-1.webp','assets/img/feed/cafe-2.webp','assets/img/feed/cafe-3.webp','assets/img/feed/cafe-4.webp','assets/img/feed/cafe-5.webp','assets/img/feed/cafe-6.webp'],
    accessories: ['assets/img/feed/accessories-1.webp','assets/img/feed/accessories-2.webp','assets/img/feed/accessories-3.webp','assets/img/feed/accessories-4.webp','assets/img/feed/accessories-5.webp','assets/img/feed/accessories-6.webp'],
    clothing:    ['assets/img/feed/clothing-1.webp','assets/img/feed/clothing-2.webp','assets/img/feed/clothing-3.webp','assets/img/feed/clothing-4.webp','assets/img/feed/clothing-5.webp','assets/img/feed/clothing-6.webp']
  };


  /* style-specific artwork: the post visuals themselves change with the style */
  var ART = {
    roastery: {
      minimal: ['assets/img/feed/roastery-minimal-1.webp','assets/img/feed/roastery-minimal-2.webp','assets/img/feed/roastery-minimal-3.webp','assets/img/feed/roastery-minimal-4.webp','assets/img/feed/roastery-minimal-5.webp','assets/img/feed/roastery-minimal-6.webp'],
      luxury: ['assets/img/feed/roastery-luxury-1.webp','assets/img/feed/roastery-luxury-2.webp','assets/img/feed/roastery-luxury-3.webp','assets/img/feed/roastery-luxury-4.webp','assets/img/feed/roastery-luxury-5.webp','assets/img/feed/roastery-luxury-6.webp'],
      bold: ['assets/img/feed/roastery-bold-1.webp','assets/img/feed/roastery-bold-2.webp','assets/img/feed/roastery-bold-3.webp','assets/img/feed/roastery-bold-4.webp','assets/img/feed/roastery-bold-5.webp','assets/img/feed/roastery-bold-6.webp'],
      '3d': ['assets/img/feed/roastery-3d-1.webp','assets/img/feed/roastery-3d-2.webp','assets/img/feed/roastery-3d-3.webp','assets/img/feed/roastery-3d-4.webp','assets/img/feed/roastery-3d-5.webp','assets/img/feed/roastery-3d-6.webp'],
      retro: ['assets/img/feed/roastery-retro-1.webp','assets/img/feed/roastery-retro-2.webp','assets/img/feed/roastery-retro-3.webp','assets/img/feed/roastery-retro-4.webp','assets/img/feed/roastery-retro-5.webp','assets/img/feed/roastery-retro-6.webp'],
      cinematic: ['assets/img/feed/roastery-cinematic-1.webp','assets/img/feed/roastery-cinematic-2.webp','assets/img/feed/roastery-cinematic-3.webp','assets/img/feed/roastery-cinematic-4.webp','assets/img/feed/roastery-cinematic-5.webp','assets/img/feed/roastery-cinematic-6.webp'],
      surreal: ['assets/img/feed/roastery-surreal-1.webp','assets/img/feed/roastery-surreal-2.webp','assets/img/feed/roastery-surreal-3.webp','assets/img/feed/roastery-surreal-4.webp','assets/img/feed/roastery-surreal-5.webp','assets/img/feed/roastery-surreal-6.webp'],
      flatlay: ['assets/img/feed/roastery-flatlay-1.webp','assets/img/feed/roastery-flatlay-2.webp','assets/img/feed/roastery-flatlay-3.webp','assets/img/feed/roastery-flatlay-4.webp','assets/img/feed/roastery-flatlay-5.webp','assets/img/feed/roastery-flatlay-6.webp'],
      collage: ['assets/img/feed/roastery-collage-1.webp','assets/img/feed/roastery-collage-2.webp','assets/img/feed/roastery-collage-3.webp','assets/img/feed/roastery-collage-4.webp','assets/img/feed/roastery-collage-5.webp','assets/img/feed/roastery-collage-6.webp']
    },
    cafe: {
      minimal: ['assets/img/feed/cafe-minimal-1.webp','assets/img/feed/cafe-minimal-2.webp','assets/img/feed/cafe-minimal-3.webp','assets/img/feed/cafe-minimal-4.webp','assets/img/feed/cafe-minimal-5.webp','assets/img/feed/cafe-minimal-6.webp'],
      luxury: ['assets/img/feed/cafe-luxury-1.webp','assets/img/feed/cafe-luxury-2.webp','assets/img/feed/cafe-luxury-3.webp','assets/img/feed/cafe-luxury-4.webp','assets/img/feed/cafe-luxury-5.webp','assets/img/feed/cafe-luxury-6.webp'],
      bold: ['assets/img/feed/cafe-bold-1.webp','assets/img/feed/cafe-bold-2.webp','assets/img/feed/cafe-bold-3.webp','assets/img/feed/cafe-bold-4.webp','assets/img/feed/cafe-bold-5.webp','assets/img/feed/cafe-bold-6.webp'],
      '3d': ['assets/img/feed/cafe-3d-1.webp','assets/img/feed/cafe-3d-2.webp','assets/img/feed/cafe-3d-3.webp','assets/img/feed/cafe-3d-4.webp','assets/img/feed/cafe-3d-5.webp','assets/img/feed/cafe-3d-6.webp'],
      retro: ['assets/img/feed/cafe-retro-1.webp','assets/img/feed/cafe-retro-2.webp','assets/img/feed/cafe-retro-3.webp','assets/img/feed/cafe-retro-4.webp','assets/img/feed/cafe-retro-5.webp','assets/img/feed/cafe-retro-6.webp'],
      cinematic: ['assets/img/feed/cafe-cinematic-1.webp','assets/img/feed/cafe-cinematic-2.webp','assets/img/feed/cafe-cinematic-3.webp','assets/img/feed/cafe-cinematic-4.webp','assets/img/feed/cafe-cinematic-5.webp','assets/img/feed/cafe-cinematic-6.webp'],
      surreal: ['assets/img/feed/cafe-surreal-1.webp','assets/img/feed/cafe-surreal-2.webp','assets/img/feed/cafe-surreal-3.webp','assets/img/feed/cafe-surreal-4.webp','assets/img/feed/cafe-surreal-5.webp','assets/img/feed/cafe-surreal-6.webp'],
      flatlay: ['assets/img/feed/cafe-flatlay-1.webp','assets/img/feed/cafe-flatlay-2.webp','assets/img/feed/cafe-flatlay-3.webp','assets/img/feed/cafe-flatlay-4.webp','assets/img/feed/cafe-flatlay-5.webp','assets/img/feed/cafe-flatlay-6.webp'],
      collage: ['assets/img/feed/cafe-collage-1.webp','assets/img/feed/cafe-collage-2.webp','assets/img/feed/cafe-collage-3.webp','assets/img/feed/cafe-collage-4.webp','assets/img/feed/cafe-collage-5.webp','assets/img/feed/cafe-collage-6.webp']
    },
    accessories: {
      minimal: ['assets/img/feed/accessories-minimal-1.webp','assets/img/feed/accessories-minimal-2.webp','assets/img/feed/accessories-minimal-3.webp','assets/img/feed/accessories-minimal-4.webp','assets/img/feed/accessories-minimal-5.webp','assets/img/feed/accessories-minimal-6.webp'],
      luxury: ['assets/img/feed/accessories-luxury-1.webp','assets/img/feed/accessories-luxury-2.webp','assets/img/feed/accessories-luxury-3.webp','assets/img/feed/accessories-luxury-4.webp','assets/img/feed/accessories-luxury-5.webp','assets/img/feed/accessories-luxury-6.webp'],
      bold: ['assets/img/feed/accessories-bold-1.webp','assets/img/feed/accessories-bold-2.webp','assets/img/feed/accessories-bold-3.webp','assets/img/feed/accessories-bold-4.webp','assets/img/feed/accessories-bold-5.webp','assets/img/feed/accessories-bold-6.webp'],
      '3d': ['assets/img/feed/accessories-3d-1.webp','assets/img/feed/accessories-3d-2.webp','assets/img/feed/accessories-3d-3.webp','assets/img/feed/accessories-3d-4.webp','assets/img/feed/accessories-3d-5.webp','assets/img/feed/accessories-3d-6.webp'],
      retro: ['assets/img/feed/accessories-retro-1.webp','assets/img/feed/accessories-retro-2.webp','assets/img/feed/accessories-retro-3.webp','assets/img/feed/accessories-retro-4.webp','assets/img/feed/accessories-retro-5.webp','assets/img/feed/accessories-retro-6.webp'],
      cinematic: ['assets/img/feed/accessories-cinematic-1.webp','assets/img/feed/accessories-cinematic-2.webp','assets/img/feed/accessories-cinematic-3.webp','assets/img/feed/accessories-cinematic-4.webp','assets/img/feed/accessories-cinematic-5.webp','assets/img/feed/accessories-cinematic-6.webp'],
      surreal: ['assets/img/feed/accessories-surreal-1.webp','assets/img/feed/accessories-surreal-2.webp','assets/img/feed/accessories-surreal-3.webp','assets/img/feed/accessories-surreal-4.webp','assets/img/feed/accessories-surreal-5.webp','assets/img/feed/accessories-surreal-6.webp'],
      flatlay: ['assets/img/feed/accessories-flatlay-1.webp','assets/img/feed/accessories-flatlay-2.webp','assets/img/feed/accessories-flatlay-3.webp','assets/img/feed/accessories-flatlay-4.webp','assets/img/feed/accessories-flatlay-5.webp','assets/img/feed/accessories-flatlay-6.webp'],
      collage: ['assets/img/feed/accessories-collage-1.webp','assets/img/feed/accessories-collage-2.webp','assets/img/feed/accessories-collage-3.webp','assets/img/feed/accessories-collage-4.webp','assets/img/feed/accessories-collage-5.webp','assets/img/feed/accessories-collage-6.webp']
    },
    restaurant: {
      minimal: ['assets/img/feed/restaurant-minimal-1.webp','assets/img/feed/restaurant-minimal-2.webp','assets/img/feed/restaurant-minimal-3.webp','assets/img/feed/restaurant-minimal-4.webp','assets/img/feed/restaurant-minimal-5.webp','assets/img/feed/restaurant-minimal-6.webp'],
      luxury: ['assets/img/feed/restaurant-luxury-1.webp','assets/img/feed/restaurant-luxury-2.webp','assets/img/feed/restaurant-luxury-3.webp','assets/img/feed/restaurant-luxury-4.webp','assets/img/feed/restaurant-luxury-5.webp','assets/img/feed/restaurant-luxury-6.webp'],
      bold: ['assets/img/feed/restaurant-bold-1.webp','assets/img/feed/restaurant-bold-2.webp','assets/img/feed/restaurant-bold-3.webp','assets/img/feed/restaurant-bold-4.webp','assets/img/feed/restaurant-bold-5.webp','assets/img/feed/restaurant-bold-6.webp'],
      '3d': ['assets/img/feed/restaurant-3d-1.webp','assets/img/feed/restaurant-3d-2.webp','assets/img/feed/restaurant-3d-3.webp','assets/img/feed/restaurant-3d-4.webp','assets/img/feed/restaurant-3d-5.webp','assets/img/feed/restaurant-3d-6.webp'],
      retro: ['assets/img/feed/restaurant-retro-1.webp','assets/img/feed/restaurant-retro-2.webp','assets/img/feed/restaurant-retro-3.webp','assets/img/feed/restaurant-retro-4.webp','assets/img/feed/restaurant-retro-5.webp','assets/img/feed/restaurant-retro-6.webp'],
      cinematic: ['assets/img/feed/restaurant-cinematic-1.webp','assets/img/feed/restaurant-cinematic-2.webp','assets/img/feed/restaurant-cinematic-3.webp','assets/img/feed/restaurant-cinematic-4.webp','assets/img/feed/restaurant-cinematic-5.webp','assets/img/feed/restaurant-cinematic-6.webp'],
      surreal: ['assets/img/feed/restaurant-surreal-1.webp','assets/img/feed/restaurant-surreal-2.webp','assets/img/feed/restaurant-surreal-3.webp','assets/img/feed/restaurant-surreal-4.webp','assets/img/feed/restaurant-surreal-5.webp','assets/img/feed/restaurant-surreal-6.webp'],
      flatlay: ['assets/img/feed/restaurant-flatlay-1.webp','assets/img/feed/restaurant-flatlay-2.webp','assets/img/feed/restaurant-flatlay-3.webp','assets/img/feed/restaurant-flatlay-4.webp','assets/img/feed/restaurant-flatlay-5.webp','assets/img/feed/restaurant-flatlay-6.webp'],
      collage: ['assets/img/feed/restaurant-collage-1.webp','assets/img/feed/restaurant-collage-2.webp','assets/img/feed/restaurant-collage-3.webp','assets/img/feed/restaurant-collage-4.webp','assets/img/feed/restaurant-collage-5.webp','assets/img/feed/restaurant-collage-6.webp']
    },
    clothing: {
      minimal: ['assets/img/feed/clothing-minimal-1.webp','assets/img/feed/clothing-minimal-2.webp','assets/img/feed/clothing-minimal-3.webp','assets/img/feed/clothing-minimal-4.webp','assets/img/feed/clothing-minimal-5.webp','assets/img/feed/clothing-minimal-6.webp'],
      luxury: ['assets/img/feed/clothing-luxury-1.webp','assets/img/feed/clothing-luxury-2.webp','assets/img/feed/clothing-luxury-3.webp','assets/img/feed/clothing-luxury-4.webp','assets/img/feed/clothing-luxury-5.webp','assets/img/feed/clothing-luxury-6.webp'],
      bold: ['assets/img/feed/clothing-bold-1.webp','assets/img/feed/clothing-bold-2.webp','assets/img/feed/clothing-bold-3.webp','assets/img/feed/clothing-bold-4.webp','assets/img/feed/clothing-bold-5.webp','assets/img/feed/clothing-bold-6.webp'],
      '3d': ['assets/img/feed/clothing-3d-1.webp','assets/img/feed/clothing-3d-2.webp','assets/img/feed/clothing-3d-3.webp','assets/img/feed/clothing-3d-4.webp','assets/img/feed/clothing-3d-5.webp','assets/img/feed/clothing-3d-6.webp'],
      retro: ['assets/img/feed/clothing-retro-1.webp','assets/img/feed/clothing-retro-2.webp','assets/img/feed/clothing-retro-3.webp','assets/img/feed/clothing-retro-4.webp','assets/img/feed/clothing-retro-5.webp','assets/img/feed/clothing-retro-6.webp'],
      cinematic: ['assets/img/feed/clothing-cinematic-1.webp','assets/img/feed/clothing-cinematic-2.webp','assets/img/feed/clothing-cinematic-3.webp','assets/img/feed/clothing-cinematic-4.webp','assets/img/feed/clothing-cinematic-5.webp','assets/img/feed/clothing-cinematic-6.webp'],
      surreal: ['assets/img/feed/clothing-surreal-1.webp','assets/img/feed/clothing-surreal-2.webp','assets/img/feed/clothing-surreal-3.webp','assets/img/feed/clothing-surreal-4.webp','assets/img/feed/clothing-surreal-5.webp','assets/img/feed/clothing-surreal-6.webp'],
      flatlay: ['assets/img/feed/clothing-flatlay-1.webp','assets/img/feed/clothing-flatlay-2.webp','assets/img/feed/clothing-flatlay-3.webp','assets/img/feed/clothing-flatlay-4.webp','assets/img/feed/clothing-flatlay-5.webp','assets/img/feed/clothing-flatlay-6.webp'],
      collage: ['assets/img/feed/clothing-collage-1.webp','assets/img/feed/clothing-collage-2.webp','assets/img/feed/clothing-collage-3.webp','assets/img/feed/clothing-collage-4.webp','assets/img/feed/clothing-collage-5.webp','assets/img/feed/clothing-collage-6.webp']
    }
  };
  function artSet() {
    return (ART[state.biz] && ART[state.biz][state.style]) || null;
  }

  var NOTE_PHOTO = 'الصور اللي جوه المثال نماذج من نفس المجال، مش صور شغلك. صورك إنت اللي بتتحط في نفس المكان بعد البريفت، وبتتشال لو مش عايزها.';
  var NOTE_BLANK = 'المربعات دي فاضية عن قصد: «مجال تاني» لسه من غير صور، لأننا مش بنخترع مجال. صور شغلك إنت هي اللي بتتحط مكانها.';

  var STYLE_LABEL = { minimal: 'مينيمال هادي', luxury: 'فخم', bold: 'جريء', '3d': 'ثلاثي الأبعاد', retro: 'ريترو / فينتاج', cinematic: 'سينمائي', surreal: 'سريالي (حجم عملاق)', flatlay: 'تصوير من فوق', collage: 'كولاج' };
  var PAL_LABEL   = { warm: 'دافئ ترابي', trust: 'أزرق ثقة', nature: 'أخضر طبيعي', noir: 'أسود وذهبي', bold: 'بنفسجي جريء', pastel: 'باستيل هادي' };
  var PURPOSE_LABEL = { promo: 'دعائي', aesthetic: 'جمالي', both: 'دعائي وجمالي' };
  var PURPOSE_RADIO = { promo: 'دعائي (عروض وبيع)', aesthetic: 'جمالي (هوية وشكل)', both: 'الاتنين' };

  /* ---------- state ---------- */
  var state = { biz: 'restaurant', style: 'minimal', palette: 'warm', purpose: 'promo', count: 10 };

  /* read state from the URL so any combination can be shared or screenshotted */
  try {
    var q = new URLSearchParams(location.search);
    if (BIZ[q.get('biz')]) state.biz = q.get('biz');
    if (STYLE_LABEL[q.get('style')]) state.style = q.get('style');
    if (PAL_LABEL[q.get('palette')]) state.palette = q.get('palette');
    if (PURPOSE_LABEL[q.get('purpose')]) state.purpose = q.get('purpose');
    var c = parseInt(q.get('count'), 10);
    if (PRICES[c]) state.count = c;
  } catch (e) { /* defaults are fine */ }

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var mock = $('#mock');
  var grid = $('#mockGrid');

  function money(n) { return n.toLocaleString('en-US') + ' ج'; }

  /* ---------- paint options ---------- */
  function paintOptions() {
    $$('.opt[data-biz]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.biz === state.biz); });
    $$('.opt[data-style]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.style === state.style); });
    $$('.opt[data-palette]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.palette === state.palette); });
    $$('.opt[data-purpose]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.purpose === state.purpose); });
    $$('.opt[data-count]').forEach(function (b) { b.classList.toggle('is-on', parseInt(b.dataset.count, 10) === state.count); });
    $$('#ptable tbody tr').forEach(function (tr) { tr.classList.toggle('is-on', parseInt(tr.dataset.count, 10) === state.count); });
  }

  /* ---------- paint mock ---------- */
  function postHTML(kind, i) {
    var copy = COPY[state.biz];
    var set = artSet() || PHOTOS[state.biz];
    var photo = set ? '<div class="post__art post__art--ph"><img class="post__ph" src="' + set[i % set.length] + '" alt="" width="384" height="384" loading="lazy" decoding="async"></div>' : '<div class="post__art"></div>';
    if (kind === 'promo') {
      return '<div class="post post--promo">' +
        '<span class="post__tag">' + copy.promo[i % copy.promo.length] + '</span>' +
        photo +
        '<span class="post__line"></span>' +
        '<span class="post__line post__line--s"></span>' +
        '<span class="post__btn">اطلب</span>' +
        '</div>';
    }
    return '<div class="post post--aes">' +
      photo +
      '<span class="post__q">' + copy.quote[i % copy.quote.length] + '</span>' +
      '<span class="post__line post__line--s"></span>' +
      '</div>';
  }

  function paintMock() {
    var b = BIZ[state.biz];
    mock.dataset.biz = state.biz;
    mock.dataset.style = state.style;
    mock.dataset.palette = state.palette;
    mock.dataset.purpose = state.purpose;

    $('#mockUrl').textContent = b.url;
    $('#mockKick').textContent = 'بوست مثبّت · ' + b.kick;
    $('#mockBio').textContent = b.p;
    $('#mockH').textContent = b.h;
    $('#mockP').textContent = b.p;
    $('#mockCta').textContent = b.cta;

    var html = '';
    for (var i = 0; i < 6; i++) {
      var kind = state.purpose === 'aesthetic' ? 'aes'
        : state.purpose === 'promo' ? 'promo'
        : (i % 2 === 0 ? 'promo' : 'aes');
      html += postHTML(kind, i);
    }
    grid.innerHTML = html;

    var feed = PHOTOS[state.biz];
    var art = artSet();
    var note = $('#mockNote');
    if (note) note.textContent = feed ? NOTE_PHOTO : NOTE_BLANK;
    mock.classList.toggle('mock--photos', !!feed);
    if (art) mock.dataset.art = 'style'; else delete mock.dataset.art;
  }

  /* ---------- paint numbers + form ---------- */
  function paintNumbers() {
    var unit = PRICES[state.count];
    var total = unit * state.count;
    $('#calcUnit').textContent = money(unit);
    $('#calcCount').textContent = String(state.count);
    $('#calcSave').textContent = '٣٠٪';
    $('#calcTotal').textContent = money(total);

    $('#sBiz').textContent = BIZ[state.biz].label;
    $('#sStyle').textContent = STYLE_LABEL[state.style];
    $('#sPal').textContent = PAL_LABEL[state.palette];
    $('#sPurpose').textContent = PURPOSE_LABEL[state.purpose];
    $('#sCount').textContent = String(state.count);
    $('#sTotal').textContent = money(total);

    $('#fBiz').value = BIZ[state.biz].label;
    $('#fStyle').value = STYLE_LABEL[state.style];
    $('#fPal').value = PAL_LABEL[state.palette];
    $('#fPurpose').value = PURPOSE_LABEL[state.purpose];
    $('#fCount').value = String(state.count);
    $('#fTotal').value = money(total);
  }

  function syncForm() {
    var sel = $('#field');
    if (sel) sel.value = BIZ[state.biz].form;
    var radio = document.querySelector('input[name="الغرض من التصاميم"][value="' + PURPOSE_RADIO[state.purpose] + '"]');
    if (radio) radio.checked = true;
  }

  function render() {
    paintOptions();
    paintMock();
    paintNumbers();
    syncForm();
  }

  /* ---------- events ---------- */
  $$('.opt[data-biz]').forEach(function (b) {
    b.addEventListener('click', function () { state.biz = b.dataset.biz; render(); });
  });
  $$('.opt[data-style]').forEach(function (b) {
    b.addEventListener('click', function () { state.style = b.dataset.style; render(); });
  });
  $$('.opt[data-palette]').forEach(function (b) {
    b.addEventListener('click', function () { state.palette = b.dataset.palette; render(); });
  });
  $$('.opt[data-purpose]').forEach(function (b) {
    b.addEventListener('click', function () { state.purpose = b.dataset.purpose; render(); });
  });
  $$('.opt[data-count]').forEach(function (b) {
    b.addEventListener('click', function () { state.count = parseInt(b.dataset.count, 10); render(); });
  });
  $$('#ptable .pick').forEach(function (b) {
    b.addEventListener('click', function () {
      state.count = parseInt(b.closest('tr').dataset.count, 10);
      render();
      document.getElementById('studio').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ---------- form ---------- */
  var form = $('#briefForm');
  if (form) {
    form.addEventListener('submit', function () {
      var btn = form.querySelector('button[type=submit]');
      if (btn) { btn.disabled = true; btn.textContent = 'بيتبعت...'; }
    });
  }

  /* ---------- nav shadow ---------- */
  var nav = $('#nav');
  var onScroll = function () { nav.classList.toggle('is-stuck', window.scrollY > 12); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var targets = $$('.head, .pcard, .term, .stepcard, .gcard, .tablewrap, .about__facts li');
  if ('IntersectionObserver' in window) {
    targets.forEach(function (el) { el.classList.add('reveal'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- year ---------- */
  var y = $('#year');
  if (y) y.textContent = String(new Date().getFullYear());


  /* ---------- brief wizard: steps, live progress, review ---------- */
  var bform = $('#briefForm');
  if (bform) {
    bform.noValidate = true;
    var steps = $$('.fstep', bform);
    var LABELS = { 1: 'خطوة ١ من ٣ · مين إنت', 2: 'خطوة ٢ من ٣ · شغلك', 3: 'خطوة ٣ من ٣ · التفاصيل' };
    var HINTS = {
      1: 'بيانات التواصل بس، عشان أحمد يرد عليك.',
      2: 'اختار مجالك، وارفع اللوجو لو موجود.',
      3: 'آخر خطوة: الغرض والتفاصيل، وبعدين راجع قبل الإرسال.'
    };
    var cur = 1;

    function el(id) { return document.getElementById(id); }
    function fieldOf(id) { var i = el(id); return i ? i.closest('.field') : null; }
    function val(id) { var i = el(id); return i ? (i.value || '').trim() : ''; }
    function setErr(id, msg) {
      var w = fieldOf(id); if (!w) return;
      var p = el('err-' + id);
      w.classList.toggle('is-bad', !!msg);
      w.classList.toggle('is-ok', !msg && !!val(id));
      if (p) p.textContent = msg || '';
    }
    function validName() { return val('name').length >= 2; }
    function validBiz() { return val('bizname').length >= 2; }
    function validPhone() { return /^\+?\d{8,15}$/.test(val('phone').replace(/[\s\-()]/g, '')); }
    function validEmail() { var v = val('email'); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
    function agreeBox() { return bform.querySelector('input[name="موافق على الشروط"]'); }
    function agreeOn() { var a = agreeBox(); return !!(a && a.checked); }
    function kinds() { return $$('input[name="أنواع التصاميم"]:checked', bform).map(function (c) { return c.value; }); }
    function purpose() { var r = bform.querySelector('input[name="الغرض من التصاميم"]:checked'); return r ? r.value : ''; }
    function logoState() {
      var f = el('logoFile'), l = el('logoLink');
      if (f && f.files && f.files[0]) return { type: 'file', name: f.files[0].name, file: f.files[0] };
      if (l && l.value.trim()) return { type: 'link', name: l.value.trim() };
      return null;
    }

    function check(n) {
      var ok = true;
      if (n === 1) {
        if (!validName()) { setErr('name', 'اكتب اسمك'); ok = false; } else setErr('name', '');
        if (!validBiz()) { setErr('bizname', 'اكتب اسم البيزنس'); ok = false; } else setErr('bizname', '');
        if (!validPhone()) { setErr('phone', 'رقم واتساب ناقص أو مش مظبوط'); ok = false; } else setErr('phone', '');
        if (!validEmail()) { setErr('email', 'الإيميل شكله مش مظبوط'); ok = false; } else setErr('email', '');
      }
      return ok;
    }

    function progress() {
      var sig = 0, tot = 8;
      if (validName()) sig++;
      if (validBiz()) sig++;
      if (validPhone()) sig++;
      if (val('email') && validEmail()) sig++;
      if (logoState()) sig++;
      if (kinds().length) sig++;
      if (val('refs') || val('notes')) sig++;
      if (agreeOn()) sig++;
      var pct = Math.round(sig / tot * 100);
      if (el('fFill')) el('fFill').style.width = pct + '%';
      if (el('fPct')) el('fPct').textContent = pct + '%';
      var badge = el('reviewBadge');
      if (badge) {
        badge.textContent = pct >= 100 ? 'جاهز للإرسال' : 'ناقص ' + (tot - sig) + ' حاجة';
        badge.classList.toggle('is-ready', pct >= 100);
      }
    }

    function row(dt, dd, empty) {
      var d = document.createElement('div');
      var t = document.createElement('dt'); t.textContent = dt;
      var v = document.createElement('dd'); v.textContent = dd || 'ناقص';
      if (empty) v.className = 'is-empty';
      d.appendChild(t); d.appendChild(v);
      return d;
    }

    function paintReview() {
      var list = el('reviewList'); if (!list) return;
      var logo = logoState();
      list.textContent = '';
      [
        ['الاسم', val('name')],
        ['البيزنس', val('bizname')],
        ['واتساب', val('phone')],
        ['الإيميل', val('email')],
        ['المجال', el('field') ? el('field').value : ''],
        ['اللوجو', logo ? logo.name : ''],
        ['أنواع التصاميم', kinds().join(' · ')],
        ['الغرض', purpose()],
        ['الستايل', el('sStyle').textContent],
        ['الألوان', el('sPal').textContent],
        ['عدد التصاميم', el('sCount').textContent],
        ['السعر', el('sTotal').textContent]
      ].forEach(function (r) { list.appendChild(row(r[0], r[1], !r[1])); });
      progress();
    }

    function show(n) {
      cur = n;
      steps.forEach(function (s) { s.classList.toggle('is-on', +s.dataset.step === n); });
      if (el('fStepLabel')) el('fStepLabel').textContent = LABELS[n];
      if (el('fHint')) el('fHint').textContent = HINTS[n];
      if (n === 3) paintReview();
      var box = bform.getBoundingClientRect();
      var top = box.top + window.scrollY - 90;
      if (window.scrollY > top + 60) window.scrollTo({ top: top, behavior: 'smooth' });
    }

    $$('[data-next]', bform).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = +b.dataset.next;
        if (n === 2 && !check(1)) { var f = bform.querySelector('.field.is-bad input'); if (f) f.focus(); return; }
        show(n);
      });
    });
    $$('[data-back]', bform).forEach(function (b) {
      b.addEventListener('click', function () { show(+b.dataset.back); });
    });

    ['name', 'bizname', 'phone', 'email'].forEach(function (id) {
      var i = el(id); if (!i) return;
      i.addEventListener('input', function () {
        if (fieldOf(id) && fieldOf(id).classList.contains('is-bad')) check(1);
        progress();
      });
      i.addEventListener('blur', function () { if (val(id)) check(1); });
    });
    ['field', 'logoFile', 'logoLink', 'refs', 'notes'].forEach(function (id) {
      var i = el(id); if (!i) return;
      i.addEventListener('input', function () { progress(); paintReview(); });
      i.addEventListener('change', function () { progress(); paintReview(); });
    });
    $$('input[name="أنواع التصاميم"]', bform).forEach(function (c) {
      c.addEventListener('change', function () { progress(); paintReview(); });
    });
    $$('input[name="الغرض من التصاميم"]', bform).forEach(function (r) {
      r.addEventListener('change', function () { progress(); paintReview(); });
    });
    if (agreeBox()) agreeBox().addEventListener('change', function () {
      agreeBox().closest('.agree').classList.remove('is-bad');
      progress();
    });

    /* logo thumbnail, client side only */
    if (el('logoFile')) {
      el('logoFile').addEventListener('change', function () {
        var box = el('logoPrev'), img = el('logoPrevImg'), nm = el('logoPrevName');
        var f = el('logoFile').files && el('logoFile').files[0];
        if (!f || !box) return;
        if (nm) nm.textContent = f.name;
        if (img && /^image\//.test(f.type)) {
          if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
          var u = URL.createObjectURL(f);
          img.dataset.url = u; img.src = u;
        } else if (img) { img.removeAttribute('src'); }
        box.classList.add('is-on');
        progress(); paintReview();
      });
    }

    /* Enter should move forward, never submit a half-filled form */
    bform.addEventListener('submit', function (e) {
      if (cur < 3) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (cur === 1 && !check(1)) { var f = bform.querySelector('.field.is-bad input'); if (f) f.focus(); return; }
        show(cur + 1);
        return;
      }
      if (!check(1)) { e.preventDefault(); e.stopImmediatePropagation(); show(1); return; }
      if (!agreeOn()) {
        e.preventDefault(); e.stopImmediatePropagation();
        var a = agreeBox();
        if (a) { a.closest('.agree').classList.add('is-bad'); a.focus(); }
        return;
      }
    }, true);

    progress();
    paintReview();
  }

  /* =========================================================
     Second submit path: one row in his Google Sheet and the logo
     in his Drive, next to the FormSubmit email. Both are public
     values; no secret lives in this page.
     RECAPTCHA_SITE_KEY stays empty until the site has its final
     domain; until then the post goes without a token and the
     script marks the row for review instead of dropping it.
     ========================================================= */
  var recaptchaLoading = null;

  function loadRecaptcha() {
    if (!RECAPTCHA_SITE_KEY || RECAPTCHA_SITE_KEY.indexOf('PUT_') === 0) {
      return Promise.resolve(false);
    }
    if (recaptchaLoading) { return recaptchaLoading; }
    recaptchaLoading = new Promise(function (resolve) {
      if (window.grecaptcha && window.grecaptcha.execute) { resolve(true); return; }
      var s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(RECAPTCHA_SITE_KEY);
      s.async = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
      setTimeout(function () { resolve(!!(window.grecaptcha && window.grecaptcha.execute)); }, 4000);
    });
    return recaptchaLoading;
  }

  function recaptchaToken() {
    return loadRecaptcha().then(function (ready) {
      if (!ready) { return ''; }
      return new Promise(function (resolve) {
        var done = false;
        function finish(v) { if (!done) { done = true; resolve(v || ''); } }
        try {
          window.grecaptcha.ready(function () {
            window.grecaptcha.execute(RECAPTCHA_SITE_KEY, { action: RECAPTCHA_ACTION })
              .then(finish, function () { finish(''); });
          });
        } catch (err) { finish(''); }
        setTimeout(function () { finish(''); }, 3500);
      });
    });
  }

  function sheetPayload(form) {
    function v(id) {
      var e = document.getElementById(id);
      return e ? String(e.value || '').trim() : '';
    }
    function checked(name) {
      var out = [];
      var list = form.querySelectorAll('[name="' + name + '"]');
      for (var i = 0; i < list.length; i++) {
        if (list[i].checked) {
          out.push(String(list[i].value || '').trim());
        }
      }
      return out.filter(Boolean).join('، ');
    }
    return {
      action: RECAPTCHA_ACTION,
      name: v('name'),
      biz: v('bizname'),
      phone: v('phone'),
      email: v('email'),
      sector: v('fBiz'),
      sectorDetail: v('field'),
      style: v('fStyle'),
      palette: v('fPal'),
      purpose: v('fPurpose'),
      types: checked('أنواع التصاميم'),
      count: v('fCount'),
      price: v('fTotal'),
      refs: v('refs'),
      notes: v('notes'),
      logoLink: v('logoLink'),
      terms: checked('موافق على الشروط') ? 'موافق' : 'مش موافق'
    };
  }

  function sheetLogo() {
    return new Promise(function (resolve) {
      var input = document.getElementById('logoFile');
      var file = input && input.files && input.files[0];
      if (!file) { resolve({}); return; }
      if (file.size > 8000000) { resolve({ tooBig: true }); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var s = String(reader.result || '');
        var comma = s.indexOf(',');
        resolve({
          logoName: file.name,
          logoMime: file.type || 'application/octet-stream',
          logoBase64: comma >= 0 ? s.slice(comma + 1) : ''
        });
      };
      reader.onerror = function () { resolve({}); };
      reader.readAsDataURL(file);
    });
  }

  function wireSheetPath() {
    var form = document.getElementById('briefForm');
    if (!form || !SHEET_ENDPOINT) { return; }

    ['pointerdown', 'focusin'].forEach(function (evt) {
      form.addEventListener(evt, function () { loadRecaptcha(); }, { once: true, passive: true });
    });

    var THANKS_URL = 'thanks.html';
    var WA_URL = 'https://wa.me/AhmeddDesigner?s=t';

    function busy(on) {
      var btn = form.querySelector('button[type=submit]');
      if (!btn) { return; }
      btn.disabled = on;
      btn.textContent = on ? 'بيتبعت...' : 'ابعت البريفت';
    }

    function clearNote() {
      var box = document.getElementById('formError');
      if (box) { box.parentNode.removeChild(box); }
    }

    function noteError() {
      clearNote();
      var box = document.createElement('p');
      box.id = 'formError';
      box.setAttribute('role', 'alert');
      box.style.cssText = 'margin-top:14px;font-size:14.5px;line-height:1.7;color:#FF7A2F';
      box.innerHTML = 'معلش، البريفت مابعتش. جرّب تاني كمان شوية، أو ابعتهالي على ' +
        '<a href="' + WA_URL + '" target="_blank" rel="noopener" style="color:#FF7A2F;text-decoration:underline">واتساب</a> على طول.';
      var nav = form.querySelector('.fnav--two') || form.querySelector('.fnav');
      if (nav && nav.parentNode) { nav.parentNode.insertBefore(box, nav.nextSibling); }
      else { form.appendChild(box); }
    }

    /* one POST, a real answer, no waiting on anything else */
    function postBrief(payload) {
      return new Promise(function (resolve) {
        var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var settled = false;
        function finish(ok) { if (!settled) { settled = true; resolve(ok); } }
        var timer = setTimeout(function () {
          if (ctrl) { try { ctrl.abort(); } catch (e) {} }
          finish(false);
        }, 20000);
        fetch(SHEET_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (res) {
          return res.text().then(function (t) {
            clearTimeout(timer);
            var ok = true;
            try {
              var data = JSON.parse(t);
              if (data && data.ok === false) { ok = false; }
            } catch (err) { /* not JSON: the post still went through */ }
            finish(ok);
          });
        }).catch(function () { clearTimeout(timer); finish(false); });
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.dataset.sheetSent === '1') { return; }

      var honey = form.querySelector('[name="_honey"]');
      if (honey && honey.value) { window.location.href = new URL(THANKS_URL, location.href).href; return; }

      clearNote();
      busy(true);

      var payload = sheetPayload(form);

      Promise.all([recaptchaToken(), sheetLogo()]).then(function (res) {
        var token = res[0];
        var logo = res[1];
        if (token) { payload.token = token; }
        if (logo.logoBase64) {
          payload.logoName = logo.logoName;
          payload.logoMime = logo.logoMime;
          payload.logoBase64 = logo.logoBase64;
        } else if (logo.tooBig) {
          payload.notes = (payload.notes ? payload.notes + ' | ' : '') +
            'اللوجو أكبر من 8 ميجا، اتبعت لينك بداله';
        }
        return postBrief(payload);
      }).catch(function () { return false; }).then(function (ok) {
        if (ok) {
          form.dataset.sheetSent = '1';
          window.location.href = new URL(THANKS_URL, location.href).href;
        } else {
          busy(false);
          noteError();
        }
      });
    });
  }

  /* ---------- mobile menu (below 1081px) ---------- */
  function wireNav() {
    var nav = document.getElementById('nav');
    var btn = document.getElementById('navBurger');
    var menu = document.getElementById('navMenu');
    if (!nav || !btn || !menu) { return; }

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      btn.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'اقفل القائمة' : 'فتح القائمة');
    }
    function isOpen() { return menu.classList.contains('is-open'); }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!isOpen());
    });

    /* a link closes the menu and then the page scrolls to the section */
    menu.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (a) { setOpen(false); }
    });

    /* a tap anywhere outside the header closes it */
    document.addEventListener('click', function (e) {
      if (!isOpen()) { return; }
      if (!nav.contains(e.target)) { setOpen(false); }
    });

    /* Escape closes it and puts focus back on the button */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
        btn.focus();
      }
    });

    /* the desktop layout has the links in the bar, so close on resize up */
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080 && isOpen()) { setOpen(false); }
    });
  }

  render();
  wireSheetPath();
  wireNav();
})();

/* ---------- page-wide light: slow drift, pointer reaction, blue/orange shift ----------
   Only transform and opacity change, so the browser keeps this on the
   compositor: no layout, no repaint of text, no scroll jank. Pointer values
   are eased in one rAF loop; the loop stops while the tab is hidden and
   never starts under prefers-reduced-motion (the CSS then shows a static
   light). The two hues crossfade on a slow cycle, so both are always present.
   ------------------------------------------------------------------------- */
(function () {
  'use strict';

  var layer = document.querySelector('.page-light');
  if (!layer) { return; }
  var blueA = layer.querySelector('.pl-orb--blue-a');
  var blueB = layer.querySelector('.pl-orb--blue-b');
  var orange = layer.querySelector('.pl-orb--orange');
  var spec = layer.querySelector('.pl-orb--spec');
  if (!blueA || !blueB || !orange || !spec) { return; }

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mq && mq.matches) { return; }

  var tx = 0, ty = 0;            /* pointer target, -1..1 across the viewport */
  var cx = 0, cy = 0;            /* eased pointer */
  var presence = 0;              /* eased 0..1: is the pointer over the page */
  var presenceTarget = 0;
  var rangeX = 320, rangeY = 200;
  var running = false, rafId = 0, last = 0, t0 = 0;
  var pageVisible = !document.hidden;

  function measure() {
    rangeX = Math.max(0, window.innerWidth * 0.5 - 90);
    rangeY = Math.max(0, window.innerHeight * 0.5 - 90);
  }

  function clamp(v) { return v < -1 ? -1 : (v > 1 ? 1 : v); }

  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') { return; }
    var w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) { return; }
    tx = clamp((e.clientX / w) * 2 - 1);
    ty = clamp((e.clientY / h) * 2 - 1);
    presenceTarget = 1;
    start();
  }

  function onLeave() { tx = 0; ty = 0; presenceTarget = 0; }

  function frame(now) {
    rafId = 0;
    if (!running) { return; }
    if (!last) { last = now; t0 = now; }
    var dt = Math.min(64, now - last) / 1000;
    last = now;
    var t = (now - t0) / 1000;

    var k = 1 - Math.exp(-dt * 4.2);    /* the light follows the cursor in ~250ms */
    var kp = 1 - Math.exp(-dt * 3.0);
    cx += (tx - cx) * k;
    cy += (ty - cy) * k;
    presence += (presenceTarget - presence) * kp;

    /* autonomous drift: two slow, unequal periods per axis, so it never reads as a loop */
    var ax = cx * 50 + Math.sin(t * 0.31 + 0.6) * 14 + Math.sin(t * 0.13) * 7;
    var ay = cy * 34 + Math.cos(t * 0.24 + 1.2) * 11 + Math.cos(t * 0.11 + 0.3) * 5;
    var bx = -cx * 30 + Math.sin(t * 0.19 + 2.1) * 17;
    var by = -cy * 18 + Math.cos(t * 0.17 + 0.8) * 13;
    var ox = -cx * 34 + Math.sin(t * 0.23 + 1.1) * 15;
    var oy = -cy * 22 + Math.cos(t * 0.2 + 2.7) * 12;
    var qx = cx * rangeX * 0.80 + Math.sin(t * 0.21 + 1.7) * 10;
    var qy = cy * rangeY * 0.80 + Math.cos(t * 0.18 + 2.4) * 8;

    /* blue to orange and back: a 40s cycle, both hues always present */
    var hue = Math.cos(t * 0.157);
    var kBlue = 0.72 + 0.28 * hue;
    var kOrange = 0.72 - 0.28 * hue;

    blueA.style.transform = 'translate3d(' + ax.toFixed(2) + 'px,' + ay.toFixed(2) + 'px,0)';
    blueB.style.transform = 'translate3d(' + bx.toFixed(2) + 'px,' + by.toFixed(2) + 'px,0)';
    orange.style.transform = 'translate3d(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px,0)';
    blueA.style.opacity = kBlue.toFixed(3);
    blueB.style.opacity = kBlue.toFixed(3);
    orange.style.opacity = kOrange.toFixed(3);
    spec.style.transform = 'translate(-50%,-50%) translate3d(' + qx.toFixed(2) + 'px,' + qy.toFixed(2) + 'px,0)';
    spec.style.opacity = (0.10 + 0.90 * presence).toFixed(3);

    rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running || !pageVisible) { return; }
    running = true;
    last = 0;
    if (!rafId) { rafId = window.requestAnimationFrame(frame); }
  }

  function stop() {
    running = false;
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
  }

  measure();
  start();

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave, { passive: true });
  window.addEventListener('blur', onLeave);

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 150);
  }, { passive: true });
  window.addEventListener('orientationchange', measure, { passive: true });

  document.addEventListener('visibilitychange', function () {
    pageVisible = !document.hidden;
    if (pageVisible) { start(); } else { stop(); }
  });

  if (mq) {
    var onPref = function () {
      if (mq.matches) {
        stop();
        blueA.style.transform = ''; blueB.style.transform = '';
        orange.style.transform = ''; spec.style.transform = '';
        blueA.style.opacity = ''; blueB.style.opacity = '';
        orange.style.opacity = ''; spec.style.opacity = '';
      } else {
        start();
      }
    };
    if (mq.addEventListener) { mq.addEventListener('change', onPref); }
    else if (mq.addListener) { mq.addListener(onPref); }
  }
})();
