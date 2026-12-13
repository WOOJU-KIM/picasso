# Meta Astryx 컴포넌트 · 페이지 템플릿 · 토큰 전체 색인 (`astryx-catalog`)

`@astryxdesign/core` v0.7.16 기준으로 검증된 **174개 컴포넌트**, **58개 공식 페이지 템플릿**, **핵심 훅**, **56개 데이터 시각화 토큰**의 색인이다.
프로젝트에 `@astryxdesign/cli`가 설치되어 있으면 항상 `npx astryx component <Name> --dense`로 최신 props를 교차 검증한다.

---

## 1. 174개 Astryx 컴포넌트 용도별 Import 경로

### 1) 앱 셸 & 내비게이션
- **AppShell:** `import {AppShell} from '@astryxdesign/core/AppShell'`
- **TopNav:** `import {TopNav, TopNavHeading, TopNavItem, TopNavMenu, TopNavMegaMenu, TopNavMegaMenuItem, TopNavMegaMenuFeaturedCard} from '@astryxdesign/core/TopNav'`
- **SideNav:** `import {SideNav, SideNavHeading, SideNavSection, SideNavItem, SideNavCollapseButton} from '@astryxdesign/core/SideNav'`
- **MobileNav:** `import {MobileNav} from '@astryxdesign/core/MobileNav'`
- **Breadcrumbs:** `import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs'`
- **TabList:** `import {TabList, Tab, TabMenu} from '@astryxdesign/core/TabList'`
- **Stepper:** `import {Stepper, Step} from '@astryxdesign/core/Stepper'`
- **Outline / NavIcon:** `import {Outline} from '@astryxdesign/core/Outline'`, `import {NavIcon} from '@astryxdesign/core/NavIcon'`
- **CommandPalette:** `import {CommandPalette, CommandPaletteInput, CommandPaletteList, CommandPaletteGroup, CommandPaletteItem, CommandPaletteEmpty, CommandPaletteFooter} from '@astryxdesign/core/CommandPalette'`

### 2) 레이아웃 & 컨테이너
- **Layout:** `import {Layout, LayoutHeader, LayoutPanel, LayoutContent, LayoutFooter} from '@astryxdesign/core/Layout'`
- **Stack 계열:** `import {VStack} from '@astryxdesign/core/VStack'`, `import {HStack} from '@astryxdesign/core/HStack'`, `import {Stack, StackItem} from '@astryxdesign/core/Stack'`
- **Grid:** `import {Grid, GridSpan} from '@astryxdesign/core/Grid'`
- **Center / AspectRatio:** `import {Center} from '@astryxdesign/core/Center'`, `import {AspectRatio} from '@astryxdesign/core/AspectRatio'`
- **ScrollableArea / Section / Divider:** `import {ScrollableArea} from '@astryxdesign/core/ScrollableArea'`, `import {Section} from '@astryxdesign/core/Section'`, `import {Divider} from '@astryxdesign/core/Divider'`
- **Card 계열:** `import {Card} from '@astryxdesign/core/Card'`, `import {ClickableCard} from '@astryxdesign/core/ClickableCard'`, `import {SelectableCard} from '@astryxdesign/core/SelectableCard'`
- **Collapsible:** `import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible'`
- **Resizable (훅+핸들):** `import {useResizable, ResizeHandle} from '@astryxdesign/core/Resizable'`
- **Toolbar / OverflowList / Carousel:** `import {Toolbar} from '@astryxdesign/core/Toolbar'`, `import {OverflowList} from '@astryxdesign/core/OverflowList'`, `import {Carousel} from '@astryxdesign/core/Carousel'`

### 3) 데이터 테이블 · 트리 · 리스트 · 메타데이터
- **Table:** `import {Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell, TableFooter, TableSelectionToolbar, pixel, proportional, useTableRowsVirtualization, useTableSelection, useTableSortable, useTableRowExpansion} from '@astryxdesign/core/Table'`
- **TreeList:** `import {TreeList, type TreeListItemData} from '@astryxdesign/core/TreeList'`
- **List / Item:** `import {List, ListItem} from '@astryxdesign/core/List'`, `import {Item} from '@astryxdesign/core/Item'`
- **MetadataList:** `import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList'`
- **Pagination:** `import {Pagination} from '@astryxdesign/core/Pagination'`
- **PowerSearch:** `import {PowerSearch} from '@astryxdesign/core/PowerSearch'`
- **EmptyState / Skeleton:** `import {EmptyState} from '@astryxdesign/core/EmptyState'`, `import {Skeleton} from '@astryxdesign/core/Skeleton'`

### 4) 폼 & 입력 컨트롤 (모두 Controlled)
- **FormLayout / Field:** `import {FormLayout} from '@astryxdesign/core/FormLayout'`, `import {Field, FieldLabel} from '@astryxdesign/core/Field'`, `import {FieldStatus} from '@astryxdesign/core/FieldStatus'`
- **Text / Number / Area:** `import {TextInput} from '@astryxdesign/core/TextInput'`, `import {NumberInput} from '@astryxdesign/core/NumberInput'`, `import {TextArea} from '@astryxdesign/core/TextArea'`, `import {InputGroup, InputGroupText} from '@astryxdesign/core/InputGroup'`
- **Select / Typeahead / Token:** `import {Selector, SelectorOption} from '@astryxdesign/core/Selector'`, `import {MultiSelector} from '@astryxdesign/core/MultiSelector'`, `import {ComplexSelector} from '@astryxdesign/core/ComplexSelector'`, `import {Typeahead, TypeaheadItem, BaseTypeahead} from '@astryxdesign/core/Typeahead'`, `import {Tokenizer} from '@astryxdesign/core/Tokenizer'`
- **Choice / Toggle:** `import {Switch} from '@astryxdesign/core/Switch'`, `import {CheckboxInput} from '@astryxdesign/core/CheckboxInput'`, `import {CheckboxList, CheckboxListItem} from '@astryxdesign/core/CheckboxList'`, `import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList'`, `import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl'`, `import {Slider} from '@astryxdesign/core/Slider'`
- **Date / Time / File:** `import {Calendar} from '@astryxdesign/core/Calendar'`, `import {DateInput} from '@astryxdesign/core/DateInput'`, `import {DateRangeInput} from '@astryxdesign/core/DateRangeInput'`, `import {DateTimeInput} from '@astryxdesign/core/DateTimeInput'`, `import {TimeInput} from '@astryxdesign/core/TimeInput'`, `import {FileInput} from '@astryxdesign/core/FileInput'`

### 5) 버튼 · 메뉴 · 오버레이 · 피드백
- **Buttons:** `import {Button} from '@astryxdesign/core/Button'`, `import {IconButton} from '@astryxdesign/core/IconButton'`, `import {ButtonGroup} from '@astryxdesign/core/ButtonGroup'`, `import {ToggleButton, ToggleButtonGroup} from '@astryxdesign/core/ToggleButton'`
- **Menus:** `import {DropdownMenu, DropdownMenuItem, DropdownMenuGroup, DropdownMenuDivider, DropdownMenuCheckboxItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSubMenu} from '@astryxdesign/core/DropdownMenu'`, `import {MoreMenu} from '@astryxdesign/core/MoreMenu'`, `import {ContextMenu} from '@astryxdesign/core/ContextMenu'`
- **Dialogs & Sheets:** `import {Drawer, DrawerHeader} from '@astryxdesign/core/Drawer'`, `import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog'`, `import {AlertDialog} from '@astryxdesign/core/AlertDialog'`, `import {BottomSheet, BottomSheetSwitcher} from '@astryxdesign/core/BottomSheet'`
- **Floating & Info:** `import {Popover} from '@astryxdesign/core/Popover'`, `import {Tooltip} from '@astryxdesign/core/Tooltip'`, `import {HoverCard} from '@astryxdesign/core/HoverCard'`, `import {InfoTip} from '@astryxdesign/core/InfoTip'`, `import {Overlay} from '@astryxdesign/core/Overlay'`
- **Status & Feedback:** `import {Banner} from '@astryxdesign/core/Banner'`, `import {Badge} from '@astryxdesign/core/Badge'`, `import {StatusDot} from '@astryxdesign/core/StatusDot'`, `import {Token} from '@astryxdesign/core/Token'`, `import {ProgressBar} from '@astryxdesign/core/ProgressBar'`, `import {Spinner} from '@astryxdesign/core/Spinner'`, `import {Toast, useToast} from '@astryxdesign/core/Toast'`

### 6) 타이포그래피 · 미디어 · AI Chat · 유틸리티
- **Typography:** `import {Heading} from '@astryxdesign/core/Heading'`, `import {Text} from '@astryxdesign/core/Text'`, `import {Link, LinkProvider} from '@astryxdesign/core/Link'`, `import {Blockquote} from '@astryxdesign/core/Blockquote'`, `import {Code} from '@astryxdesign/core/Code'`, `import {CodeBlock} from '@astryxdesign/core/CodeBlock'`, `import {Markdown} from '@astryxdesign/core/Markdown'`, `import {Citation} from '@astryxdesign/core/Citation'`, `import {Kbd} from '@astryxdesign/core/Kbd'`
- **Media & Time:** `import {Icon} from '@astryxdesign/core/Icon'`, `import {Avatar, AvatarStatusDot} from '@astryxdesign/core/Avatar'`, `import {AvatarGroup, AvatarGroupOverflow} from '@astryxdesign/core/AvatarGroup'`, `import {Thumbnail} from '@astryxdesign/core/Thumbnail'`, `import {Lightbox} from '@astryxdesign/core/Lightbox'`, `import {Timestamp} from '@astryxdesign/core/Timestamp'`, `import {Timer} from '@astryxdesign/core/Timer'`
- **AI Chat (14종):** `import {ChatLayout, ChatLayoutScrollButton, ChatMessageList, ChatMessage, ChatMessageBubble, ChatMessageMetadata, ChatSystemMessage, ChatTokenizedText, ChatToolCalls, ChatComposer, ChatComposerInput, ChatComposerDrawer, ChatSendButton, ChatDictationButton} from '@astryxdesign/core/Chat'`
- **Theme / i18n / A11y:** `import {Theme, MediaTheme, useTheme, type ThemeMode} from '@astryxdesign/core/theme'`, `import {InternationalizationProvider} from '@astryxdesign/core/i18n'`, `import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden'`

---

## 2. 58개 공식 페이지 템플릿 (`npx astryx template <id> --skeleton`)

예시에 없는 페이지를 요청받으면 아래 중 가장 가까운 공식 템플릿 ID를 골라 `npx astryx build "<요청>"` 또는 `npx astryx template <id> --skeleton`으로 뼈대를 확인한다.

| 도메인 분류 | 공식 템플릿 ID |
| :--- | :--- |
| **대시보드 · 분석 (6)** | `dashboard`, `dashboard-alert-rail`, `dashboard-composition`, `dashboard-scorecard`, `dashboard-comparison`, `dashboard-cohort-funnel`, `dashboard-progress` |
| **테이블 · 목록 (7)** | `table-page`, `table`, `table-filter`, `table-tree`, `table-inbox`, `table-grouped`, `table-collapsible`, `table-comparison` |
| **폼 · 위자드 (7)** | `contact-form`, `form-two-column`, `form-wizard`, `form-wizard-dialog`, `form-wizard-inline`, `form-wizard-vertical`, `payment-form`, `checkout-wizard` |
| **워크스페이스 · 툴 (6)** | `kanban-board`, `incident-console`, `file-explorer`, `ide`, `editor`, `canvas-editor` |
| **상세 · 문서 (7)** | `detail-page`, `work-item-detail`, `product-detail`, `course-detail`, `documentation`, `documentation-design`, `documentation-technical` |
| **설정 (3)** | `settings`, `settings-sidebar`, `settings-dialog` |
| **AI 챗 · 메시징 (3)** | `ai-chat`, `ai-chat-landing`, `messaging-shell` |
| **갤러리 · 카탈로그 (6)** | `library`, `classic-gallery`, `mixed-gallery`, `product-gallery`, `side-gallery`, `centered-hero`, `gallery-hero` |
| **인증 · 셸 (9)** | `login`, `login-card`, `login-split`, `login-sso`, `shell-nav`, `shell-side-nav`, `shell-top-nav`, `theme-showcase`, `blank` |

---

## 3. 데이터 시각화 시맨틱 토큰 (차트·그래프 전용)

`@astryxdesign/core/astryx.css`에 이미 포함되어 있어 CSS 변수로 바로 사용한다.

- **범주형(Categorical 10종 + Neutral):**
  - `--color-data-categorical-blue`, `--color-data-categorical-orange`, `--color-data-categorical-purple`, `--color-data-categorical-green`, `--color-data-categorical-teal`, `--color-data-categorical-pink`, `--color-data-categorical-cyan`, `--color-data-categorical-red`, `--color-data-categorical-brown`, `--color-data-categorical-indigo`, `--color-data-neutral`
- **순차 램프(Sequential 1=가장 밝음 ~ 5=가장 어두움):**
  - `--color-data-{blue|shamrock|orange|pink|purple|red|teal|yellow}-{1|2|3|4|5}`
- **축/그리드/텍스트 보조 토큰:**
  - `--color-border`, `--color-border-subtle`, `--color-text-primary`, `--color-text-secondary`, `--font-size-sm`
