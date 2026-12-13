/**
 * [패턴 5] Analytics Dashboard (Meta Astryx 공식 차트 표준: Recharts + Astryx 데이터 토큰)
 * - 모든 UI 프레임·KPI 카드·필터·툴팁·범례·하단 테이블은 100% Astryx 컴포넌트
 * - 차트 색상은 var(--color-data-categorical-*) 시맨틱 토큰으로 Light/Dark 자동 연동
 */
import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Grid } from '@astryxdesign/core/Grid';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Divider } from '@astryxdesign/core/Divider';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table';
import { Activity } from 'lucide-react';

const DATA_TOKENS = {
  primary: 'var(--color-data-categorical-blue)',
  secondary: 'var(--color-data-categorical-orange)',
  tertiary: 'var(--color-data-categorical-teal)',
  gridStroke: 'var(--color-border)',
  axisText: 'var(--color-text-secondary)',
} as const;

export interface TrendPoint {
  label: string;
  yieldRate: number;
  targetRate: number;
}

export interface CategoryStat {
  name: string;
  passCount: number;
  failCount: number;
}

export interface AlertRow extends Record<string, unknown> {
  id: string;
  line: string;
  metric: string;
  value: string;
  attainment: number;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number }>;
}

function AstryxChartTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <Card padding={3} elevation="med">
      <VStack gap={1}>
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        {payload.map((entry) => (
          <HStack key={entry.name} gap={2} vAlign="center" hAlign="between">
            <Text type="supporting">{entry.name}</Text>
            <Text type="supporting" weight="semibold">
              {entry.value}
            </Text>
          </HStack>
        ))}
      </VStack>
    </Card>
  );
}

export interface AnalyticsDashboardProps {
  title: string;
  trendData: TrendPoint[];
  categoryData: CategoryStat[];
  alertRows: AlertRow[];
}

export function AnalyticsDashboardPattern({
  title,
  trendData,
  categoryData,
  alertRows,
}: AnalyticsDashboardProps) {
  const [windowRange, setWindowRange] = useState<'24h' | '7d' | '30d'>('7d');

  const alertColumns: TableColumn<AlertRow>[] = [
    { key: 'line', header: '공정 라인', width: pixel(140) },
    { key: 'metric', header: '모니터링 지표', width: proportional(1.4) },
    { key: 'value', header: '현재 측정치', width: pixel(120), align: 'end' },
    {
      key: 'attainment',
      header: '목표 달성률',
      width: proportional(1),
      // 소량 요약 테이블(Top N)에서는 가상화를 쓰지 않으므로 renderCell에 ProgressBar 배치 가능
      renderCell: (row) => (
        <ProgressBar
          label={`${row.line} 달성률`}
          value={row.attainment}
          max={100}
          variant={row.attainment >= 95 ? 'success' : 'warning'}
          hasValueLabel
          isLabelHidden
        />
      ),
    },
  ];

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <Activity size={20} />
                <Heading level={1}>{title}</Heading>
              </HStack>
              <SegmentedControl
                label="조회 기간"
                size="sm"
                value={windowRange}
                onChange={(v) => setWindowRange(v as '24h' | '7d' | '30d')}
              >
                <SegmentedControlItem value="24h" label="24시간" />
                <SegmentedControlItem value="7d" label="7일" />
                <SegmentedControlItem value="30d" label="30일" />
              </SegmentedControl>
            </HStack>

            <Grid columns={{ minWidth: 220, max: 4, repeat: 'fit' }} gap={4}>
              <Card padding={4}>
                <VStack gap={1}>
                  <HStack hAlign="between" vAlign="center">
                    <Text type="supporting" color="secondary">
                      종합 수율
                    </Text>
                    <StatusDot variant="success" label="정상" />
                  </HStack>
                  <Heading level={2}>98.4%</Heading>
                  <Badge variant="green" label="+0.6% vs 목표" />
                </VStack>
              </Card>
              <Card padding={4}>
                <VStack gap={1}>
                  <HStack hAlign="between" vAlign="center">
                    <Text type="supporting" color="secondary">
                      규격 이탈 건수
                    </Text>
                    <StatusDot variant="warning" label="주의" />
                  </HStack>
                  <Heading level={2}>12건</Heading>
                  <Badge variant="orange" label="검토 필요" />
                </VStack>
              </Card>
              <Card padding={4}>
                <VStack gap={1}>
                  <Text type="supporting" color="secondary">
                    가동 설비율
                  </Text>
                  <Heading level={2}>94.2%</Heading>
                  <ProgressBar
                    label="가동 설비율"
                    value={94.2}
                    max={100}
                    variant="accent"
                    isLabelHidden
                  />
                </VStack>
              </Card>
              <Card padding={4}>
                <VStack gap={1}>
                  <Text type="supporting" color="secondary">
                    조회 구간
                  </Text>
                  <Heading level={2}>{windowRange.toUpperCase()}</Heading>
                  <Badge variant="blue" label="실시간 집계" />
                </VStack>
              </Card>
            </Grid>

            <Grid columns={{ minWidth: 360, max: 2, repeat: 'fit' }} gap={4}>
              <Card padding={4}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <Heading level={3}>수율 추이 (Trend)</Heading>
                    <HStack gap={2} vAlign="center">
                      <Badge variant="blue" label="실적" />
                      <Badge variant="orange" label="목표" />
                    </HStack>
                  </HStack>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={trendData}>
                      <CartesianGrid
                        horizontal
                        vertical={false}
                        stroke={DATA_TOKENS.gridStroke}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: DATA_TOKENS.axisText, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: DATA_TOKENS.axisText, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<AstryxChartTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="yieldRate"
                        name="실적(%)"
                        stroke={DATA_TOKENS.primary}
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="targetRate"
                        name="목표(%)"
                        stroke={DATA_TOKENS.secondary}
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </VStack>
              </Card>

              <Card padding={4}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <Heading level={3}>공정별 양품 · 불량 분포</Heading>
                    <HStack gap={2} vAlign="center">
                      <Badge variant="teal" label="양품" />
                      <Badge variant="orange" label="불량" />
                    </HStack>
                  </HStack>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={categoryData}>
                      <CartesianGrid
                        horizontal
                        vertical={false}
                        stroke={DATA_TOKENS.gridStroke}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: DATA_TOKENS.axisText, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: DATA_TOKENS.axisText, fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<AstryxChartTooltip />} />
                      <Bar
                        dataKey="passCount"
                        name="양품"
                        fill={DATA_TOKENS.tertiary}
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="failCount"
                        name="불량"
                        fill={DATA_TOKENS.secondary}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </VStack>
              </Card>
            </Grid>

            <Divider />

            <VStack gap={3}>
              <Heading level={3}>주요 라인별 지표 요약</Heading>
              <Card padding={0}>
                <Table
                  data={alertRows}
                  columns={alertColumns}
                  getRowKey={(row) => row.id}
                />
              </Card>
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
