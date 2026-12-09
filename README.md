# CiteReady — 인용될 준비가 되었나

문서를 붙여넣으면 **생성형 엔진(검색·답변 AI)이 인용할 준비가 되었는지** 여덟 신호로 점검하는 정적 페이지입니다.
문서를 고쳐 쓰지 않고, 붙여넣은 글은 어디로도 전송되지 않습니다.

- 라이브: <https://changgi.github.io/citeready/>
- 영문판: <https://changgi.github.io/citeready/?lang=en>
- 원본 자산: Claude 백업 세션 `2c998e2f`의 「AI 인용 가능성 점검표」(2026) — GEO(Generative Engine Optimization) 기법을 실무 점검표로 옮긴 문서
  → `deliverables/claude-export-full-audit-20261208/recovered/2c998e2f/AI인용_점검표.md`

## 무엇을 세는가

| 신호 | 배점 | 세는 것 |
| --- | ---: | --- |
| 직접 인용 | 20 | 인용 부호·인용문, 그중 출처 표시가 붙은 것 |
| 수치 | 16 | 단위가 붙은 숫자(%, 건, 배, km …), 1,000자당 밀도 |
| 출처 식별자 | 18 | DOI·ISBN·ISSN·NAID·관리번호·URL·보고서 번호 |
| 문단 밀도 | 12 | 40자 이상 문단 중 5문장·420자 이하 비율 |
| 키워드 반복 | 10 | 상위 반복어의 단어 점유율과 문단 점유율 |
| 질문형 구조 | 10 | 「무엇·왜·어떻게」로 시작하는 소제목 |
| 정의·범위 | 8 | 대상·기간·범위·정의를 밝히는 문장 |
| 저자·기관·날짜 | 6 | 작성자·소속·작성일 |

감점: 모호한 표현(최대 −6), 근거 없는 단정(최대 −5). 점수는 100점 만점, 등급 A+ ≥90 · A ≥80 · B ≥70 · C ≥60 · D ≥45 · F.

**점수는 문서의 진실성을 보증하지 않습니다.** 인용 준비도는 가시성의 문제이고, 수치와 인용이 맞는지는 사람이 확인해야 합니다.

## 품질

| 검증 | 결과 |
| --- | --- |
| 단위 테스트 (vitest) | 32 passed |
| Playwright 실조작 | 26/26 |
| design-17 (KO·EN, 라이브) | 100.0 A+ · 게이트 4/4 |
| UI Craft strict (KO·EN) | 100.0 A+ (core 6/6 · ext 9/9 · gate 3/3) |
| check_i18n --strict | 12/12 · 영문 한글 비율 0.000 |
| 넘침 (1920 / 390) | 0 / 0 |
| 외부 CDN | 0 |

## 실행

```bash
npm test                 # 단위 테스트
python3 scripts/e2e_check.py --shots snapshots
python3 scripts/verify_all.py --tag local   # design-17 + ui-craft + i18n
python3 harness/check.py --with-e2e --with-audit
python3 -m http.server 8080 --bind 127.0.0.1
```

## 원칙

1. **센 것만 셉니다.** 없는 출처를 만들지 않습니다.
2. **진실은 판정하지 않습니다.** 준비도만 봅니다.
3. **반복은 감점입니다.** 키워드 반복은 검색 노출을 늘려도 생성형 인용에는 불리합니다.

MIT License · © 2026 송창기
