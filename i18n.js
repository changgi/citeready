/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 입력": "01 — input",
"02 — 점수": "02 — score",
"03 — 신호": "03 — signals",
"04 — 고치기": "04 — fixes",
"05 — 보고서": "05 — report",
"06 — 규칙": "06 — rules",
"11문단 · 출처 4건": "11 paragraphs · 4 sources",
"34건": "34 items",
"CSV 저장": "Save CSV",
"CiteReady 홈": "CiteReady home",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data processed (no server)",
"· 외부 CDN 0 · 정적 페이지": "· zero external CDN · static page",
"「그대로」 1.6%": "“as written” 1.6%",
"각 신호는 문서에서 센 값으로만 채점합니다. 무엇을 세었는지, 왜 그 점수인지, 다음에 무엇을 하면 되는지 함께 적습니다.": "Each signal is scored only from values counted in the document. The table shows what was counted, why it scored that way, and what to do next.",
"값": "Value",
"같은 단어를 반복하면 검색 노출은 늘어도 생성형 인용에는 불리합니다. 반복은 점수를 깎는 축으로 두었습니다.": "Repeating one word may help search ranking but hurts generative citation. Repetition is a deducting signal here.",
"고치기": "Fixes",
"고칠 순서": "Fix order",
"구조": "Structure",
"규칙": "Rules",
"근거": "Evidence",
"기준은 생성형 엔진 최적화(GEO) 연구의 상위 기법 — 직접 인용·통계·출처 명시·문장 다듬기 — 를 판정 축으로 옮긴 것입니다. Aggarwal 외(2024)의 GEO 연구를 참고했으며, 이 도구는 그 연구의 재현이 아니라 실무 점검표입니다. 붙여넣은 문서는 전송되지 않고 저장되지도 않습니다.": "The signals translate the top techniques from generative engine optimization (GEO) research — direct quotation, statistics, source attribution and sentence editing — into checks. They refer to Aggarwal et al. (2024) on GEO; this tool is a practical checklist, not a reproduction of that study. Pasted documents are neither sent nor stored.",
"낮음": "Low",
"내 문서 넣기": "Use my document",
"높음": "High",
"다음 할 일": "Next",
"단정": "Assertions",
"마크다운이면 됩니다. 머리글(#)은 구조로, 인용 부호와 출처 표기는 인용으로, 숫자와 단위는 수치로 읽습니다. 점검은 브라우저 안에서만 돌고 문서는 저장되지 않습니다.": "Markdown is enough. Headings (#) are read as structure, quotation marks and source notes as quotations, and numbers with units as statistics. The check runs inside the browser and nothing is stored.",
"만든 사람": "Made by",
"모호어": "Vague terms",
"무엇을 판정하고, 무엇은 하지 않는가": "What it judges, and what it will not do",
"무엇이 인용을 막는가": "What blocks citation",
"문서": "Document",
"문서 넣기로 바로 가기": "Skip to the document",
"문서가 생성형 엔진에 인용될 준비가 되었는지 여덟 신호로 점검하는 정적 페이지입니다. 문서를 고쳐 쓰거나 어디로 보내지 않습니다.": "A static page that checks whether a document is ready to be cited by generative engines, across eight signals. It does not rewrite your document or send it anywhere.",
"문서를 그대로 붙여넣으세요": "Paste the document as it is",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(문자 수·문단 수·문장 수·출처 수·규칙 판)을 함께 적습니다. 이 보고서는 문서의 진실성을 판정하지 않습니다.": "Every sentence carries the conditions that produced it (characters, paragraphs, sentences, sources, rule edition). The report does not judge whether the document is true.",
"문장을 대신 써 주지는 않습니다. 어디를 어떻게 고치면 되는지, 그 자리에 무엇이 있어야 하는지만 적습니다.": "It will not write your sentences. It only says where to fix what, and what should be there instead.",
"밀도": "Density",
"바닥글 링크": "Footer links",
"반복": "Repetition",
"반복은 감점": "Repetition costs",
"발견한 것": "Findings",
"버전": "Version",
"보고서": "Report",
"보통": "Medium",
"붙여넣은 문서는 어디로도 전송되지 않습니다. 점검 결과는 지금 이 화면에서만 계산됩니다.": "The pasted document is never sent anywhere. The result is computed only on this screen.",
"비우기": "Clear",
"사용 안내": "Guide",
"상위 반복어": "Top repeated term",
"생성형 엔진은 문단 단위로 답을 만들고, 인용할 수 있는 문장을 고릅니다. 이 도구는 문서에서 직접 인용·수치·출처 식별자·문단 밀도·키워드 반복·질문형 구조·정의·저자를 세어 인용 준비도를 보여 줍니다. 문서를 고쳐 쓰지는 않습니다.": "Generative engines build answers paragraph by paragraph and pick the sentences they can quote. This tool counts direct quotation, statistics, source identifiers, paragraph density, keyword repetition, question structure, definition and attribution to show how ready the document is to be cited. It does not rewrite your document.",
"세어 본 것": "What was counted",
"센 것만 셈": "Counts only what is there",
"수치": "Statistics",
"수치·인용·식별자는 문서에 실제로 있는 것만 셉니다. 없는 출처를 만들지 않고, 있어 보이게 다듬지도 않습니다.": "Statistics, quotations and identifiers are counted only where they actually appear. It never invents a source or polishes one to look better.",
"숫자에 조건을 붙여": "Numbers with conditions attached",
"신호": "Signals",
"심각도 필터": "Severity filter",
"여덟 신호": "Eight signals",
"여덟 신호와 그 근거": "The eight signals and their evidence",
"이 도구는 브라우저에서 문서를 점검합니다. JavaScript를 켜 주세요.": "This tool checks documents in your browser. Please turn on JavaScript.",
"인쇄 · PDF": "Print · PDF",
"인용": "Quotation",
"인용 준비 미흡": "Not ready to be cited",
"인용 준비 완료": "Ready to be cited",
"인용 준비 점검": "Citation readiness check",
"인용 준비도": "Citation readiness",
"인용 준비도는 가시성의 문제입니다. 수치가 맞는지, 인용이 원문과 같은지는 이 도구가 알 수 없습니다. 그 확인은 사람의 몫입니다.": "Citation readiness is a question of visibility. Whether the numbers are right or a quotation matches its original is beyond this tool; that check belongs to a person.",
"인용될 준비가 되었나": "Ready to be cited?",
"인용할 수 있는 문장": "quotable sentences",
"자동 수정": "Auto-fix",
"저자": "Author",
"전송": "Sent",
"전체": "All",
"점 만점": "points",
"점검 요약 복사": "Copy the summary",
"점검하기": "Check",
"점수": "Score",
"점수는 여덟 신호의 합에서 모호어와 근거 없는 단정을 뺀 값입니다. 점수와 별도로, 확인하지 못한 것을 항상 함께 적습니다.": "The score is the sum of eight signals minus vague wording and unsupported assertions. Separately from the score, whatever could not be verified is always stated.",
"점수를 가장 많이 잃은 세 곳": "The three places that cost the most",
"정의": "Definition",
"주요 섹션": "Main sections",
"직접 인용": "Direct quotation",
"진실은 판정하지 않음": "Truth is not judged",
"출처": "Sources",
"출처 식별자": "Source identifiers",
"파일 선택": "Choose a file",
"판정 규칙": "Judging rules",
"표본 · 기록 기술문": "Sample · a description record",
"표본 — 인용 준비 미흡": "Sample — not ready",
"표본 — 인용 준비 완료": "Sample — ready to be cited",
"표본 문서 점검 요약": "Sample document summary",
"표본 점검하기": "Check the sample",
"확인하지 못한 것": "Not verified"
};
  var RULES = [];
  var TITLE_EN = "CiteReady — ready to be cited?";
  var META_EN = {"description": "Paste a document and CiteReady scores its readiness to be cited by generative engines across eight signals: direct quotation, statistics, source identifiers, paragraph density, keyword repetition, question structure, definition and attribution. The document never leaves your browser.", "og:locale": "en_US", "og:title": "Ready to be cited?", "og:description": "Eight signals that decide whether generative engines can quote your document. Checked inside your browser; nothing is sent.", "og:image:alt": "CiteReady screen — a citation readiness score and eight signals", "twitter:title": "CiteReady — ready to be cited?", "twitter:description": "Quotations, statistics, source identifiers and repetition — citation readiness checked in the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
