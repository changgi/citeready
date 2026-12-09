/*!
 * citeready.js — 「인용될 준비가 되었나」 판정 엔진 (의존 0, 네트워크 0)
 *
 * 입력: 문서 텍스트(마크다운/일반 텍스트)
 * 출력: 8개 신호 점수(합 100) − 모호어·근거 없는 단정 감점 → 총점·등급·발견·고칠 순서
 *
 * 원칙
 *  - 세지 않은 것을 지어내지 않는다. 모든 수치는 문서에서 센 값이다.
 *  - 「인용 가능성」은 가시성의 문제이지 진실성의 보증이 아니다. 그래서 점수와 별도로
 *    「확인하지 못한 것」을 항상 함께 돌려준다.
 *  - GEO(Generative Engine Optimization) 연구의 상위 기법 — 직접 인용·통계·출처 명시·
 *    한 문단 한 주장 — 을 판정 축으로 옮겼다. 키워드 반복은 감점 축이다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12";

export const SIGNALS = [
  { key: "quote", max: 20 },
  { key: "numbers", max: 16 },
  { key: "identifiers", max: 18 },
  { key: "claims", max: 12 },
  { key: "repetition", max: 10 },
  { key: "structure", max: 10 },
  { key: "scope", max: 8 },
  { key: "attribution", max: 6 },
];

const QUOTE_RE = /[“"「『]([^”"」』]{8,400})[”"」』]/g;
const SOURCE_RE = /(출처|자료|인용|원문|발췌|source|credit|cited|quoting|—|–|\s-\s|\(\s*p\.?\s*\d+|쪽|page\s*\d+|\bhttps?:\/\/)/i;
const ID_PATTERNS = [
  /\b10\.\d{4,9}\/[-._;()/:A-Z0-9]+\b/gi,                 // DOI
  /\bISBN(?:-1[03])?:?\s*[\d-]{10,17}\b/gi,               // ISBN
  /\bISSN:?\s*\d{4}-\d{3}[\dX]\b/gi,                      // ISSN
  /\barXiv:\s*\d{4}\.\d{4,5}\b/gi,                        // arXiv
  /\bNAID\s*:?\s*\d{4,}\b/gi,                             // NARA NAID
  /\b(?:RG|Record Group)\s*\d{1,4}\b/gi,                  // NARA record group
  /\b(?:관리번호|등록번호|문서번호|식별번호|기록물번호)\s*[:：]?\s*[A-Za-z0-9가-힣-]{3,}/g,
  /\bhttps?:\/\/[^\s)>\]]+/gi,                            // URL
  /\b[A-Z]{2,6}-\d{2,5}(?:-\d{1,4})?\b/g,                 // report / series no.
];
const NUMBER_RE = /(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(?:%|퍼센트|건|명|개|권|장|쪽|페이지|년|개월|일|시간|분|초|배|억|만|천|km|m|kg|톤|GB|TB|점|위|곳|차|회|배|bp|쪽수)?/g;
const VAGUE_KO = ["적절히", "적당히", "알아서", "최대한", "가능하면", "필요하면", "여러", "다양한", "많은", "일부", "등등", "기타 등등", "대략", "약간", "상당히", "매우", "아주", "충분히"];
const VAGUE_EN = ["appropriately", "as needed", "if necessary", "various", "several", "some", "many", "a lot of", "etc.", "approximately", "roughly", "very", "quite", "sufficiently"];
const STRONG_CLAIM_RE = /(최초|최고|최대|유일|전부|모두|반드시|절대|완벽|100%|전세계|세계 최초|국내 최초|first ever|world'?s first|always|never|all of|every single|guaranteed|perfect)/gi;
const HEADING_RE = /^(#{1,6})\s+(.+)$/;
const QUESTION_HEAD_RE = /(\?|？|어떻게|무엇|왜|언제|어디|누가|어느|how\b|what\b|why\b|when\b|where\b|who\b|which\b)/i;
const SCOPE_RE = /(이 문서는|본 문서는|이 보고서는|이 글은|범위|대상|기준|목적|정의|말한다|뜻한다|의미한다|this document|this report|this note|scope|definition|defined as|refers to|purpose)/gi;
const STOP_KO = new Set(["그리고", "그러나", "하지만", "또한", "따라서", "그래서", "이것", "저것", "것은", "것을", "것이", "있다", "있습니다", "합니다", "하는", "되는", "위해", "통해", "대한", "에서", "으로", "라고", "라는", "같은", "때문에", "경우", "수", "등", "및", "더", "매우", "아주"]);
const STOP_EN = new Set(["the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "will", "have", "has", "had", "not", "but", "its", "their", "they", "you", "your", "our", "can", "may", "should", "would", "could", "into", "onto", "than", "then", "when", "what", "which", "who", "how", "why", "all", "any", "each", "more", "most", "some", "such", "only", "also", "been", "being", "about", "there", "these", "those", "them", "his", "her", "it", "as", "at", "by", "in", "of", "on", "or", "to", "is", "be", "an", "a"]);

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round1 = (n) => Math.round(n * 10) / 10;
export const normalize = (s) => String(s || "").replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ");

export function splitBlocks(text) {
  const t = normalize(text);
  const lines = t.split("\n");
  const blocks = [];
  let buf = [];
  let kind = "p";
  let startLine = 0;
  lines.forEach((line, i) => {
    const m = line.match(HEADING_RE);
    const isHeading = !!m;
    const isQuote = /^\s*>/.test(line);
    const isList = /^\s*(?:[-*+]|\d+[.)])\s+/.test(line);
    const nextKind = isHeading ? "h" + m[1].length : isQuote ? "quote" : isList ? "li" : "p";
    if (nextKind !== kind || (isHeading && buf.length)) {
      if (buf.length) {
        const body = buf.join("\n").trim();
        if (body) blocks.push({ kind, text: body, startLine });
        buf = [];
      }
      kind = nextKind;
      startLine = i + 1;
    }
    if (!line.trim()) {
      if (buf.length) {
        const body = buf.join("\n").trim();
        if (body) blocks.push({ kind, text: body, startLine });
        buf = [];
      }
      startLine = i + 2;
      return;
    }
    if (!buf.length) startLine = i + 1;
    buf.push(line);
  });
  if (buf.length) {
    const body = buf.join("\n").trim();
    if (body) blocks.push({ kind, text: body, startLine });
  }
  return blocks;
}

export function splitSentences(paragraph) {
  const t = String(paragraph || "").replace(/\s+/g, " ").trim();
  if (!t) return [];
  const parts = t.split(/([.!?。？！])\s+/);
  const out = [];
  for (let i = 0; i < parts.length; i += 2) {
    const s = ((parts[i] || "") + (parts[i + 1] || "")).trim();
    if (s) out.push(s);
  }
  return out;
}

export function headings(blocks) {
  return blocks.filter((b) => /^h[1-6]$/.test(b.kind)).map((b) => ({
    level: Number(b.kind.slice(1)),
    text: b.text.replace(/^#{1,6}\s+/, "").trim(),
  }));
}

export function findQuotes(blocks) {
  const out = [];
  for (const b of blocks) {
    const raw = b.text;
    if (b.kind === "quote") {
      const body = raw.replace(/^\s*>\s?/gm, "").trim();
      if (body.length >= 8) out.push({ text: body.slice(0, 240), sourced: SOURCE_RE.test(body), line: b.startLine, kind: "block" });
      continue;
    }
    let m;
    QUOTE_RE.lastIndex = 0;
    while ((m = QUOTE_RE.exec(raw))) {
      const q = m[1].trim();
      if (q.length < 8) continue;
      const tail = raw.slice(m.index + m[0].length, m.index + m[0].length + 80);
      out.push({ text: q.slice(0, 240), sourced: SOURCE_RE.test(tail), line: b.startLine, kind: "inline" });
    }
  }
  return out;
}

export function findNumbers(text) {
  const t = String(text || "");
  const hits = [];
  let m;
  NUMBER_RE.lastIndex = 0;
  while ((m = NUMBER_RE.exec(t))) {
    const raw = m[0].trim();
    if (!raw) continue;
    const digits = raw.replace(/[^\d]/g, "");
    if (!digits) continue;
    // 연도 하나만 있는 값은 통계로 세지 않는다(예: 2026년). 단위가 붙은 수치는 센다.
    const unit = raw.replace(/^[\d,.\s]+/, "");
    const yearOnly = /^(19|20)\d{2}(?:년)?$/.test(raw.replace(/\s/g, ""));
    if (yearOnly) continue;
    hits.push({ raw: raw.slice(0, 24), unit, hasUnit: unit.length > 0 });
  }
  return hits;
}

export function findIdentifiers(text) {
  const t = String(text || "");
  const found = new Set();
  for (const re of ID_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(t))) {
      const v = m[0].replace(/[.,;)\]]+$/, "").trim();
      if (v.length >= 4) found.add(v.toLowerCase());
    }
  }
  return [...found];
}

export function contentTerms(text, lang = "auto") {
  const t = String(text || "").toLowerCase();
  const ko = t.match(/[가-힣]{2,}/g) || [];
  const en = t.match(/[a-z][a-z-]{2,}/g) || [];
  const counts = new Map();
  const add = (w) => {
    if (STOP_KO.has(w) || STOP_EN.has(w)) return;
    counts.set(w, (counts.get(w) || 0) + 1);
  };
  ko.forEach(add);
  en.forEach(add);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function analyze(text, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "ko";
  const src = normalize(text).trim();
  const blocks = splitBlocks(src);
  const heads = headings(blocks);
  const paras = blocks.filter((b) => b.kind === "p" || b.kind === "li" || b.kind === "quote");
  const prose = blocks.filter((b) => b.kind !== "h1" && b.kind !== "h2" && b.kind !== "h3" && b.kind !== "h4" && b.kind !== "h5" && b.kind !== "h6").map((b) => b.text).join("\n");
  const sentences = paras.flatMap((b) => splitSentences(b.text.replace(/^\s*>\s?/gm, "")));
  const chars = src.length;
  const words = (prose.toLowerCase().match(/[가-힣]{2,}|[a-z][a-z-]{2,}/g) || []);
  const quotes = findQuotes(blocks);
  const sourcedQuotes = quotes.filter((q) => q.sourced);
  const numbers = findNumbers(prose);
  const ids = findIdentifiers(src);
  const terms = contentTerms(prose, lang);
  const topTerm = terms[0] || ["", 0];
  const termShare = words.length ? topTerm[1] / words.length : 0;
  const qHeads = heads.filter((h) => QUESTION_HEAD_RE.test(h.text)).length;
  const scopeHits = (src.match(SCOPE_RE) || []).length;
  const vagueList = [...VAGUE_KO, ...VAGUE_EN].filter((w) => src.toLowerCase().includes(w.toLowerCase()));
  const strongClaims = src.match(STRONG_CLAIM_RE) || [];
  const longParas = paras.filter((b) => {
    const s = splitSentences(b.text);
    return b.text.length >= 40 && (s.length > 5 || b.text.length > 420);
  });
  const claimParas = paras.filter((b) => b.text.length >= 40);
  const okClaims = claimParas.filter((b) => {
    const s = splitSentences(b.text);
    return s.length <= 5 && b.text.length <= 420;
  });
  const claimRatio = claimParas.length ? okClaims.length / claimParas.length : 0;
  const paragraphTermShare = (() => {
    if (!topTerm[0]) return 0;
    const inP = claimParas.filter((b) => b.text.toLowerCase().includes(topTerm[0])).length;
    return claimParas.length ? inP / claimParas.length : 0;
  })();

  const signals = {};
  // A. 직접 인용 (20)
  let quoteScore = 0;
  if (sourcedQuotes.length >= 3) quoteScore = 20;
  else if (sourcedQuotes.length) quoteScore = Math.min(20, 6 * sourcedQuotes.length + 2);
  else if (quotes.length) quoteScore = 3;
  signals.quote = quoteScore;

  // B. 수치 (16)
  const per1000 = chars ? (numbers.length / chars) * 1000 : 0;
  const numberScore = per1000 >= 5 ? 16 : per1000 >= 3 ? 13 : per1000 >= 2 ? 10 : per1000 >= 1 ? 6 : numbers.length ? 3 : 0;
  signals.numbers = numberScore;

  // C. 출처 식별자 (18)
  const identifierScore = ids.length ? Math.min(18, ids.length * 4 + 2) : 0;
  signals.identifiers = identifierScore;

  // D. 한 문단 한 주장 (12)
  const claimScore = claimRatio >= 0.9 ? 12 : claimRatio >= 0.75 ? 9 : claimRatio >= 0.6 ? 6 : claimRatio >= 0.4 ? 3 : 0;
  signals.claims = claimScore;

  // E. 키워드 반복 (10) — 반복은 감점 축이다.
  let repetitionScore = termShare <= 0.015 ? 10 : termShare <= 0.025 ? 8 : termShare <= 0.035 ? 5 : termShare <= 0.05 ? 2 : 0;
  if (paragraphTermShare > 0.6 && repetitionScore > 4) repetitionScore = 4;
  if (!words.length) repetitionScore = 0;
  signals.repetition = repetitionScore;

  // F. 질문형 소제목·구조 (10)
  const structureScore = qHeads >= 3 ? 10 : qHeads >= 1 ? 7 : heads.length >= 4 ? 5 : heads.length ? 3 : 0;
  signals.structure = structureScore;

  // G. 정의·범위 (8)
  const scopeScore = scopeHits >= 4 ? 8 : scopeHits >= 2 ? 5 : scopeHits >= 1 ? 3 : 0;
  signals.scope = scopeScore;

  // H. 저자·기관·날짜 (6)
  const hasAuthor = /(저자|작성자|지은이|연구자|by\s+[A-Z가-힣]|글\s*[:：]|author)/i.test(src);
  const hasOrg = /(국가기록원|기관|센터|연구소|대학교|학회|archive|institute|center|university|society)/i.test(src);
  const hasDate = /(\b(19|20)\d{2}[-./년]\s?\d{1,2}([-./월]\s?\d{1,2})?|\b(19|20)\d{2}년|\b(19|20)\d{2}\b)/.test(src);
  const attributionScore = (hasAuthor ? 2 : 0) + (hasOrg ? 2 : 0) + (hasDate ? 2 : 0);
  signals.attribution = attributionScore;

  const base = SIGNALS.reduce((n, s) => n + signals[s.key], 0);
  const vaguePenalty = vagueList.length >= 6 ? 6 : vagueList.length >= 3 ? 4 : vagueList.length >= 1 ? 1 : 0;
  const claimPenalty = strongClaims.length >= 3 ? 5 : strongClaims.length >= 1 ? 1 : 0;
  const score = round1(clamp(base - vaguePenalty - claimPenalty, 0, 100));
  const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : score >= 45 ? "D" : "F";

  const findings = [];
  const add = (code, severity, data = {}) => findings.push({ code, severity, ...data });
  if (!sourcedQuotes.length) {
    add(quotes.length ? "quote_unsourced" : "quote_none", quotes.length ? "med" : "high", { quotes: quotes.length });
  }
  if (numberScore < 10) add("numbers_low", numberScore < 6 ? "high" : "med", { count: numbers.length, density: round1(per1000) });
  if (!ids.length) add("ids_none", "high");
  else if (ids.length < 3) add("ids_few", "med", { count: ids.length });
  if (longParas.length) add("paragraph_long", "med", { count: longParas.length, first: longParas[0].text.slice(0, 60), line: longParas[0].startLine });
  if (repetitionScore <= 5 && topTerm[0]) add("keyword_repeat", repetitionScore <= 2 ? "high" : "med", { term: topTerm[0], share: Number((termShare * 100).toFixed(2)), paragraphs: Math.round(paragraphTermShare * 100) });
  if (!qHeads) add("structure_flat", "low", { headings: heads.length });
  if (scopeScore <= 3) add("scope_missing", "low");
  if (attributionScore < 6) add("attribution_missing", "med", { author: hasAuthor, org: hasOrg, date: hasDate });
  if (vagueList.length) add("vague", vaguePenalty >= 4 ? "med" : "low", { words: vagueList.slice(0, 8), count: vagueList.length });
  if (strongClaims.length) {
    const uniq = [...new Set(strongClaims.map((s) => s.toLowerCase()))].slice(0, 6);
    add("strong_claim", claimPenalty >= 5 ? "high" : "low", { words: uniq, count: strongClaims.length });
  }
  if (chars < 400) add("thin_text", "low", { chars });

  const lost = SIGNALS.map((s) => ({ key: s.key, lost: s.max - signals[s.key], max: s.max })).filter((x) => x.lost > 0.5).sort((a, b) => b.lost - a.lost);
  const topFixes = lost.slice(0, 3).map((x) => ({ key: x.key, lost: round1(x.lost) }));

  const stats = {
    chars,
    lines: src ? src.split("\n").length : 0,
    blocks: blocks.length,
    paragraphs: claimParas.length,
    sentences: sentences.length,
    words: words.length,
    quotes: quotes.length,
    sourcedQuotes: sourcedQuotes.length,
    numbers: numbers.length,
    numberDensity: round1(per1000),
    identifiers: ids.length,
    headings: heads.length,
    questionHeadings: qHeads,
    topTerm: topTerm[0],
    topTermCount: topTerm[1] || 0,
    topTermShare: Number((termShare * 100).toFixed(2)),
    paragraphTermShare: Math.round(paragraphTermShare * 100),
    longParagraphs: longParas.length,
    claimRatio: Math.round(claimRatio * 100),
    vague: vagueList.length,
    strongClaims: strongClaims.length,
    attribution: { author: hasAuthor, org: hasOrg, date: hasDate },
  };

  const unknown = [];
  if (!ids.length) unknown.push("ids");
  if (!sourcedQuotes.length) unknown.push("quotes");
  if (!hasDate) unknown.push("date");

  return {
    version: VERSION,
    ruleDate: RULE_DATE,
    lang,
    score,
    base,
    grade,
    signals,
    penalties: { vague: vaguePenalty, strongClaim: claimPenalty },
    findings,
    topFixes,
    stats,
    unknown,
    empty: !src,
  };
}

export function signalStatus(key, value) {
  const s = SIGNALS.find((x) => x.key === key);
  if (!s) return "none";
  const r = s.max ? value / s.max : 0;
  return r >= 0.9 ? "pass" : r >= 0.5 ? "warn" : "fail";
}

export function toMarkdown(result, lang = "ko", text = "") {
  const ko = lang !== "en";
  const head = ko ? "# 인용 준비 점검 결과" : "# Citation readiness report";
  const rows = SIGNALS.map((s) => `| ${label(s.key, lang)} | ${result.signals[s.key]} / ${s.max} |`).join("\n");
  const fixes = result.topFixes.map((f, i) => `${i + 1}. ${label(f.key, lang)} — ${f.lost}${ko ? "점" : " pts"}`);
  const meta = ko
    ? `문서 ${result.stats.chars}자 · ${result.stats.paragraphs}문단 · ${result.stats.sentences}문장 · 고유 출처 ${result.stats.identifiers}건 · 규칙 ${result.version} (${result.ruleDate})`
    : `${result.stats.chars} chars · ${result.stats.paragraphs} paragraphs · ${result.stats.sentences} sentences · ${result.stats.identifiers} unique sources · rules ${result.version} (${result.ruleDate})`;
  return [head, "", meta, "", `**${result.score} / 100 · ${result.grade}**`, "", "| " + (ko ? "항목" : "Signal") + " | " + (ko ? "점수" : "Score") + " |", "| --- | --- |", rows, "", ko ? "## 고칠 순서" : "## Fix order", "", fixes.join("\n"), ""].join("\n");
}

export function toCSV(result) {
  const lines = ["signal,score,max"];
  for (const s of SIGNALS) lines.push(`${s.key},${result.signals[s.key]},${s.max}`);
  lines.push(`total,${result.score},100`);
  lines.push(`grade,${result.grade},`);
  return lines.join("\n");
}

export const LABELS = {
  ko: { quote: "직접 인용", numbers: "수치", identifiers: "출처 식별자", claims: "문단 밀도", repetition: "키워드 반복", structure: "질문형 구조", scope: "정의·범위", attribution: "저자·기관·날짜" },
  en: { quote: "Direct quotation", numbers: "Statistics", identifiers: "Source identifiers", claims: "Paragraph density", repetition: "Keyword repetition", structure: "Question structure", scope: "Definition & scope", attribution: "Author · body · date" },
};
export function label(key, lang = "ko") {
  return (LABELS[lang === "en" ? "en" : "ko"] || LABELS.ko)[key] || key;
}
