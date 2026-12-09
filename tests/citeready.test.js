import { describe, it, expect } from "vitest";
import fs from "node:fs";
import {
  analyze, splitBlocks, splitSentences, findQuotes, findNumbers, findIdentifiers,
  contentTerms, signalStatus, label, toMarkdown, toCSV, SIGNALS, VERSION,
} from "../assets/citeready.js";

const ko = (f) => fs.readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8");
const weak = ko("sample-weak-ko.md");
const strong = ko("sample-strong-ko.md");
const strongEn = ko("sample-strong-en.md");

describe("reading blocks", () => {
  it("splits headings, quotes and paragraphs", () => {
    const blocks = splitBlocks("# Title\n\nA paragraph.\n\n> quoted line\n\n## Next\n\n- item");
    expect(blocks.map((b) => b.kind)).toEqual(["h1", "p", "quote", "h2", "li"]);
  });
  it("keeps heading level", () => {
    const blocks = splitBlocks("### Three\n\ntext");
    expect(blocks[0].kind).toBe("h3");
    expect(blocks[0].text).toContain("Three");
  });
  it("tracks a start line for findings", () => {
    const blocks = splitBlocks("first para\n\nsecond para");
    expect(blocks[1].startLine).toBe(3);
  });
  it("splits sentences on terminal punctuation", () => {
    expect(splitSentences("One. Two! Three?")).toHaveLength(3);
    expect(splitSentences("끝났다. 다음 문장이다.")).toHaveLength(2);
  });
  it("returns nothing for empty input", () => {
    expect(splitBlocks("")).toEqual([]);
    expect(splitSentences("")).toEqual([]);
  });
});

describe("counting quotations", () => {
  it("finds inline and block quotations", () => {
    const s = 'He wrote "the original title stays as written" (p. 18).\n\n> another quoted line here — source';
    const q = findQuotes(splitBlocks(s));
    expect(q).toHaveLength(2);
    expect(q.filter((x) => x.sourced)).toHaveLength(2);
  });
  it("marks a quotation without a source", () => {
    const q = findQuotes(splitBlocks('A line "with a quoted sentence inside" and nothing else.'));
    expect(q[0].sourced).toBe(false);
  });
});

describe("counting statistics", () => {
  it("counts numbers with units", () => {
    const n = findNumbers("47건 가운데 12건(25.5%)이었다.");
    expect(n.length).toBeGreaterThanOrEqual(3);
    expect(n.some((x) => x.raw.includes("%"))).toBe(true);
  });
  it("does not count a bare year", () => {
    expect(findNumbers("2026년에 시작했다.")).toHaveLength(0);
  });
  it("counts a year with a different unit", () => {
    expect(findNumbers("기간은 3년이었다.")).toHaveLength(1);
  });
  it("counts grouped thousands", () => {
    expect(findNumbers("모두 3,400장이다.")[0].raw).toContain("3,400");
  });
});

describe("counting identifiers", () => {
  it("finds DOI, NAID, accession number and URL once each", () => {
    const ids = findIdentifiers("관리번호 EX-1954-0017, NAID 00000000, DOI 10.0000/example.2026.001, https://example.org/record/EX-1954-0017");
    expect(ids.length).toBeGreaterThanOrEqual(4);
  });
  it("returns unique values only", () => {
    const ids = findIdentifiers("https://example.org/a https://example.org/a");
    expect(ids).toHaveLength(1);
  });
  it("finds nothing in plain prose", () => {
    expect(findIdentifiers("기록을 정리했다.")).toEqual([]);
  });
});

describe("keyword counting", () => {
  it("drops stop words", () => {
    const terms = contentTerms("the records and the archive");
    const words = terms.map(([w]) => w);
    expect(words).not.toContain("the");
    expect(words).not.toContain("and");
    expect(words).toContain("records");
    expect(words).toContain("archive");
  });
  it("sorts by frequency", () => {
    const terms = contentTerms("기록 기록 기록 보존 보존");
    expect(terms[0]).toEqual(["기록", 3]);
  });
});

describe("scoring", () => {
  it("scores the strong sample as A+", () => {
    const r = analyze(strong, { lang: "ko" });
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.grade).toBe("A+");
    expect(r.signals.quote).toBe(20);
    expect(r.signals.identifiers).toBe(18);
  });
  it("scores the strong English sample as A or better", () => {
    const r = analyze(strongEn, { lang: "en" });
    expect(r.score).toBeGreaterThanOrEqual(85);
    expect(["A+", "A"]).toContain(r.grade);
  });
  it("scores the weak sample low", () => {
    const r = analyze(weak, { lang: "ko" });
    expect(r.score).toBeLessThan(30);
    expect(r.findings.some((f) => f.code === "ids_none")).toBe(true);
    expect(r.findings.some((f) => f.code === "keyword_repeat")).toBe(true);
  });
  it("never exceeds any signal maximum", () => {
    for (const sample of [weak, strong, strongEn]) {
      const r = analyze(sample);
      for (const s of SIGNALS) {
        expect(r.signals[s.key]).toBeGreaterThanOrEqual(0);
        expect(r.signals[s.key]).toBeLessThanOrEqual(s.max);
      }
    }
  });
  it("keeps every point accounted for", () => {
    const r = analyze(strong);
    const sum = SIGNALS.reduce((n, s) => n + r.signals[s.key], 0);
    expect(r.base).toBe(sum);
    expect(r.score).toBeLessThanOrEqual(sum);
  });
  it("is deterministic", () => {
    expect(analyze(strong).score).toBe(analyze(strong).score);
    expect(analyze(strong).findings.map((f) => f.code)).toEqual(analyze(strong).findings.map((f) => f.code));
  });
  it("returns an empty result for no document", () => {
    const r = analyze("");
    expect(r.empty).toBe(true);
    expect(r.score).toBe(0);
    expect(r.stats.chars).toBe(0);
  });
  it("assigns a valid severity to every finding", () => {
    const r = analyze(weak);
    for (const f of r.findings) expect(["high", "med", "low"]).toContain(f.severity);
  });
  it("offers at most three fixes, largest loss first", () => {
    const r = analyze(weak);
    expect(r.topFixes.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < r.topFixes.length; i++) {
      expect(r.topFixes[i - 1].lost).toBeGreaterThanOrEqual(r.topFixes[i].lost);
    }
  });
  it("detects vague wording and assertions", () => {
    const r = analyze("이 사업은 반드시 최초로 성공할 것입니다. 적절히 여러 가지를 진행합니다.");
    expect(r.stats.vague).toBeGreaterThan(0);
    expect(r.stats.strongClaims).toBeGreaterThan(0);
    expect(r.penalties.vague + r.penalties.strongClaim).toBeGreaterThan(0);
  });
});

describe("signal status and labels", () => {
  it("maps ratio to pass / warn / fail", () => {
    expect(signalStatus("quote", 20)).toBe("pass");
    expect(signalStatus("quote", 10)).toBe("warn");
    expect(signalStatus("quote", 0)).toBe("fail");
  });
  it("labels signals in both languages", () => {
    expect(label("quote", "ko")).toBe("직접 인용");
    expect(label("quote", "en")).toBe("Direct quotation");
  });
});

describe("exports", () => {
  it("writes a markdown report with the score", () => {
    const md = toMarkdown(analyze(strong), "ko");
    expect(md).toContain("# 인용 준비 점검 결과");
    expect(md).toContain("97");
    expect(md).toContain("직접 인용");
  });
  it("writes English markdown", () => {
    const md = toMarkdown(analyze(strongEn, { lang: "en" }), "en");
    expect(md).toContain("# Citation readiness report");
    expect(md).toContain("Direct quotation");
  });
  it("writes nine csv lines", () => {
    const csv = toCSV(analyze(strong)).split("\n");
    expect(csv[0]).toBe("signal,score,max");
    expect(csv.filter(Boolean)).toHaveLength(11);
  });
  it("keeps the engine version", () => {
    expect(analyze(strong).version).toBe(VERSION);
  });
});
