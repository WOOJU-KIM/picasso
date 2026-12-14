# Astryx 디자인 품질 & 정보 위계 가이드 (`design-quality`)

Astryx(`theme-neutral`)는 극도로 절제된 엔터프라이즈 디자인 시스템이다. **컴포넌트를 Astryx로 바꾸기만 해서는 예뻐지지 않으며**, Surface 계층·타이포 대비·밀도 리듬·시각적 앵커를 의도적으로 설계해야 완성도 높은 UI가 된다.

---

## 1. Surface 3단 위계 (박스 지옥 금지)

| 계층 | 역할 | 올바른 Astryx 구성 |
| :--- | :--- | :--- |
| **Layer 0 (Canvas/Body)** | 앱 외곽 배경, 저강조 영역 | `<AppShell>`, `--color-background-body` |
| **Layer 1 (Work Surface)** | 주 작업 영역(테이블, 트리, 폼, 에디터) | `<LayoutContent>`, `<LayoutPanel>`, `<Section>` |
| **Layer 2 (Elevated Widget)** | 독립된 KPI 요약, 선택형 카탈로그, 설정 그룹 | `<Card>`, `<ClickableCard>`, `<SelectableCard>` |

- **금지(Card Soup):** 페이지 전체 섹션이나 메인 `Table`을 불필요하게 `<Card>`로 감싸고 그 안에 또 `<Card>`를 중첩하지 않는다.
- **권장:** 메인 `Table`은 `LayoutContent padding={0}`에 엣지-투-엣지(Edge-to-Edge)로 배치하고, `Card`는 상단 KPI 요약 그리드(3~4개)나 우측 인스펙터 내 핵심 그룹에만 제한적으로 사용한다.

---

## 2. 타이포그래피 & 시각적 위계

1. **페이지 제목은 단 하나:** 페이지 최상단 `LayoutHeader`에 `<Heading level={1}>` 1개 + 보조 설명 `<Text color="secondary">` 1줄.
2. **섹션 제목:** 구역 구분에는 `<Heading level={3}>` 또는 `<Heading level={4}>` + `<Divider />` 활용.
3. **데이터 강조:** KPI 수치나 핵심 상태는 `Heading level={2}`(또는 `Text weight="bold"`) + 변화량 `<Badge>` / `<StatusDot>` 조합으로 한눈에 스캔되게 만든다.
4. **보조 메타정보:** 생성일, 작성자, ID, 단위 등은 반드시 `color="secondary"`로 톤을 낮춰 본문 데이터와 대비를 만든다.

---

## 3. 액션 & 시선 유도 (Primary Button 1개 원칙)

- **화면당 Primary 버튼은 최대 1개:** 가장 중요한 주 액션(예: `신규 등록`, `저장`, `배포 실행`)에만 `variant="primary"`를 부여한다.
- **보조 액션:** 필터, 내보내기, 새로고침 등은 `variant="secondary"` 또는 `variant="flat"` / `<IconButton>` / `<MoreMenu>`로 눌러준다.
- **Toolbar 1줄 압축:** 검색(`PowerSearch`/`TextInput`), 핵심 필터(`Selector`/`SegmentedControl`, 최대 2~3개), 액션 버튼을 `<Toolbar>` 한 줄에 정렬한다. 필터가 4개 이상이면 `Popover` 또는 좌측 `LayoutPanel`로 이동해 상단 면적을 낭비하지 않는다.

---

## 4. 여백 & 밀도 리듬 (Spacing Rhythm)

공식 `SpacingStep`(`0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10`)을 용도별로 일관되게 적용한다.

| 구간 | 권장 값 | 예시 |
| :--- | :--- | :--- |
| **페이지 주요 섹션 간격** | `gap={4}` ~ `gap={6}` | KPI 그리드 ↔ 메인 테이블/차트 |
| **카드 / 패널 내부 패딩** | `padding={4}` (고밀도 패널은 `3`) | `<Card padding={4}>`, `<LayoutPanel padding={3}>` |
| **카드 / 폼 내부 요소 간격** | `gap={3}` | 제목 ↔ 본문, 폼 필드 간격 |
| **인라인 컨트롤·배지 간격** | `gap={1.5}` ~ `gap={2}` | 버튼 그룹, 아이콘+텍스트, `StatusDot`+라벨 |

- **빈 공간 낭비 금지:** 한 줄에 들어갈 수 있는 메타정보나 KPI 3~4개를 세로로 길게 쌓지 말고 `<Grid columns={{ minWidth: 220, max: 4 }} gap={4}>` 또는 `<MetadataList>`로 정리한다.

---

## 5. 리팩토링 안티패턴 (Before vs After)

| ❌ 스킨 갈이 (금지) | ✅ Astryx 재설계 (권장) |
| :--- | :--- |
| 기존 `div`를 `VStack`/`HStack`으로 1:1 치환하고 색만 변경 | 기존 UI/CSS 폐기 → 로직·데이터만 추출해 `AppShell` + `Layout` 아키타입에 재조립 |
| 상단 30~40%를 차지하는 거대한 검색 폼 박스 유지 | `Toolbar` + `PowerSearch` + 핵심 `Selector` 1줄 압축 (상세 필터는 `Popover`/패널) |
| 테이블 각 행마다 [수정][삭제][상세] 버튼 3개씩 나열 | 행 클릭 → 우측 `Drawer` 상세/편집, 일괄 작업 → `TableSelectionToolbar` |
| 기존 `className="..."`·`App.css`·Tailwind 클래스를 그대로 둠 | 기존 스타일 완전 제거 후 Astryx 컴포넌트 props로만 레이아웃 제어 |
| 모든 구역을 `<Card>` 안에 `<Card>`로 중첩 | `LayoutPanel` + `Divider` + `LayoutContent` 엣지-투-엣지 배치, `Card`는 KPI/요약만 |
