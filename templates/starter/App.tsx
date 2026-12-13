import { useState } from 'react';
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
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Layers, Sun, Moon, LayoutDashboard, Database } from 'lucide-react';

import { themes, defaultThemeSlug } from '../astryx-themes';

type PageId = 'overview' | 'master-data';

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [activePage, setActivePage] = useState<PageId>('master-data');

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={themeMode}>
      <AppShell
        height="fill"
        variant="section"
        contentPadding={0}
        topNav={
          <TopNav
            label="애플리케이션 상단 내비게이션"
            heading={
              <TopNavHeading
                logo={<Layers size={18} />}
                superheading="Enterprise Suite"
                heading={activePage === 'overview' ? '운영 개요' : '기준정보 관리'}
              />
            }
            endContent={
              <HStack gap={2} vAlign="center">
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
                superheading="Meta Astryx"
                heading="Workspace"
              />
            }
          >
            <SideNavSection title="메뉴">
              <SideNavItem
                label="운영 개요"
                icon={<LayoutDashboard size={16} />}
                isSelected={activePage === 'overview'}
                onClick={() => setActivePage('overview')}
              />
              <SideNavItem
                label="기준정보 관리"
                icon={<Database size={16} />}
                isSelected={activePage === 'master-data'}
                onClick={() => setActivePage('master-data')}
              />
            </SideNavSection>
          </SideNav>
        }
      >
        <Layout
          height="fill"
          content={
            <LayoutContent padding={6}>
              <VStack gap={3}>
                <Heading level={1}>
                  {activePage === 'overview' ? '운영 개요' : '기준정보 관리'}
                </Heading>
                <Text color="secondary">
                  이 영역에 picasso 패턴 컴포넌트를 배치합니다.
                </Text>
              </VStack>
            </LayoutContent>
          }
        />
      </AppShell>
    </Theme>
  );
}

export default App;
