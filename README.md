# picasso — Meta Astryx 100% Pure UI Agent Skill

`base_crud_template`의 엔터프라이즈 기준정보 UX 아키텍처와 Meta의 오픈소스 디자인 시스템 **[Astryx (`@astryxdesign/core`)](https://github.com/meta/astryx)**를 결합하여, **모든 UI 요소를 100% Astryx 컴포넌트와 시맨틱 토큰으로만 생성·검증**하는 OpenCode / Coding Agent 스킬입니다.

---

## 주요 특징

- **100% Pure Astryx 강제:** Raw HTML UI 태그(`<div>`, `<button>`, `<input>`, `<table>` 등), `style={{}}`, 하드코딩 색상(`#hex`, `rgb()`)을 금지하고 Astryx 컴포넌트 + 시맨틱 토큰 + StyleX `xstyle`만 사용합니다.
- **3단계 화면 조립 엔진:**
  1. **사내 검증 CRUD 4종 패턴:** Tree+Drawer, Flat DB Table, Spec Workbench+Shuttle, Batch Grid I/O
  2. **Astryx 공식 58종 페이지 + 726종 블록 동적 탐색:** `npx astryx build` / `template` 연동으로 예시에 없는 페이지(대시보드, 칸반, 설정, 위자드, 상세, AI 챗 등)도 일관되게 생성
  3. **Outside-In 조립 문법:** 174개 전체 Astryx 컴포넌트 색인을 기반으로 신규 커스텀 화면도 100% Astryx로 조립
- **Meta Astryx 공식 차트 표준 내장:** `recharts` + Astryx 56종 데이터 시각화 토큰(`--color-data-*`) + `useTheme()` + Astryx `<Card>` 툴팁·범례
- **자동 순수도 검증 하네스 (`scripts/validate_astryx.mjs`):** Node.js 기반 무의존성 정적 검증기로 Astryx 규칙 위반을 자동 탐지·자가 수정합니다.

---

## 디렉터리 구조

```text
picasso/
├── SKILL.md                                  # 에이전트 핵심 3-레이어 아키텍처 및 실행 파이프라인
├── README.md                                 # 설치, 쇼케이스 실행, 수동 검증 가이드
├── references/
│   ├── astryx-strict-rules.md                # 100% Astryx 강제 규칙 & Raw HTML 대체 매핑표
│   ├── astryx-catalog.md                     # 174개 Astryx 컴포넌트 & 58개 페이지 템플릿 전체 색인
│   ├── crud-archetypes.md                    # 4종 CRUD + 10종 실전 쇼케이스 패턴 선택 가이드
│   └── astryx-gotchas.md                     # 실전 함정 11종 (가상화 Table, stylex 크래시, Canvas 토큰 등)
├── templates/
│   ├── starter/                              # 신규 프로젝트 부트스트랩 스캐폴드
│   └── patterns/                             # 100% Pure Astryx 검증 레퍼런스 패턴 6종
├── showcase/                                 # 바로 실행 가능한 10개 탭 풀 벤치마크 쇼케이스 앱
│   ├── package.json / vite.config.ts / astryx-themes.ts
│   └── src/
│       ├── App.tsx                           # AppShell + 10종 SideNav + Ctrl+K CommandPalette + Light/Dark
│       └── pages/                            # 1~3(엔터프라이즈 상급) + 4~6(끝판왕) + 7~10(상위 1% 전용 엔진)
└── scripts/
    └── validate_astryx.mjs                   # Astryx 순수도 자동 정적 검증기 (Node.js)
```

---

## 사내 OpenCode 설치 방법

### 1. 전역 스킬로 설치 (권장 — 모든 프로젝트에서 사용)

```bash
# macOS / Linux / Git Bash
git clone https://github.com/WOOJU-KIM/picasso.git ~/.config/opencode/skills/picasso

# Windows (PowerShell)
git clone https://github.com/WOOJU-KIM/picasso.git "$HOME\.config\opencode\skills\picasso"
```

### 2. 프로젝트 전용 스킬로 설치

```bash
git clone https://github.com/WOOJU-KIM/picasso.git .opencode/skills/picasso
```

### 3. 최신 버전 업데이트

```bash
cd ~/.config/opencode/skills/picasso
git pull
```

---

## OpenCode 사용 예시

OpenCode 채팅에서 다음과 같이 요청하면 `picasso` 스킬이 활성화됩니다.

- *"picasso 스킬로 설비 기준정보 관리 화면 만들어줘. 좌측에 공정-설비군 N단 트리, 우측에 가상화 테이블, 행 클릭하면 Drawer로 수정되게 해줘."*
- *"picasso로 공통코드 단일 DB 테이블 조회/필터/페이징 화면 만들어줘."*
- *"picasso로 실시간 공정 수율 모니터링 대시보드 만들어줘. 상단 KPI 4개, 추이 꺾은선 차트, 설비별 불량 막대 차트, 하단 알람 테이블 포함."*
- *"기존 `src/pages/SpecPage.tsx`를 picasso 기준으로 100% Astryx 컴포넌트로 리팩토링하고 검증해줘."*

---

## 10종 인터랙티브 쇼케이스 실행 (로컬 데모)

이 저장소에 포함된 `showcase/` 앱으로 **엔터프라이즈 상급(1~3) · 끝판왕 Tier-0(4~6) · 상위 1% 전용 엔진(7~10)** 총 10개 페이지를 바로 실행해 볼 수 있습니다.

```bash
cd showcase
npm install
npm run dev
```

- **1~3번 (엔터프라이즈 상급):** Fab SPC 이상 관제, AI 에이전트 Eval 스튜디오, ECO 변경관리 승인 포털
- **4~6번 (끝판왕 Tier-0):** 3-Pane RCA 타임머신 & What-if 워룸, 노코드 파이프라인 DAG IDE, Swarm 멀티 에이전트 관제 타워
- **7~10번 (상위 1% 전용 엔진):** 2D 무한 노드·와이어 캔버스 & 300mm 웨이퍼 맵, 수식 파서 엑셀(8,000셀), 실시간 CRDT 동시 편집기, APS 드래그 간트 스케줄러

---

## Astryx 순수도 수동 검증

Node.js(18+)만 있으면 별도 패키지 설치 없이 바로 실행할 수 있습니다.

```bash
# 특정 프로젝트의 src 디렉터리 검증
node scripts/validate_astryx.mjs ./src

# 단일 파일 검증
node scripts/validate_astryx.mjs ./src/pages/MyPage.tsx

# JSON 리포트 출력 (CI/자동화 연동)
node scripts/validate_astryx.mjs ./src --json

# 앱 루트(Theme/CSS import) 검사 제외하고 컴포넌트 파일만 검증
node scripts/validate_astryx.mjs ./src/components --component-only
```
