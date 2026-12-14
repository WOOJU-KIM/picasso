# Astryx 100% Pure UI 강제 규칙 (`astryx-strict-rules`)

이 문서는 `picasso` 스킬이 생성·수정하는 모든 코드가 따라야 하는 **절대 규칙**을 정의한다. `scripts/validate_astryx.mjs`가 이 규칙을 기계적으로 검사한다.

---

## 1. Raw HTML → Astryx 1:1 대체 매핑표

아래 HTML 태그를 JSX에 직접 쓰는 것은 **금지(`ERROR`)**한다. 반드시 오른쪽의 Astryx 컴포넌트를 사용한다.

> **리팩토링 주의:** 이 표는 **컴포넌트 선택 참조표**이지, 기존 페이지의 JSX 트리를 그대로 두고 태그만 기계적으로 바꿔 끼우라는 뜻이 아니다. 기존 페이지 리팩토링 시에는 반드시 기존 레이아웃/CSS를 해체하고 `SKILL.md`의 리팩토링 프로토콜 및 `references/design-quality.md`에 따라 Astryx 아키타입으로 재설계한다.

| 금지 HTML 태그 | 대체 Astryx 컴포넌트 | Import 경로 |
| :--- | :--- | :--- |
| `<div>` (세로/가로 배치) | `<VStack gap={...}>`, `<HStack gap={...}>`, `<Stack>` | `@astryxdesign/core/VStack`, `HStack`, `Stack` |
| `<div>` (2D 그리드) | `<Grid columns={{minWidth, max}} gap={...}>`, `<GridSpan>` | `@astryxdesign/core/Grid` |
| `<div>` (중앙 정렬) | `<Center>` | `@astryxdesign/core/Center` |
| `<div>` (스크롤 컨테이너) | `<ScrollableArea label="..." axis="block">` | `@astryxdesign/core/ScrollableArea` |
| `<div>` (카드/박스/패널) | `<Card>`, `<ClickableCard>`, `<SelectableCard>`, `<Section>` | `@astryxdesign/core/Card`, `ClickableCard`, `SelectableCard`, `Section` |
| `<header>`, `<aside>`, `<main>`, `<footer>`, `<nav>` | `<AppShell>`, `<TopNav>`, `<SideNav>`, `<Layout>`, `<LayoutHeader>`, `<LayoutPanel>`, `<LayoutContent>`, `<LayoutFooter>` | `@astryxdesign/core/AppShell`, `TopNav`, `SideNav`, `Layout` |
| `<button>` | `<Button>`, `<IconButton>`, `<ToggleButton>`, `<ButtonGroup>` | `@astryxdesign/core/Button`, `IconButton`, `ToggleButton`, `ButtonGroup` |
| `<a href=...>` | `<Link>` (또는 `useLinkComponent()`) | `@astryxdesign/core/Link` |
| `<h1>` ~ `<h6>` | `<Heading level={1..6}>` | `@astryxdesign/core/Heading` |
| `<p>`, `<span>` (텍스트) | `<Text type="..." color="..." weight="...">` | `@astryxdesign/core/Text` |
| `<code>`, `<pre>` | `<Code>`, `<CodeBlock code={...} language="..." />` | `@astryxdesign/core/Code`, `CodeBlock` |
| `<hr>` | `<Divider>` | `@astryxdesign/core/Divider` |
| `<input type="text/search/password/email">` | `<TextInput>` (또는 `<PowerSearch>`, `<Typeahead>`) | `@astryxdesign/core/TextInput`, `PowerSearch`, `Typeahead` |
| `<input type="number">` | `<NumberInput>` | `@astryxdesign/core/NumberInput` |
| `<input type="checkbox">` | `<CheckboxInput>`, `<CheckboxList>`, `<Switch>` | `@astryxdesign/core/CheckboxInput`, `CheckboxList`, `Switch` |
| `<input type="radio">` | `<RadioList>` + `<RadioListItem>` | `@astryxdesign/core/RadioList` |
| `<input type="date/time">` | `<DateInput>`, `<DateRangeInput>`, `<DateTimeInput>`, `<TimeInput>` | `@astryxdesign/core/DateInput` 등 |
| `<input type="file">` | `<FileInput>` | `@astryxdesign/core/FileInput` |
| `<input type="range">` | `<Slider>` | `@astryxdesign/core/Slider` |
| `<select>`, `<option>` | `<Selector>`, `<MultiSelector>`, `<ComplexSelector>` | `@astryxdesign/core/Selector`, `MultiSelector`, `ComplexSelector` |
| `<textarea>` | `<TextArea>` | `@astryxdesign/core/TextArea` |
| `<label>`, `<form>` | `<FormLayout>`, `<Field>`, `<FieldLabel>`, `<FieldStatus>` | `@astryxdesign/core/FormLayout`, `Field`, `FieldStatus` |
| `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` | `<Table>` (`TableHeader`, `TableBody`, `TableRow`, `TableCell`, `TableFooter`) | `@astryxdesign/core/Table` |
| `<ul>`, `<ol>`, `<li>` | `<List>` + `<ListItem>`, `<MetadataList>` + `<MetadataListItem>` | `@astryxdesign/core/List`, `MetadataList` |
| `<blockquote>` | `<Blockquote>` | `@astryxdesign/core/Blockquote` |
| `<kbd>` | `<Kbd>` | `@astryxdesign/core/Kbd` |
| `<progress>` | `<ProgressBar>` | `@astryxdesign/core/ProgressBar` |
| `<dialog>` | `<Dialog>`, `<AlertDialog>`, `<Drawer>`, `<BottomSheet>` | `@astryxdesign/core/Dialog`, `AlertDialog`, `Drawer`, `BottomSheet` |

---

## 2. 스타일링 & 토큰 절대 규칙

1. **인라인 `style={{ ... }}` 및 레거시 `className` 금지:**
   - 레이아웃·여백·정렬은 Astryx 컴포넌트 props(`gap`, `padding`, `hAlign`, `vAlign`, `width`, `height`, `minHeight`, `columns`, `StackItem size="fill"`)로 제어한다.
   - 리팩토링 시 기존 페이지의 `className="..."`(Tailwind, 커스텀 CSS 클래스 등)이나 페이지 전용 `.css` 파일을 그대로 남겨두지 않는다(Astryx `reset.css`/`astryx.css`와 충돌해 레이아웃이 망가진다).
   - 일반 Vite(`@vitejs/plugin-react`) 환경에서는 `@stylexjs/unplugin`이 없으므로 `stylex.create(...)`를 호출하지 않는다(런타임 흰 화면 크래시). `stylex.create`는 `vite.config`에 StyleX 컴파일러 플러그인이 명시적으로 설정된 프로젝트에서만 사용한다.
2. **하드코딩 색상 금지 (`ERROR`):**
   - `#2563eb`, `#ffffff`, `rgb(...)`, `rgba(...)`, `hsl(...)`를 JSX나 CSS에 직접 적지 않는다.
   - 반드시 검증된 Astryx 공식 시맨틱 CSS 토큰(`var(--color-background-surface)`, `var(--color-background-body)`, `var(--color-background-card)`, `var(--color-text-primary)`, `var(--color-text-secondary)`, `var(--color-border)`, `var(--color-data-categorical-*)`)을 사용한다. (`--color-surface`, `--color-surface-elevated`, `--color-background-wash`는 미존재 토큰이므로 사용 금지)
3. **테마 무관 코드(Theme-Agnostic):**
   - Light/Dark 전환은 `<Theme theme={themes[defaultThemeSlug]} mode={themeMode}>`가 자동 처리한다. `[data-theme="dark"]` 분기 CSS를 수동으로 늘리지 않는다.
4. **불필요한 Card 남용 금지:**
   - Astryx 공식 원칙: 고밀도 데이터는 행(`Table`, `List`/`Item`)으로 표현하고, `Card`는 KPI 위젯·폼 그룹·설정 섹션·선택형 카탈로그에만 사용한다.
5. **시맨틱 상태 표현 구분:**
   - 수치 카운트/분류 태그 → `<Badge>`
   - 실시간 상태 점(정상/경고/장애) → `<StatusDot>`
   - 선택/제거 가능한 필터 칩 → `<Token>` / `<Tokenizer>`

---

## 3. Outside-In 페이지 조립 문법 (예시에 없는 모든 화면용)

예시에 없는 어떤 페이지를 설계하더라도 아래 5겹 계층으로 바깥에서 안쪽으로 조립한다.

```text
Layer 1: <Theme theme={themes[defaultThemeSlug]} mode={themeMode}>
Layer 2:   <AppShell height="fill" variant="section" topNav={<TopNav ... />} sideNav={<SideNav ... />}>
Layer 3:     <Layout header={<LayoutHeader ... />} panel={<LayoutPanel ... />} content={<LayoutContent ... />} footer={<LayoutFooter ... />} />
Layer 4:       <VStack gap={4}> / <HStack gap={3}> / <Grid columns={{minWidth: 260, max: 4}} gap={4}>
Layer 5:         <Toolbar /> · <Table /> · <TreeList /> · <Card /> · <FormLayout /> · <MetadataList /> · <Recharts Chart />
Overlay:     <Drawer /> · <Dialog /> · <AlertDialog /> · <Popover /> · <CommandPalette /> · useToast()
```

---

## 4. 아이콘 규칙 (정책 1-A)

- Astryx `<Icon />` 및 Astryx 컴포넌트 내장 아이콘 기능을 우선 사용한다.
- 업무 도메인 아이콘(공정, 설비, 테이블, 셔틀, 필터, 테마 등)이 필요할 때 **`lucide-react`** 아이콘을 Astryx 컴포넌트의 슬롯(`Button icon={<Plus size={15} />}`, `SideNavItem`, `TopNavHeading logo={...}`, `EmptyState`)으로 주입한다.
- 아이콘 단독 클릭 액션은 반드시 `<IconButton label="..." icon={...} />`으로 감싼다 (`<button>` 또는 클릭 가능한 `<svg>` 직접 배치 금지).

---

## 5. 차트·데이터 시각화 규칙 (Meta Astryx 공식 표준)

1. **표준 차트 라이브러리:** `recharts` (`ResponsiveContainer`, `LineChart`, `BarChart`, `AreaChart`, `ComposedChart`, `PieChart`, `ScatterChart`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`)
2. **색상 바인딩:**
   - 범주형 시리즈: `var(--color-data-categorical-blue)`, `orange`, `purple`, `green`, `teal`, `pink`, `cyan`, `red`, `brown`, `indigo`
   - 기준선/보조: `var(--color-data-neutral)`, `var(--color-border)`, `var(--color-text-secondary)`
   - 히트맵/순차 단계: `var(--color-data-blue-1)` ~ `var(--color-data-blue-5)` (shamrock, orange, pink, purple, red, teal, yellow 동일)
3. **툴팁 & 범례:** Recharts 기본 HTML 툴팁 대신 Astryx `<Card padding={3}>` + `<VStack>` + `<HStack>` + `<Text>` + `<StatusDot>`/`<Icon>`으로 커스텀 컴포넌트를 작성한다.
4. **Canvas / D3 등 비-CSS 렌더러:** `useTheme()`(`@astryxdesign/core/theme`) 훅으로 현재 테마의 해석된 토큰 값을 읽어 주입한다.

---

## 6. 명시적 예외 주석 (`@astryx-allow`)

브라우저 제약상 Astryx 컴포넌트가 존재하지 않는 극소수 요소(`<canvas>` 기반 Wafer Map, Recharts `style` prop 요구 등)에 한해서만 바로 윗줄에 사유를 명시해 검증기 예외를 허용한다.

```tsx
// @astryx-allow: recharts-tooltip-color
<StatusDot variant="accent" />
```

> 일반 레이아웃(`<div>`), 버튼(`<button>`), 입력창(`<input>`), 테이블(`<table>`)에는 절대 `@astryx-allow`를 남용하지 않는다.
