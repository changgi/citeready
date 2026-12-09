/*!
 * app.js — CiteReady 화면. 판정은 citeready.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, SIGNALS, LABELS, label, signalStatus, toMarkdown, toCSV, VERSION, RULE_DATE } from "./citeready.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const LANG = () => (document.documentElement.lang === "en" ? "en" : "ko");
const EN = LANG() === "en";

const T = {
  ko: {
    ready: (s) => `${s.chars}자 · ${s.paragraphs}문단 · ${s.sentences}문장 · 출처 ${s.identifiers}건`,
    readyShort: (s) => `${s.chars}자 · ${s.paragraphs}문단`,
    empty: "문서를 기다리는 중입니다.",
    noDoc: "점검할 문서가 없습니다.",
    bandPass: "인용 준비 완료 — 생성형 엔진이 골라 쓸 문장이 있습니다",
    bandWarn: "부분 준비 — 인용될 문장이 적습니다",
    bandFail: "인용 준비 미흡 — 엔진이 인용할 근거를 찾기 어렵습니다",
    scoreNote: (b) => `기준 ${b}점`,
    signalsNote: (n) => `${n} / 8 신호 충족`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "막는 항목이 없습니다. 남은 것은 사람이 확인할 몫입니다.",
    yes: "있음",
    no: "없음",
    words: (n) => `${n}건`,
    fixHead: "고칠 순서",
    fixNote: (n) => `${n}곳`,
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 브라우저 권한을 확인해 주세요.",
    savedMd: "Markdown 파일을 저장했습니다.",
    savedCsv: "CSV 파일을 저장했습니다.",
    printTitle: "인용 준비 점검",
    reportStatus: "보고서 · 인쇄 대화상자에서 PDF로 저장할 수 있습니다.",
    unknown: "확인하지 못한 것",
    codes: {
      quote_none: "직접 인용 없음",
      quote_unsourced: "출처 없는 인용",
      numbers_low: "수치 부족",
      ids_none: "출처 식별자 없음",
      ids_few: "출처 식별자 적음",
      paragraph_long: "문단이 김",
      keyword_repeat: "키워드 반복",
      structure_flat: "질문형 구조 없음",
      scope_missing: "정의·범위 없음",
      attribution_missing: "저자·기관·날짜",
      vague: "모호한 표현",
      strong_claim: "근거 없는 단정",
      thin_text: "문서가 짧음",
    },
    msg: {
      quote_none: () => "직접 인용이 한 건도 없습니다. 생성형 엔진은 원문 한 줄을 가장 안정적으로 인용합니다.",
      quote_noneFix: () => "권위 있는 원문에서 결정적인 한 문장을 그대로 옮기고, 바로 뒤에 출처와 쪽수를 적으세요.",
      quote_unsourced: (d) => `인용은 ${d.quotes}건 있지만 출처 표시가 붙은 인용이 없습니다.`,
      quote_unsourcedFix: () => "인용문 뒤에 「— 자료명, 쪽수」 또는 URL을 붙이세요. 출처 없는 인용은 확인할 수 없는 주장과 같습니다.",
      numbers_low: (d) => `수치가 ${d.count}건(1,000자당 ${d.density}건)입니다. 숫자가 없으면 문장이 주장으로만 남습니다.`,
      numbers_lowFix: () => "「많은」 대신 「47건」, 「크게 늘어」 대신 「25.5%」처럼 확인한 값을 단위와 함께 적으세요.",
      ids_none: () => "DOI·ISBN·NAID·관리번호·URL 같은 출처 식별자가 없습니다.",
      ids_noneFix: () => "근거마다 식별자를 하나씩 붙이세요. 식별자는 인용이 원문으로 돌아가는 유일한 길입니다.",
      ids_few: (d) => `출처 식별자가 ${d.count}건뿐입니다. 주장이 여러 개면 식별자도 여러 개여야 합니다.`,
      ids_fewFix: () => "문단마다 근거 하나를 골라 관리번호·DOI·URL 가운데 하나를 붙이세요.",
      paragraph_long: (d) => `한 문단에 주장이 여러 개인 문단이 ${d.count}개 있습니다(첫 사례: 「${d.first}…」).`,
      paragraph_longFix: () => "한 문단에 한 주장만 남기고, 근거가 다른 주장은 다음 문단으로 나누세요.",
      keyword_repeat: (d) => `상위 반복어 「${d.term}」이 전체 단어의 ${d.share}%, 문단의 ${d.paragraphs}%에 나옵니다.`,
      keyword_repeatFix: () => "같은 단어를 반복하는 대신 대상을 구체적으로 부르세요. 반복은 생성형 인용에서 감점 요인입니다.",
      structure_flat: (d) => `질문형 소제목이 없습니다(소제목 ${d.headings}개).`,
      structure_flatFix: () => "「무엇을 다루는가」, 「왜 이렇게 했는가」처럼 질문형 소제목을 붙이세요. 답 단위로 문단이 잘립니다.",
      scope_missing: () => "이 문서가 무엇을 다루고 무엇을 다루지 않는지 밝히는 문장이 없습니다.",
      scope_missingFix: () => "첫 문단에 대상·기간·건수와 제외 범위를 한 문장으로 적으세요.",
      attribution_missing: (d) => `저자 ${d.author ? "있음" : "없음"} · 기관 ${d.org ? "있음" : "없음"} · 날짜 ${d.date ? "있음" : "없음"} — 출처를 판단할 정보가 부족합니다.`,
      attribution_missingFix: () => "문서 첫머리에 작성자·소속·작성일을 적으세요. 엔진은 누가 쓴 글인지를 함께 본다.",
      vague: (d) => `모호한 표현 ${d.count}가지: ${d.words.join(" · ")}.`,
      vagueFix: () => "「적절히」, 「여러」, 「매우」를 지우고 무엇을 얼마나 했는지로 바꾸세요.",
      strong_claim: (d) => `근거 없는 단정 표현 ${d.count}건: ${d.words.join(" · ")}.`,
      strong_claimFix: () => "「최초」, 「반드시」, 「모두」에는 확인된 근거와 범위를 붙이거나 표현을 낮추세요.",
      thin_text: (d) => `문서가 ${d.chars}자로 짧아 신호가 안정적이지 않습니다.`,
      thin_textFix: () => "400자 이상으로 늘리거나, 짧은 문서임을 전제로 점수를 읽으세요.",
    },
    fixTitle: {
      quote: "직접 인용을 넣으세요",
      numbers: "수치를 넣으세요",
      identifiers: "출처 식별자를 붙이세요",
      claims: "문단을 나누세요",
      repetition: "반복어를 줄이세요",
      structure: "질문형 소제목을 붙이세요",
      scope: "범위를 밝히세요",
      attribution: "저자·기관·날짜를 적으세요",
    },
    fixAction: {
      quote: "원문 한 줄과 출처(자료명·쪽수)를 2~3곳에 넣습니다.",
      numbers: "문장마다 확인한 숫자와 단위를 하나씩 붙입니다.",
      identifiers: "문단마다 관리번호·DOI·URL 가운데 하나를 붙입니다.",
      claims: "한 문단 한 주장으로 나눕니다(5문장 이하).",
      repetition: "반복어를 구체 명칭으로 바꿉니다.",
      structure: "질문형 소제목 3개 이상으로 답 단위를 만듭니다.",
      scope: "대상·기간·건수·제외 범위를 첫 문단에 적습니다.",
      attribution: "작성자·소속·작성일을 첫머리에 적습니다.",
    },
    evidence: {
      quote: (s) => `출처 붙은 인용 ${s.sourcedQuotes} / 전체 인용 ${s.quotes}`,
      numbers: (s) => `수치 ${s.numbers}건 · 1,000자당 ${s.numberDensity}건`,
      identifiers: (s) => `고유 식별자 ${s.identifiers}건`,
      claims: (s) => `40자 이상 문단 ${s.paragraphs}개 중 한 주장 문단 ${s.claimRatio}%`,
      repetition: (s) => `상위 반복어 「${s.topTerm || "—"}」 ${s.topTermShare}% · 문단 ${s.paragraphTermShare}%`,
      structure: (s) => `소제목 ${s.headings}개 · 질문형 ${s.questionHeadings}개`,
      scope: (s) => `정의·범위 표지 문장을 셌습니다`,
      attribution: (s) => `저자 ${s.attribution.author ? "있음" : "없음"} · 기관 ${s.attribution.org ? "있음" : "없음"} · 날짜 ${s.attribution.date ? "있음" : "없음"}`,
    },
    next: {
      quote: "원문 인용 2~3곳과 출처",
      numbers: "확인한 수치와 단위",
      identifiers: "관리번호·DOI·URL",
      claims: "문단당 5문장 이하",
      repetition: "반복어를 구체 명칭으로",
      structure: "질문형 소제목 3개",
      scope: "첫 문단에 범위 한 문장",
      attribution: "작성자·소속·작성일",
    },
    report: (r) => [
      `문서 ${r.stats.chars}자 · ${r.stats.paragraphs}문단 · ${r.stats.sentences}문장을 읽었습니다. 고유 출처 식별자 ${r.stats.identifiers}건, 직접 인용 ${r.stats.quotes}건(출처 붙음 ${r.stats.sourcedQuotes}건)입니다.`,
      `수치는 ${r.stats.numbers}건으로 1,000자당 ${r.stats.numberDensity}건입니다. 5건 이상이면 충분으로 봅니다.`,
      `상위 반복어는 「${r.stats.topTerm || "—"}」이며 전체 단어의 ${r.stats.topTermShare}%입니다. 1.5% 이하면 감점이 없습니다.`,
      `한 주장 문단 비율은 ${r.stats.claimRatio}%입니다(40자 이상 문단 ${r.stats.paragraphs}개 기준, 5문장·420자 이하를 한 주장으로 셈).`,
      `질문형 소제목은 ${r.stats.questionHeadings}개, 전체 소제목은 ${r.stats.headings}개입니다.`,
      `모호한 표현 ${r.stats.vague}가지와 단정 표현 ${r.stats.strongClaims}건을 감점에 반영했습니다(감점 −${r.penalties.vague} − ${r.penalties.strongClaim}).`,
      `인용 준비도는 ${r.score}/100, 등급 ${r.grade}입니다. 판정 규칙 v${r.version}(${r.ruleDate}) — 이 점수는 문서의 진실성을 보증하지 않습니다.`,
    ],
  },
  en: {
    ready: (s) => `${s.chars} chars · ${s.paragraphs} paragraphs · ${s.sentences} sentences · ${s.identifiers} sources`,
    readyShort: (s) => `${s.chars} chars · ${s.paragraphs} paragraphs`,
    empty: "Waiting for a document.",
    noDoc: "There is no document to check.",
    bandPass: "Ready to be cited — the engine has sentences it can quote",
    bandWarn: "Partly ready — few quotable sentences",
    bandFail: "Not ready — the engine will struggle to find evidence to cite",
    scoreNote: (b) => `base ${b}`,
    signalsNote: (n) => `${n} / 8 signals met`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing is blocking citation. What remains is for a person to verify.",
    yes: "yes",
    no: "no",
    words: (n) => `${n}`,
    fixHead: "Fix order",
    fixNote: (n) => `${n} items`,
    copied: "Copied.",
    copyFail: "Could not copy. Check the browser permission.",
    savedMd: "Saved the Markdown file.",
    savedCsv: "Saved the CSV file.",
    printTitle: "Citation readiness",
    reportStatus: "Report · use the print dialog to save as PDF.",
    unknown: "Not verified",
    codes: {
      quote_none: "No direct quotation",
      quote_unsourced: "Quotation without a source",
      numbers_low: "Few statistics",
      ids_none: "No source identifiers",
      ids_few: "Few source identifiers",
      paragraph_long: "Long paragraphs",
      keyword_repeat: "Keyword repetition",
      structure_flat: "No question structure",
      scope_missing: "No definition or scope",
      attribution_missing: "Author, body, date",
      vague: "Vague wording",
      strong_claim: "Unsupported assertion",
      thin_text: "Short document",
    },
    msg: {
      quote_none: () => "There is not a single direct quotation. A generative engine quotes a line of the original most reliably.",
      quote_noneFix: () => "Copy one decisive sentence from an authoritative source and put the source and page right after it.",
      quote_unsourced: (d) => `There are ${d.quotes} quotations, but none carries a source.`,
      quote_unsourcedFix: () => "Add \"— title, page\" or a URL after each quotation. An unsourced quotation is an unverifiable claim.",
      numbers_low: (d) => `Only ${d.count} statistics (${d.density} per 1,000 characters). Without numbers a sentence stays an opinion.`,
      numbers_lowFix: () => "Replace \"many\" with \"47 items\" and \"rose sharply\" with \"25.5%\", with units.",
      ids_none: () => "There is no DOI, ISBN, NAID, accession number or URL.",
      ids_noneFix: () => "Attach one identifier to each piece of evidence. An identifier is the only route back to the original.",
      ids_few: (d) => `Only ${d.count} unique source identifiers. Several claims need several identifiers.`,
      ids_fewFix: () => "Pick one source per paragraph and attach an accession number, DOI or URL.",
      paragraph_long: (d) => `${d.count} paragraphs carry several claims (first: \"${d.first}…\").`,
      paragraph_longFix: () => "Keep one claim per paragraph and move other evidence into its own paragraph.",
      keyword_repeat: (d) => `The top term \"${d.term}\" is ${d.share}% of all words and appears in ${d.paragraphs}% of paragraphs.`,
      keyword_repeatFix: () => "Name the subject specifically instead of repeating one word. Repetition costs points with generative engines.",
      structure_flat: (d) => `No question-style headings (${d.headings} headings).`,
      structure_flatFix: () => "Add headings such as \"What does this cover?\" and \"Why was it done this way?\". Answers become clean paragraphs.",
      scope_missing: () => "Nothing states what this document covers and what it does not.",
      scope_missingFix: () => "Put the subject, period, count and exclusions in one sentence in the first paragraph.",
      attribution_missing: (d) => `Author ${d.author ? "present" : "missing"} · body ${d.org ? "present" : "missing"} · date ${d.date ? "present" : "missing"}.`,
      attribution_missingFix: () => "Put the author, affiliation and date at the top. The engine weighs who wrote it.",
      vague: (d) => `${d.count} vague expressions: ${d.words.join(" · ")}.`,
      vagueFix: () => "Delete \"appropriately\", \"various\" and \"very\"; say what was done and how much.",
      strong_claim: (d) => `${d.count} strong assertions: ${d.words.join(" · ")}.`,
      strong_claimFix: () => "Attach evidence and scope to \"first\", \"always\" and \"all\", or lower the claim.",
      thin_text: (d) => `The document is only ${d.chars} characters, so the signals are unstable.`,
      thin_textFix: () => "Extend it past 400 characters, or read the score as provisional.",
    },
    fixTitle: {
      quote: "Add direct quotations",
      numbers: "Add statistics",
      identifiers: "Attach source identifiers",
      claims: "Split paragraphs",
      repetition: "Cut repeated terms",
      structure: "Add question headings",
      scope: "State the scope",
      attribution: "Add author, body and date",
    },
    fixAction: {
      quote: "Place two or three original lines with source and page.",
      numbers: "Attach one verified number and unit to each key sentence.",
      identifiers: "Attach an accession number, DOI or URL to each paragraph.",
      claims: "One claim per paragraph (five sentences or fewer).",
      repetition: "Replace the repeated term with specific names.",
      structure: "Build three or more question headings.",
      scope: "State subject, period, count and exclusions in the first paragraph.",
      attribution: "Put author, affiliation and date at the top.",
    },
    evidence: {
      quote: (s) => `${s.sourcedQuotes} sourced / ${s.quotes} total quotations`,
      numbers: (s) => `${s.numbers} statistics · ${s.numberDensity} per 1,000 chars`,
      identifiers: (s) => `${s.identifiers} unique identifiers`,
      claims: (s) => `${s.claimRatio}% of ${s.paragraphs} substantial paragraphs hold one claim`,
      repetition: (s) => `top term \"${s.topTerm || "—"}\" ${s.topTermShare}% · in ${s.paragraphTermShare}% of paragraphs`,
      structure: (s) => `${s.headings} headings · ${s.questionHeadings} question headings`,
      scope: (s) => "definition and scope markers counted",
      attribution: (s) => `author ${s.attribution.author ? "yes" : "no"} · body ${s.attribution.org ? "yes" : "no"} · date ${s.attribution.date ? "yes" : "no"}`,
    },
    next: {
      quote: "2–3 sourced quotations",
      numbers: "verified numbers with units",
      identifiers: "accession number, DOI, URL",
      claims: "five sentences per paragraph",
      repetition: "specific names instead of repeats",
      structure: "three question headings",
      scope: "one scope sentence up front",
      attribution: "author, affiliation, date",
    },
    report: (r) => [
      `Read ${r.stats.chars} characters, ${r.stats.paragraphs} paragraphs and ${r.stats.sentences} sentences. ${r.stats.identifiers} unique source identifiers, ${r.stats.quotes} direct quotations (${r.stats.sourcedQuotes} sourced).`,
      `There are ${r.stats.numbers} statistics, ${r.stats.numberDensity} per 1,000 characters. Five or more is treated as sufficient.`,
      `The top repeated term is \"${r.stats.topTerm || "—"}\" at ${r.stats.topTermShare}% of all words. At or below 1.5% there is no penalty.`,
      `The share of one-claim paragraphs is ${r.stats.claimRatio}% (${r.stats.paragraphs} paragraphs of 40+ characters; five sentences and 420 characters or fewer counts as one claim).`,
      `There are ${r.stats.questionHeadings} question headings out of ${r.stats.headings}.`,
      `${r.stats.vague} vague expressions and ${r.stats.strongClaims} strong assertions were counted in the deductions (−${r.penalties.vague} − ${r.penalties.strongClaim}).`,
      `Citation readiness is ${r.score}/100, grade ${r.grade}. Rules v${r.version} (${r.ruleDate}) — this score does not vouch for the truth of the document.`,
    ],
  },
};

const t = T[EN ? "en" : "ko"];
let state = { result: null, filter: "all", text: "" };

function fmt(n) {
  return NF.format(n);
}
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

async function loadSample(name) {
  const file = `data/${name}-${EN ? "en" : "ko"}.md`;
  try {
    const res = await fetch(file, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    const text = await res.text();
    $("#doc-text").value = text;
    run(text);
    document.getElementById("scorecard").scrollIntoView({ block: "start", behavior: "smooth" });
  } catch (err) {
    $("#input-status").textContent = `${file} — ${err.message}`;
  }
}

function run(text) {
  const src = String(text ?? $("#doc-text").value ?? "");
  state.text = src;
  const r = analyze(src, { lang: EN ? "en" : "ko" });
  state.result = r;
  draw(r);
}

function severityCount(r, sev) {
  return r.findings.filter((f) => f.severity === sev).length;
}

function draw(r) {
  const s = r.stats;
  $("#input-status").textContent = r.empty ? t.empty : t.ready(s);
  $("#score").textContent = r.empty ? "—" : r.score.toFixed(1);
  $("#grade").textContent = r.empty ? "—" : r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = r.empty ? "—" : t.scoreNote(r.base);
  const gate = $("#gate");
  gate.dataset.pass = r.empty ? "" : r.score >= 70 ? "1" : "0";
  gate.textContent = r.empty ? "—" : r.score >= 80 ? t.bandPass : r.score >= 60 ? t.bandWarn : t.bandFail;
  $("#c-high").textContent = severityCount(r, "high");
  $("#c-med").textContent = severityCount(r, "med");
  $("#c-low").textContent = severityCount(r, "low");

  const bars = $("#signal-bars");
  bars.textContent = "";
  const met = SIGNALS.filter((x) => signalStatus(x.key, r.signals[x.key]) === "pass").length;
  $("#signals-note").textContent = r.empty ? "—" : t.signalsNote(met);
  for (const sig of SIGNALS) {
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = signalStatus(sig.key, r.signals[sig.key]) === "pass" ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = label(sig.key, EN ? "en" : "ko");
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.round((r.signals[sig.key] / sig.max) * 100)}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${r.signals[sig.key]} / ${sig.max}`;
    row.append(name, track, val);
    bars.appendChild(row);
  }

  drawFindings(r);
  drawSignals(r);
  drawFixes(r);
  drawReport(r);
}

function drawFindings(r) {
  const list = $("#findings");
  list.textContent = "";
  const items = r.findings.filter((f) => state.filter === "all" || f.severity === state.filter);
  if (r.empty) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = t.noDoc;
    list.appendChild(li);
    return;
  }
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = r.findings.length ? t.noFindings : t.noFindings;
    list.appendChild(li);
    return;
  }
  for (const f of items) {
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const code = document.createElement("span");
    code.className = "finding__code";
    code.textContent = t.codes[f.code] || f.code;
    head.appendChild(code);
    if (f.line) {
      const ln = document.createElement("span");
      ln.className = "finding__line";
      ln.textContent = `L${f.line}`;
      head.appendChild(ln);
    }
    const text = document.createElement("p");
    text.className = "finding__text";
    text.textContent = (t.msg[f.code] || (() => f.code))(f);
    const fix = document.createElement("p");
    fix.className = "finding__fix";
    fix.textContent = (t.msg[f.code + "Fix"] || (() => ""))(f);
    body.append(head, text);
    if (fix.textContent) body.appendChild(fix);
    li.append(badge, body);
    list.appendChild(li);
  }
}

function drawSignals(r) {
  const tb = $("#signal-table tbody");
  tb.textContent = "";
  for (const sig of SIGNALS) {
    const tr = document.createElement("tr");
    const status = signalStatus(sig.key, r.signals[sig.key]);
    const name = document.createElement("td");
    name.className = "name";
    name.textContent = label(sig.key, EN ? "en" : "ko");
    const sc = document.createElement("td");
    sc.className = "num";
    sc.textContent = r.empty ? "—" : `${r.signals[sig.key]} / ${sig.max}`;
    const ev = document.createElement("td");
    ev.textContent = r.empty ? "—" : (t.evidence[sig.key] || (() => ""))(r.stats);
    const nx = document.createElement("td");
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.dataset.state = status;
    chip.textContent = status === "pass" ? (EN ? "met" : "충족") : status === "warn" ? (EN ? "partly" : "부분") : (EN ? "short" : "부족");
    nx.append(chip, document.createTextNode(" " + (t.next[sig.key] || "")));
    tr.append(name, sc, ev, nx);
    tb.appendChild(tr);
  }
}

function drawFixes(r) {
  const grid = $("#fix-cards");
  grid.textContent = "";
  $("#fixes-note").textContent = r.empty ? "—" : t.fixNote(r.topFixes.length);
  const ol = $("#fix-list");
  ol.textContent = "";
  if (r.empty || !r.topFixes.length) {
    const li = document.createElement("li");
    li.textContent = r.empty ? t.noDoc : t.noFindings;
    ol.appendChild(li);
    return;
  }
  r.topFixes.forEach((f, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const rank = document.createElement("span");
    rank.className = "fixcard__rank";
    rank.textContent = `${EN ? "FIX" : "고칠 곳"} ${i + 1}`;
    const h = document.createElement("h3");
    h.textContent = t.fixTitle[f.key];
    const p = document.createElement("p");
    p.textContent = t.fixAction[f.key];
    const lost = document.createElement("span");
    lost.className = "fixcard__lost";
    lost.textContent = EN ? `−${f.lost} points available` : `회수 가능 ${f.lost}점`;
    card.append(rank, h, p, lost);
    grid.appendChild(card);

    const li = document.createElement("li");
    li.innerHTML = "";
    const b = document.createElement("b");
    b.textContent = t.fixTitle[f.key];
    li.append(b, document.createTextNode(" — " + t.fixAction[f.key]));
    ol.appendChild(li);
  });
}

function drawReport(r) {
  const ol = $("#report-body");
  ol.textContent = "";
  if (r.empty) {
    const li = document.createElement("li");
    li.textContent = t.noDoc;
    ol.appendChild(li);
    return;
  }
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function summaryText() {
  const r = state.result;
  if (!r || r.empty) return "";
  const lines = [
    EN ? `CiteReady — ${r.score}/100 (${r.grade})` : `CiteReady — ${r.score}/100 (${r.grade})`,
    EN ? t.ready(r.stats) : t.ready(r.stats),
    ...t.report(r),
    "",
    ...r.topFixes.map((f, i) => `${i + 1}. ${t.fixTitle[f.key]} — ${t.fixAction[f.key]}`),
  ];
  return lines.join("\n");
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function saveFile(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function stamp() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
}

$("#run-btn").addEventListener("click", () => run());
$("#clear-btn").addEventListener("click", () => { $("#doc-text").value = ""; run(""); });
$("#load-weak").addEventListener("click", () => loadSample("sample-weak"));
$("#sample-weak").addEventListener("click", () => loadSample("sample-weak"));
$("#sample-strong").addEventListener("click", () => loadSample("sample-strong"));
$("#file-input").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  $("#doc-text").value = await file.text();
  run();
});
$("#doc-text").addEventListener("input", () => {
  const s = state.result ? state.result.stats : null;
  $("#input-status").textContent = s ? t.readyShort({ ...s, chars: $("#doc-text").value.length }) : t.empty;
});
$$(".seg").forEach((btn) => btn.addEventListener("click", () => {
  $$(".seg").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  state.filter = btn.dataset.sev;
  if (state.result) drawFindings(state.result);
}));
$("#copy-fixes").addEventListener("click", () => copyText(summaryText(), $("#copy-status")));
$("#copy-report").addEventListener("click", () => {
  const r = state.result;
  if (!r || r.empty) return;
  copyText(t.report(r).join("\n"), $("#report-status"));
});
$("#export-md").addEventListener("click", () => {
  const r = state.result;
  if (!r || r.empty) return;
  saveFile(`citeready-${stamp()}.md`, toMarkdown(r, EN ? "en" : "ko"), "text/markdown;charset=utf-8");
  $("#report-status").textContent = t.savedMd;
});
$("#export-csv").addEventListener("click", () => {
  const r = state.result;
  if (!r || r.empty) return;
  saveFile(`citeready-${stamp()}.csv`, toCSV(r), "text/csv;charset=utf-8");
  $("#report-status").textContent = t.savedCsv;
});
$("#print-report").addEventListener("click", () => window.print());

// 첫 화면: 표본을 자동으로 점검해 빈 화면을 두지 않는다.
loadSample("sample-weak");
