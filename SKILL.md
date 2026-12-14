---
name: picasso
description: Meta Astryx(@astryxdesign/core) 디자인 시스템을 기반으로 모든 UI 요소를 100% Astryx 컴포넌트와 시맨틱 토큰으로만 구현하는 엔터프라이즈 웹 UI 생성·검증 스킬입니다. 기준정보 CRUD 화면(트리+Drawer, 단일 DB 테이블, 워크벤치+셔틀, 대량 편집 시트), 대시보드(Recharts+Astryx 데이터 토큰), 설정, 상세, 위자드, 칸반, AI 챗 등 신규 웹 페이지 제작·리팩토링·UI 표준화 요청 시 사용합니다.
---

# Meta Astryx 100% Pure UI 생성 스킬 (`picasso`)

## 목적
`base_crud_template`에서 검증된 엔터프라이즈 UX 아키텍처와 Meta의 **Astryx (`@astryxdesign/core`)** 디자인 시스템을 결합해, **모든 화면 요소를 100% Astryx 컴포넌트와 시맨틱 토큰으로만 구성**하는 일관되고 테마 독립적인 React + TypeScript 웹 UI를 생성·검증한다.

- **적용 범위:** 기준정보 CRUD 4종(주력) + 대시보드·분석·설정·상세·위자드·칸반·탐색기·AI 챗 등 모든 엔터프라이즈 웹 화면
- **핵심 원칙:** Raw HTML UI 태그(`<div>`, `<button>`, `<input>`, `<select>`, `<table>`, `<a>` 등), `style={{}}`, 하드코딩 색상(`#hex`, `rgb()`)을 금지하고 Astryx 컴포넌트 props·StyleX `xstyle`·시맨틱 CSS 변수만 사용한다.

---

## 3-레이어 아키텍처 & 3단계 화면 탐색 엔진 (사내 웹 95%+ 커버)

사용자 요청이 들어오면 아래 3-레이어 원칙과 3단계 탐색 우선순위로 화면을 설계한다. **절대 빈 화면에서 `<div>`로 레이아웃을 임의 설계하지 않는다.**

### 3-레이어 구현 표준
1. **레이어 1 — 일반 업무 UI (~80%):** CRUD, 승인 포털, 설정, AI 챗, 칸반, IDE, 협업 폼 → **100% `@astryxdesign/core` 174종 컴포넌트** + 네이티브 레이아웃 prop(`VStack height="100%" minHeight={0}`, `StackItem size="fill"`)
2. **레이어 2 — 차트·분석 대시보드 (~15%):** SPC 관리도, 추이, 막대, 산점도, 누적 영역 → **`recharts` + Astryx `--color-data-*` 토큰 + Astryx `<Card>` 툴팁**
3. **레이어 3 — 상위 1% 특수 인터랙티브 엔진 (~5%):** 무한 노드·와이어 캔버스, 웨이퍼 맵, 수식 스프레드시트, 드래그 APS 간트 스케줄러 → **외곽 셸·툴바·인스펙터·필터는 100% Astryx**, 내부 `<canvas>`/`<svg>` 본체만 **`useTheme().token()`**(`--color-background-surface`, `--color-background-body`, `--color-border`, `--color-text-primary`, `--color-data-categorical-*`)으로 바인딩하여 Light/Dark 테마 자동 연동

### 3단계 화면 탐색 우선순위
| 우선순위 | 조건 | 참조/실행 방법 |
| :--- | :--- | :--- |
| **1순위 (사내 CRUD 4종 + 검증 10종 쇼케이스)** | 기준정보 CRUD, SPC 관제, AI Eval, ECO 승인, 3-Pane RCA 워룸, DAG IDE, Swarm 칸반, 노드 캔버스/웨이퍼, 수식 시트, CRDT 협업, APS 간트 | `references/crud-archetypes.md`, `templates/patterns/*.tsx`, `showcase/src/pages/*.tsx` |
| **2순위 (공식 58종 페이지 + 726종 블록)** | 그 외 대시보드, 설정, 위자드, 상세, 문서, 로그인 등 | `npx astryx build "<요청 설명>"` → `npx astryx template <id> --skeleton` (CLI 불가 시 `references/astryx-catalog.md` 참조) |
| **3순위 (신규 커스텀 화면)** | 위 패턴에 없는 완전히 새로운 화면 | **Outside-In 조립 문법** (`Theme` → `AppShell` → `Layout(start/content/end)` → `Grid`/`VStack`/`HStack` → Astryx 174종) |

---

## 실행 파이프라인 (순서 엄수)

### Step 1. 요구사항 진단 & 모드 분기 (Intake)
1. 요청이 **신규 제작(Greenfield)**인지 **기존 페이지 리팩토링(Brownfield)**인지 먼저 판별한다.
2. 사용자의 요청에서 **도메인, 핵심 작업(조회/생성/수정/매핑/대량편집/모니터링), 데이터 계층 여부(N단 트리 vs 평면 테이블), 차트/시각화 포함 여부**를 파악한다.
3. 정보가 현저히 부족하면 구현 전에 최대 3~4개의 짧은 질문만 던진다(예: 데이터 계층 유무, 주요 컬럼/입력 필드, 필요한 필터·액션).
4. 위 **3단계 탐색 엔진**에 따라 적용할 프레임과 패턴을 확정한다.

#### [필수] 기존 웹페이지 리팩토링(Brownfield) 전용 프로토콜 — "스킨 갈이" 금지
기존 페이지를 Astryx로 리팩토링할 때 **기존 JSX/DOM 구조를 유지한 채 태그와 색상만 1:1 치환(`div → VStack`, `#hex → var(--color-*)`)하는 것을 절대 금지한다.** 반드시 아래 3단계 해체·재조립(Re-architecture) 절차를 따른다.
1. **R1. 비즈니스 로직·기능 명세만 추출:** 기존 코드에서 UI 마크업과 CSS는 무시하고 **데이터 타입, API/핸들러, 상태(state), 사용자 기능 목록**만 추출한다.
2. **R2. 정보 구조(IA) 폐기 & 아키타입 재매핑:** 기존 레이아웃(거대한 상단 검색 박스, 행별 버튼 난립, 중첩 모달 등)을 폐기하고, 추출한 기능을 **1~2순위 Astryx 아키타입**(`AppShell` + `Layout(start/content/end)` + `Toolbar` + `Drawer`/`Table`)에 새로 배치한다.
3. **R3. 레거시 스타일 완전 제거:** 대상 화면의 기존 `className="..."`, 페이지 전용 `.css`, Tailwind/타 UI 라이브러리 클래스를 제거하고 Astryx 컴포넌트 props와 시맨틱 토큰으로만 재조립한다. (기존 앱 전체가 점진 마이그레이션 중이면 대상 라우트/컴포넌트 단위로 격리하되, 대상 파일 내부에 레거시 스타일을 남기지 않는다.)

### Step 2. 설계 블루프린트 선승인 게이트 (Design Gate)
코드를 작성하기 전에 아래 내용을 간결한 마크다운으로 먼저 제시하고 사용자 확인을 받는다. (단, 사용자가 "확인 없이 바로 만들어줘"라고 명시한 경우 생략 가능)
1. **선정 패턴 & AppShell 프레임:** `TopNav` / `SideNav` / `LayoutPanel` / `Drawer` / `Dialog` 구성
2. **(리팩토링 시 필수) As-Is 문제점 → To-Be 구조 변화표:** 기존 페이지의 레이아웃·밀도·UX 문제를 Astryx 패턴으로 어떻게 재설계하는지 명시 (단순 색상 변경이 아님을 증명)
3. **영역별 Astryx 컴포넌트 매핑:** 어떤 Astryx 컴포넌트를 어느 슬롯에 배치할지 명시
4. **데이터 스키마 / 컬럼 / 폼 필드 / 차트 구성(해당 시)**

### Step 3. 프로젝트 부트스트랩 & Astryx 스펙 검증 (Prop 환각 방지)
1. **신규 프로젝트인 경우:** `templates/starter/`를 참조해 `package.json`, `astryx-themes.ts`, `src/index.css`, `src/App.tsx`를 구성한다.
   - 필수 패키지: `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@stylexjs/stylex`, `lucide-react`, `react` (19+), `react-dom` (19+)
   - 차트가 필요한 경우: `recharts` 추가
   - 개발 도구: `@astryxdesign/cli`, `vite`, `@vitejs/plugin-react`, `typescript`
2. **Prop 환각 방지 규칙 (필수):**
   - 작업 프로젝트에 `@astryxdesign/cli`가 설치되어 있으면, 익숙하지 않거나 처음 쓰는 컴포넌트는 작성 전에 반드시 실제 props를 조회한다.
     ```bash
     npx astryx component <Name1> <Name2> --dense
     ```
   - CLI가 없는 환경이면 반드시 `references/astryx-catalog.md`와 `templates/patterns/`의 검증된 import 경로와 props만 사용한다. **추측으로 없는 prop을 만들지 않는다.**

### Step 4. 100% Pure Astryx 구현 & 디자인 품질 적용
코드를 작성하기 전에 `references/astryx-strict-rules.md`, `references/design-quality.md`, `references/astryx-gotchas.md`를 읽고 아래 절대 규칙과 디자인 품질 기준을 준수한다.

1. **루트 필수 래핑:** 앱 최상위를 `<Theme theme={themes[defaultThemeSlug]} mode={themeMode}>`로 감싸고, `src/index.css` 최상단에 `@import '@astryxdesign/core/reset.css';`와 `@import '@astryxdesign/core/astryx.css';`를 import한다.
2. **모든 UI 요소 Astryx 사용:**
   - 레이아웃: `AppShell`, `TopNav`, `SideNav`, `Layout`, `LayoutHeader`, `LayoutPanel`, `LayoutContent`, `LayoutFooter`, `VStack`, `HStack`, `Stack`, `StackItem`, `Grid`, `GridSpan`, `Center`, `ScrollableArea`, `Section`, `Divider`
   - 데이터/목록: `Table`, `TreeList`, `List`/`ListItem`, `MetadataList`/`MetadataListItem`, `Card`/`ClickableCard`/`SelectableCard`, `Pagination`, `PowerSearch`, `Toolbar`, `EmptyState`, `Skeleton`
   - 폼/입력: `FormLayout`, `Field`, `TextInput`, `NumberInput`, `TextArea`, `Selector`, `MultiSelector`, `ComplexSelector`, `Typeahead`, `Switch`, `CheckboxInput`, `CheckboxList`, `RadioList`, `DateInput`, `DateRangeInput`, `TimeInput`, `FileInput`, `Slider`, `SegmentedControl`
   - 액션/피드백: `Button`, `IconButton`, `ButtonGroup`, `ToggleButton`, `DropdownMenu`, `MoreMenu`, `ContextMenu`, `CommandPalette`, `Drawer`, `Dialog`, `AlertDialog`, `Popover`, `Tooltip`, `HoverCard`, `Banner`, `Badge`, `StatusDot`, `Token`, `ProgressBar`, `Spinner`, `useToast`
   - 타이포/미디어: `Heading`, `Text`, `Link`, `Code`, `CodeBlock`, `Markdown`, `Avatar`, `Thumbnail`, `Timestamp`, `Kbd`, `Breadcrumbs`, `TabList`/`Tab`, `Stepper`/`Step`, `Collapsible`
3. **아이콘 정책 (1-A):**
   - Astryx `<Icon />` 및 컴포넌트 내장 아이콘 슬롯을 우선 활용하고, 도메인별 보조 아이콘이 필요할 때 `lucide-react` 아이콘을 Astryx 컴포넌트(`Button icon={...}`, `SideNavItem icon={...}`, `TopNavHeading logo={...}`)의 슬롯으로 전달한다.
4. **차트·데이터 시각화 표준 (Meta Astryx 공식 패턴):**
   - 차트는 **`recharts`** (`ResponsiveContainer`, `LineChart`, `BarChart`, `AreaChart`, `ComposedChart`, `PieChart`, `ScatterChart`)를 사용한다.
   - 색상은 하드코딩 금지, 반드시 **Astryx 데이터 시각화 토큰**(`var(--color-data-categorical-blue/orange/green/purple/teal/pink/cyan/red/brown/indigo)`, `var(--color-data-neutral)`, 순차 램프 `--color-data-*-1..5`)을 사용한다.
   - 차트의 **툴팁과 범례는 Astryx 컴포넌트**(`<Card>`, `<VStack>`, `<HStack>`, `<Text>`, `<StatusDot>`/`<Icon>`)로 커스텀 렌더링한다.
   - `<canvas>`나 특수 시각화(Wafer Map 등)가 불가피하면 `useTheme()`(`@astryxdesign/core/theme`)으로 런타임 토큰 값을 읽어 주입하고 해당 요소에만 `// @astryx-allow: <사유>` 주석을 남긴다.
5. **Astryx Table 가상화 & 런타임 안전 규칙 (치명적 함정 방지):**
   - `useTableRowsVirtualization`을 사용하는 대용량 `Table`은 `idKey="id"`, `virtualization={rowsVirtualization}`, `plugins={{ selection, sortable, ... }}` 객체 형식을 사용하며, `columns`에 **커스텀 `renderCell`을 넣지 않는다**.
   - 일반 Vite(`@vitejs/plugin-react`) 환경에서는 `stylex.create()`를 호출하면 브라우저 런타임 흰 화면 크래시가 발생하므로 **절대 사용하지 말고** `<VStack height="100%" minHeight={0}>` 및 `<StackItem size="fill">` 네이티브 prop을 사용한다.
   - `<canvas>`/`<svg>`에서 `useTheme().token()` 호출 시 반드시 공식 배경 토큰(`--color-background-surface`, `--color-background-body`, `--color-background-card`)을 사용한다 (`--color-background-wash`는 미존재 토큰으로 Canvas가 검은색으로 깨짐).
   - `gap`/`padding` 등 `SpacingStep`은 반드시 공식 스케일(`0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10`)만 사용한다 (`2.5` 등 금지).
6. **예외 주석 규칙:**
   - 브라우저 API 상 불가피한 비-Astryx 요소(`<canvas>`, 파일 input 트리거, 써드파티 차트 래퍼 등)만 바로 윗줄에 `// @astryx-allow: <구체적 사유>`를 명시한다. 일반 레이아웃/버튼/폼에는 절대 예외 주석을 쓰지 않는다.

### Step 5. 자동 검증 하네스 & 시각 검수 루프 (Harness + Visual QA)
코드 생성·리팩토링을 마치면 반드시 아래 검증을 순서대로 실행한다.

1. **Astryx 순수도 & 레거시 오염 정적 검증 (필수):**
   ```bash
   node <skill-dir>/scripts/validate_astryx.mjs <target-src-dir>
   ```
   - `ERROR`가 1건이라도 나오면 지적된 파일·라인을 Astryx 컴포넌트/토큰으로 수정한 뒤 재검증한다 (최대 3회 반복).
   - 리팩토링 시 `LEGACY_CLASSNAME_USAGE`, `NON_ASTRYX_CSS_IMPORT`, `NESTED_CARD` 경고가 나오면 기존 스타일 잔재나 카드 남용이 없는지 점검하고 정리한다.
2. **타입 및 프로덕션 빌드 검증 (프로젝트 환경인 경우):**
   ```bash
   npx tsc --noEmit
   npm run build
   ```
3. **Astryx 공식 진단 (CLI 설치 시):**
   ```bash
   npx astryx doctor
   ```
4. **시각 품질 검수 (Visual QA — 실행 가능한 웹 앱인 경우 권장):**
   - 개발 서버(`npm run dev`)를 띄우고 브라우저(또는 브라우저 에이전트)로 Light/Dark 모드 실제 렌더링 화면을 확인한다.
   - `references/design-quality.md` 체크리스트(Surface 3단 위계, Primary 버튼 1개 원칙, Toolbar 1줄 압축, 여백 리듬, 잘림·겹침 여부) 기준으로 1회 이상 시각 보정을 수행한다.
5. 최종 응답 시 검증 통과 결과, (리팩토링인 경우) As-Is 대비 구조 변경 요약, 사용된 주요 Astryx 컴포넌트 목록, 남아 있는 `WARNING` 또는 `@astryx-allow` 예외 항목(있다면)을 간결하게 보고한다.
