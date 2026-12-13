/**
 * [패턴 0] 100% Pure Astryx App Shell 프레임
 * - 최상위 Theme + AppShell + TopNav + SideNav (collapsible + resizable)
 * - ErrorBoundary (Astryx Banner + LayoutContent)
 * - Light/Dark 테마 전환 + CodeBlock 기반 가이드 Dialog
 */
import { Component, useState, type ReactNode } from 'react';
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
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Layers, Sun, Moon, BookOpen } from 'lucide-react';

export interface ShellNavItem {
  id: string;
  section: string;
  label: string;
  icon: ReactNode;
  badge?: string;
  render: () => ReactNode;
}

export interface AstryxAppShellFrameProps {
  appName: string;
  suiteLabel: string;
  theme: Parameters<typeof Theme>[0]['theme'];
  navItems: ShellNavItem[];
  initialPageId?: string;
}

class AstryxErrorBoundary extends Component<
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
                title="화면 렌더링 중 오류가 발생했습니다"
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

export function AstryxAppShellFrame({
  appName,
  suiteLabel,
  theme,
  navItems,
  initialPageId,
}: AstryxAppShellFrameProps) {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [activeId, setActiveId] = useState<string>(
    initialPageId ?? navItems[0]?.id ?? ''
  );
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const activeItem = navItems.find((i) => i.id === activeId) ?? navItems[0];
  const sections = Array.from(new Set(navItems.map((i) => i.section)));

  return (
    <Theme theme={theme} mode={themeMode}>
      <AppShell
        height="fill"
        variant="section"
        contentPadding={0}
        topNav={
          <TopNav
            label={`${appName} 상단 내비게이션`}
            heading={
              <TopNavHeading
                logo={<Layers size={18} />}
                superheading={activeItem?.section ?? suiteLabel}
                heading={activeItem?.label ?? appName}
              />
            }
            endContent={
              <HStack gap={2} vAlign="center">
                <Button
                  label="가이드"
                  size="sm"
                  variant="secondary"
                  icon={<BookOpen size={14} />}
                  onClick={() => setIsHelpOpen(true)}
                />
                <SegmentedControl
                  label="테마 모드 전환"
                  size="sm"
                  value={themeMode}
                  onChange={(val) => setThemeMode(val as ThemeMode)}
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
                superheading={suiteLabel}
                heading={appName}
              />
            }
          >
            {sections.map((sectionTitle) => (
              <SideNavSection key={sectionTitle} title={sectionTitle}>
                {navItems
                  .filter((item) => item.section === sectionTitle)
                  .map((item) => (
                    <SideNavItem
                      key={item.id}
                      label={item.label}
                      icon={item.icon}
                      isSelected={item.id === activeItem?.id}
                      onClick={() => setActiveId(item.id)}
                      endContent={
                        item.badge ? (
                          <Badge variant="neutral" label={item.badge} />
                        ) : undefined
                      }
                    />
                  ))}
              </SideNavSection>
            ))}
          </SideNav>
        }
      >
        <AstryxErrorBoundary key={activeItem?.id}>
          {activeItem?.render()}
        </AstryxErrorBoundary>
      </AppShell>

      <Dialog
        isOpen={isHelpOpen}
        onOpenChange={setIsHelpOpen}
        width={680}
        purpose="info"
      >
        <Layout
          defaultHasDividers
          header={
            <DialogHeader
              title={`${appName} 사용 가이드`}
              subtitle="Meta Astryx 기반 100% 디자인 시스템 표준 화면"
              onOpenChange={setIsHelpOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <VStack gap={3}>
                <CodeBlock
                  title="AppShell 적용 예시"
                  language="tsx"
                  code={`<AstryxAppShellFrame
  appName="기준정보 통합 포털"
  suiteLabel="Meta Astryx"
  theme={themes[defaultThemeSlug]}
  navItems={myNavItems}
/>`}
                />
              </VStack>
            </LayoutContent>
          }
        />
      </Dialog>
    </Theme>
  );
}
