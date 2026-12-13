import { Component, useState, useEffect, useMemo, type ReactNode } from 'react';
import { Theme, type ThemeMode } from '@astryxdesign/core/theme';
import { AppShell } from '@astryxdesign/core/AppShell';
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav';
import {
  SideNav,
  SideNavHeading,
  SideNavSection,
  SideNavItem,
} from '@astryxdesign/core/SideNav';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { CommandPalette } from '@astryxdesign/core/CommandPalette';
import { createStaticSource } from '@astryxdesign/core/Typeahead';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Kbd } from '@astryxdesign/core/Kbd';
import { HStack } from '@astryxdesign/core/HStack';
import {
  Layers,
  Activity,
  Bot,
  GitPullRequest,
  Radio,
  Workflow,
  Cpu,
  Network,
  Calculator,
  Users,
  CalendarClock,
  Sun,
  Moon,
  Search,
} from 'lucide-react';

import { themes, defaultThemeSlug } from '../astryx-themes';
import { FabSpcIncidentPage } from './pages/FabSpcIncidentPage';
import { AiAgentEvalStudioPage } from './pages/AiAgentEvalStudioPage';
import { EcoApprovalPortalPage } from './pages/EcoApprovalPortalPage';
import { YieldRcaWarRoomPage } from './pages/YieldRcaWarRoomPage';
import { PipelineDagIdePage } from './pages/PipelineDagIdePage';
import { SwarmMissionControlPage } from './pages/SwarmMissionControlPage';
import { NodeCanvasEditorPage } from './pages/NodeCanvasEditorPage';
import { FormulaSpreadsheetPage } from './pages/FormulaSpreadsheetPage';
import { RealtimeCollabDocPage } from './pages/RealtimeCollabDocPage';
import { ApsGanttSchedulerPage } from './pages/ApsGanttSchedulerPage';

type BenchmarkTabId =
  | 'spc-incident'
  | 'ai-eval-studio'
  | 'eco-approval'
  | 'yield-rca-warroom'
  | 'pipeline-dag-ide'
  | 'swarm-mission-control'
  | 'node-canvas-wafer'
  | 'formula-spreadsheet'
  | 'realtime-crdt-collab'
  | 'aps-gantt-scheduler';

interface BenchmarkTabMeta {
  id: BenchmarkTabId;
  group: 'core' | 'godmode' | 'top1';
  shortLabel: string;
  fullTitle: string;
  badge: string;
  icon: ReactNode;
}

const BENCHMARK_TABS: BenchmarkTabMeta[] = [
  {
    id: 'spc-incident',
    group: 'core',
    shortLabel: '1. Fab SPC 이상 관제',
    fullTitle: '01. Fab SPC/FDC 공정 이상 관제 & 조치 워크벤치',
    badge: '★★★★★',
    icon: <Activity size={16} />,
  },
  {
    id: 'ai-eval-studio',
    group: 'core',
    shortLabel: '2. AI 에이전트 Eval',
    fullTitle: '02. 사내 AI 에이전트 Ops & 평가(Eval) 스튜디오',
    badge: 'Chat+Chart',
    icon: <Bot size={16} />,
  },
  {
    id: 'eco-approval',
    group: 'core',
    shortLabel: '3. ECO 변경관리 포털',
    fullTitle: '03. 설계 변경관리(ECO) 승인 포털 & 영향도 매핑',
    badge: 'Stepper',
    icon: <GitPullRequest size={16} />,
  },
  {
    id: 'yield-rca-warroom',
    group: 'godmode',
    shortLabel: '4. RCA 타임머신 워룸',
    fullTitle: '04. [끝판왕] 실시간 수율 RCA 타임머신 & What-if 워룸',
    badge: '3-Pane',
    icon: <Radio size={16} />,
  },
  {
    id: 'pipeline-dag-ide',
    group: 'godmode',
    shortLabel: '5. 파이프라인 DAG IDE',
    fullTitle: '05. [끝판왕] 노코드 공정 파이프라인 DAG 빌더 & 라이브 디버거 IDE',
    badge: 'Undo/Debug',
    icon: <Workflow size={16} />,
  },
  {
    id: 'swarm-mission-control',
    group: 'godmode',
    shortLabel: '6. Swarm 에이전트 관제',
    fullTitle: '06. [끝판왕] 자율 멀티 에이전트 Swarm Mission Control',
    badge: 'Kanban+HITL',
    icon: <Cpu size={16} />,
  },
  {
    id: 'node-canvas-wafer',
    group: 'top1',
    shortLabel: '7. 무한 캔버스 & 웨이퍼',
    fullTitle: '07. [상위 1%] 2D 무한 노드·와이어 캔버스 & 300mm 웨이퍼 맵',
    badge: 'Canvas/SVG',
    icon: <Network size={16} />,
  },
  {
    id: 'formula-spreadsheet',
    group: 'top1',
    shortLabel: '8. 수식 엑셀 엔진',
    fullTitle: '08. [상위 1%] 수식 파서 엑셀 스프레드시트 (8,000셀 60fps)',
    badge: 'Formula',
    icon: <Calculator size={16} />,
  },
  {
    id: 'realtime-crdt-collab',
    group: 'top1',
    shortLabel: '9. 실시간 CRDT 협업',
    fullTitle: '09. [상위 1%] 멀티플레이어 CRDT 동시 편집 & Split-Brain 병합',
    badge: 'CRDT',
    icon: <Users size={16} />,
  },
  {
    id: 'aps-gantt-scheduler',
    group: 'top1',
    shortLabel: '10. APS 간트 스케줄러',
    fullTitle: '10. [상위 1%] APS 생산계획 드래그 간트 스케줄러 (Auto-Level)',
    badge: 'Drag+APS',
    icon: <CalendarClock size={16} />,
  },
];

class ShowcaseErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <Layout
          height="fill"
          content={
            <LayoutContent padding={6}>
              <Banner
                status="error"
                collapsible={false}
                title="화면 렌더링 오류가 발생했습니다"
                description={this.state.error.message}
                endContent={
                  <Button
                    size="sm"
                    variant="secondary"
                    label="화면 복구"
                    onClick={() => this.setState({ error: null })}
                  />
                }
              />
            </LayoutContent>
          }
        />
      );
    }
    return this.props.children;
  }
}

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [activeTab, setActiveTab] = useState<BenchmarkTabId>('aps-gantt-scheduler');
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  // Ctrl+K / Cmd+K 전역 명령 팔레트 & Alt+1~9,0 빠른 탭 전환
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const idx = e.key === '0' ? 9 : Number(e.key) - 1;
        if (idx >= 0 && idx < BENCHMARK_TABS.length) {
          e.preventDefault();
          setActiveTab(BENCHMARK_TABS[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commandSource = useMemo(
    () =>
      createStaticSource([
        ...BENCHMARK_TABS.map((t) => ({
          id: `tab:${t.id}`,
          label: t.fullTitle,
          auxiliaryData: {
            group:
              t.group === 'core'
                ? '엔터프라이즈 상급 (1~3)'
                : t.group === 'godmode'
                  ? '끝판왕 Tier-0 (4~6)'
                  : '상위 1% 전용 엔진 (7~10)',
          },
        })),
        {
          id: 'theme-light',
          label: '테마 전환: Light 모드 적용',
          auxiliaryData: { group: '테마 설정' },
        },
        {
          id: 'theme-dark',
          label: '테마 전환: Dark 모드 적용',
          auxiliaryData: { group: '테마 설정' },
        },
      ]),
    []
  );

  const handleCommandSelect = (cmdId: string) => {
    if (cmdId.startsWith('tab:')) {
      setActiveTab(cmdId.slice(4) as BenchmarkTabId);
    } else if (cmdId === 'theme-light') {
      setThemeMode('light');
    } else if (cmdId === 'theme-dark') {
      setThemeMode('dark');
    }
    setIsPaletteOpen(false);
  };

  const currentMeta =
    BENCHMARK_TABS.find((t) => t.id === activeTab) ?? BENCHMARK_TABS[0];

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={themeMode}>
      <AppShell
        height="fill"
        variant="section"
        contentPadding={0}
        topNav={
          <TopNav
            label="Picasso 10종 벤치마크 상단 내비게이션"
            heading={
              <TopNavHeading
                logo={<Layers size={18} />}
                superheading="Picasso Skill Benchmark · 100% Pure Meta Astryx (Alt+1~0)"
                heading={currentMeta.fullTitle}
              />
            }
            endContent={
              <HStack gap={2} vAlign="center">
                <Badge variant="green" label="100% Pure Astryx" />

                <Button
                  size="sm"
                  variant="secondary"
                  label="빠른 이동"
                  icon={<Search size={14} />}
                  endContent={<Kbd keys="Ctrl+K" />}
                  onClick={() => setIsPaletteOpen(true)}
                />

                <SegmentedControl
                  label="테마 모드"
                  size="sm"
                  value={themeMode}
                  onChange={(v) => setThemeMode(v as ThemeMode)}
                >
                  <SegmentedControlItem
                    value="light"
                    label="Light"
                    icon={<Sun size={13} />}
                  />
                  <SegmentedControlItem
                    value="dark"
                    label="Dark"
                    icon={<Moon size={13} />}
                  />
                </SegmentedControl>
              </HStack>
            }
          />
        }
        sideNav={
          <SideNav
            collapsible
            resizable
            header={
              <SideNavHeading
                icon={<Layers size={18} />}
                superheading="Meta Astryx"
                heading="Picasso 10-Tab Suite"
              />
            }
          >
            <SideNavSection title="엔터프라이즈 상급 (1~3)">
              {BENCHMARK_TABS.filter((t) => t.group === 'core').map((t) => (
                <SideNavItem
                  key={t.id}
                  label={t.shortLabel}
                  icon={t.icon}
                  isSelected={t.id === activeTab}
                  onClick={() => setActiveTab(t.id)}
                  endContent={<Badge variant="neutral" label={t.badge} />}
                />
              ))}
            </SideNavSection>

            <SideNavSection title="끝판왕 Tier-0 (4~6)">
              {BENCHMARK_TABS.filter((t) => t.group === 'godmode').map((t) => (
                <SideNavItem
                  key={t.id}
                  label={t.shortLabel}
                  icon={t.icon}
                  isSelected={t.id === activeTab}
                  onClick={() => setActiveTab(t.id)}
                  endContent={<Badge variant="purple" label={t.badge} />}
                />
              ))}
            </SideNavSection>

            <SideNavSection title="상위 1% 전용 엔진 (7~10)">
              {BENCHMARK_TABS.filter((t) => t.group === 'top1').map((t) => (
                <SideNavItem
                  key={t.id}
                  label={t.shortLabel}
                  icon={t.icon}
                  isSelected={t.id === activeTab}
                  onClick={() => setActiveTab(t.id)}
                  endContent={<Badge variant="teal" label={t.badge} />}
                />
              ))}
            </SideNavSection>
          </SideNav>
        }
      >
        <ShowcaseErrorBoundary key={activeTab}>
          {activeTab === 'spc-incident' && <FabSpcIncidentPage />}
          {activeTab === 'ai-eval-studio' && <AiAgentEvalStudioPage />}
          {activeTab === 'eco-approval' && <EcoApprovalPortalPage />}
          {activeTab === 'yield-rca-warroom' && <YieldRcaWarRoomPage />}
          {activeTab === 'pipeline-dag-ide' && <PipelineDagIdePage />}
          {activeTab === 'swarm-mission-control' && <SwarmMissionControlPage />}
          {activeTab === 'node-canvas-wafer' && <NodeCanvasEditorPage />}
          {activeTab === 'formula-spreadsheet' && <FormulaSpreadsheetPage />}
          {activeTab === 'realtime-crdt-collab' && <RealtimeCollabDocPage />}
          {activeTab === 'aps-gantt-scheduler' && <ApsGanttSchedulerPage />}
        </ShowcaseErrorBoundary>
      </AppShell>

      <CommandPalette
        isOpen={isPaletteOpen}
        onOpenChange={setIsPaletteOpen}
        searchSource={commandSource}
        onValueChange={handleCommandSelect}
      />
    </Theme>
  );
}

export default App;
