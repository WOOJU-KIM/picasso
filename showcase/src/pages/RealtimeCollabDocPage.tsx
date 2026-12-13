import { useState, useMemo, useEffect, useRef } from 'react';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Avatar } from '@astryxdesign/core/Avatar';
import { AvatarGroup } from '@astryxdesign/core/AvatarGroup';
import {
  Table,
  pixel,
  proportional,
  type TableColumn,
} from '@astryxdesign/core/Table';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { useToast } from '@astryxdesign/core/Toast';
import { Users, Wifi, WifiOff, GitMerge, Radio } from 'lucide-react';

interface LwwField {
  value: string;
  lamport: number;
  actor: string;
}

interface CrdtDocState {
  title: LwwField;
  specRule: LwwField;
  actionMemo: LwwField;
}

interface CrdtOpRow extends Record<string, unknown> {
  id: string;
  clock: number;
  actor: string;
  field: string;
  valuePreview: string;
  resolution: string;
}

const INITIAL_CRDT_DOC: CrdtDocState = {
  title: {
    value: 'M16 EUV-07 Gate CD 공정 스펙 공동 검토서 (Rev.4)',
    lamport: 1,
    actor: '김우주 수석',
  },
  specRule: {
    value: 'LSL 13.2nm / Target 14.0nm / USL 14.8nm (APC Lambda 0.40)',
    lamport: 1,
    actor: '김우주 수석',
  },
  actionMemo: {
    value: '금일 11:20 챔버 PM 이후 초기 10매 시즈닝 구간에 한해 Dose Offset -0.32nm 보정을 적용한다.',
    lamport: 1,
    actor: '이서연 선임',
  },
};

function mergeLww(a: LwwField, b: LwwField): LwwField {
  if (b.lamport > a.lamport) return b;
  if (a.lamport > b.lamport) return a;
  // 동일 Lamport 클럭 동률 시 actor 사전순 결정론적 Tie-Breaker
  return b.actor.localeCompare(a.actor) >= 0 ? b : a;
}

function mergeDocs(a: CrdtDocState, b: CrdtDocState): CrdtDocState {
  return {
    title: mergeLww(a.title, b.title),
    specRule: mergeLww(a.specRule, b.specRule),
    actionMemo: mergeLww(a.actionMemo, b.actionMemo),
  };
}

const BOT_EDITS: Array<{ field: keyof CrdtDocState; value: string }> = [
  {
    field: 'specRule',
    value: 'LSL 13.3nm / Target 14.0nm / USL 14.7nm (APC Lambda 0.42 - 실시간 강화)',
  },
  {
    field: 'actionMemo',
    value: '금일 PM 이후 시즈닝 12매 구간 Dose Offset -0.30nm 적용 및 CD-SEM 전수 모니터링 병행.',
  },
  {
    field: 'specRule',
    value: 'LSL 13.2nm / Target 14.0nm / USL 14.8nm (Cpk 1.45 안정화 확인)',
  },
];

export function RealtimeCollabDocPage() {
  const toast = useToast();

  // 두 명의 실시간 동시 편집 클라이언트 상태 (Replica A, Replica B)
  const [replicaA, setReplicaA] = useState<CrdtDocState>(INITIAL_CRDT_DOC);
  const [replicaB, setReplicaB] = useState<CrdtDocState>(INITIAL_CRDT_DOC);
  const [isBOffline, setIsBOffline] = useState<boolean>(false);
  const [isBotActive, setIsBotActive] = useState<boolean>(true);
  const [botCursorField, setBotCursorField] = useState<keyof CrdtDocState>('specRule');
  const [opLogs, setOpLogs] = useState<CrdtOpRow[]>([
    {
      id: 'op-0',
      clock: 1,
      actor: 'System',
      field: 'init',
      valuePreview: 'CRDT LWW-Register 초기 상태 동기화 완료',
      resolution: 'CONVERGED',
    },
  ]);

  const clockRef = useRef<number>(2);
  const botStepRef = useRef<number>(0);

  const appendLog = (
    clock: number,
    actor: string,
    field: string,
    val: string,
    resolution: string
  ) => {
    setOpLogs((prev) => [
      {
        id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        clock,
        actor,
        field,
        valuePreview: val.slice(0, 46),
        resolution,
      },
      ...prev.slice(0, 29),
    ]);
  };

  // 원격 3번째 협업자(박지훈 책임) 실시간 백그라운드 편집 시뮬레이션
  useEffect(() => {
    if (!isBotActive) return;
    const id = window.setInterval(() => {
      const edit = BOT_EDITS[botStepRef.current % BOT_EDITS.length];
      botStepRef.current += 1;
      const nextClock = clockRef.current++;
      setBotCursorField(edit.field);

      const patch: LwwField = {
        value: edit.value,
        lamport: nextClock,
        actor: '박지훈 책임 (원격)',
      };

      setReplicaA((prev) => ({ ...prev, [edit.field]: mergeLww(prev[edit.field], patch) }));
      if (!isBOffline) {
        setReplicaB((prev) => ({ ...prev, [edit.field]: mergeLww(prev[edit.field], patch) }));
      }
      appendLog(
        nextClock,
        '박지훈 책임 (원격)',
        edit.field,
        edit.value,
        isBOffline ? 'SYNCED (A만 반영 / B 오프라인)' : 'SYNCED (A·B 동시 반영)'
      );
    }, 3600);
    return () => window.clearInterval(id);
  }, [isBotActive, isBOffline]);

  const handleEditReplicaA = (field: keyof CrdtDocState, nextValue: string) => {
    const nextClock = clockRef.current++;
    const nextField: LwwField = {
      value: nextValue,
      lamport: nextClock,
      actor: '김우주 수석 (A)',
    };
    setReplicaA((prev) => ({ ...prev, [field]: nextField }));
    if (!isBOffline) {
      setReplicaB((prev) => ({ ...prev, [field]: mergeLww(prev[field], nextField) }));
    }
    appendLog(
      nextClock,
      '김우주 수석 (A)',
      field,
      nextValue,
      isBOffline ? 'LOCAL ONLY (B 단절중)' : 'CONVERGED'
    );
  };

  const handleEditReplicaB = (field: keyof CrdtDocState, nextValue: string) => {
    const nextClock = clockRef.current++;
    const nextField: LwwField = {
      value: nextValue,
      lamport: nextClock,
      actor: '이서연 선임 (B)',
    };
    setReplicaB((prev) => ({ ...prev, [field]: nextField }));
    if (!isBOffline) {
      setReplicaA((prev) => ({ ...prev, [field]: mergeLww(prev[field], nextField) }));
    }
    appendLog(
      nextClock,
      '이서연 선임 (B)',
      field,
      nextValue,
      isBOffline ? 'BUFFERED OFFLINE (B)' : 'CONVERGED'
    );
  };

  const handleReconnectAndMerge = () => {
    const converged = mergeDocs(replicaA, replicaB);
    const maxClock = Math.max(
      converged.title.lamport,
      converged.specRule.lamport,
      converged.actionMemo.lamport
    );
    setReplicaA(converged);
    setReplicaB(converged);
    setIsBOffline(false);
    appendLog(
      maxClock,
      'CRDT Merger',
      'ALL_FIELDS',
      `Lamport LWW 결정론적 병합 완료 (Clock=${maxClock})`,
      'CONFLICT-FREE MERGED'
    );
    toast({
      body: `오프라인 Split-Brain 상태에서 CRDT 자동 병합이 완료되었습니다 (Lamport Clock ${maxClock}).`,
    });
  };

  const isDiverged =
    replicaA.title.value !== replicaB.title.value ||
    replicaA.specRule.value !== replicaB.specRule.value ||
    replicaA.actionMemo.value !== replicaB.actionMemo.value;

  const opColumns = useMemo<TableColumn<CrdtOpRow>[]>(
    () => [
      { key: 'clock', header: 'Lamport', width: pixel(80), align: 'end' },
      { key: 'actor', header: '편집자 (Actor)', width: pixel(150) },
      { key: 'field', header: '대상 필드', width: pixel(110) },
      { key: 'valuePreview', header: '변경 내용 미리보기', width: proportional(1.6) },
      { key: 'resolution', header: 'CRDT 수렴 상태', width: pixel(210) },
    ],
    []
  );

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent isScrollable={false} padding={4}>
          <ScrollableArea label="실시간 CRDT 동시 편집 스튜디오" height="100%">
            <VStack gap={3}>
              {/* 상단 협업 프레즌스 & 네트워크 단절 시뮬레이션 바 */}
              <Card padding={3}>
                <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                  <HStack gap={2} vAlign="center">
                    <Users size={18} />
                    <Heading level={3}>
                      실시간 멀티플레이어 CRDT 동시 편집기 (Lamport LWW-Register)
                    </Heading>
                    <AvatarGroup size="sm">
                      <Avatar name="김우주" />
                      <Avatar name="이서연" />
                      <Avatar name="박지훈" />
                    </AvatarGroup>
                    <Badge
                      variant={isDiverged ? 'orange' : 'green'}
                      label={isDiverged ? '분산 분기(Diverged)' : '완전 수렴(Converged)'}
                    />
                  </HStack>

                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Switch
                      label="원격 봇(박지훈) 실시간 편집"
                      value={isBotActive}
                      onChange={setIsBotActive}
                    />
                    <Switch
                      label="Replica B 오프라인 단절(Split-Brain)"
                      value={isBOffline}
                      onChange={(offline) => {
                        if (!offline) handleReconnectAndMerge();
                        else setIsBOffline(true);
                      }}
                    />
                    {isBOffline && (
                      <Button
                        size="sm"
                        variant="primary"
                        label="재연결 & CRDT 자동 병합"
                        icon={<GitMerge size={14} />}
                        onClick={handleReconnectAndMerge}
                      />
                    )}
                  </HStack>
                </HStack>
              </Card>

              {isBOffline && (
                <Banner
                  status="warning"
                  collapsible={false}
                  title="Replica B(이서연 선임)가 오프라인 상태입니다 — Split-Brain 충돌 테스트 가능"
                  description="지금 좌측(A)과 우측(B)의 입력창을 각각 다르게 수정한 뒤 [재연결 & CRDT 자동 병합]을 누르면 Lamport Clock 기반으로 무충돌 자동 수렴됩니다."
                />
              )}

              {/* 좌/우 동시 접속 클라이언트 분할 편집기 */}
              <Grid columns={{ minWidth: 380, max: 2, repeat: 'fit' }} gap={3}>
                {/* Replica A */}
                <Card padding={4}>
                  <VStack gap={3}>
                    <HStack hAlign="between" vAlign="center">
                      <HStack gap={2} vAlign="center">
                        <Avatar name="김우주" size="sm" />
                        <VStack gap={0.5}>
                          <Heading level={4}>클라이언트 A: 김우주 수석 (PE)</Heading>
                          <Text type="supporting" color="secondary">
                            WebSocket 연결됨 · 실시간 동기화
                          </Text>
                        </VStack>
                      </HStack>
                      <HStack gap={1.5} vAlign="center">
                        <Wifi size={14} />
                        <Badge variant="green" label="ONLINE" />
                      </HStack>
                    </HStack>

                    <Divider />

                    <TextInput
                      label={`문서 제목 (Clock #${replicaA.title.lamport} · ${replicaA.title.actor})`}
                      value={replicaA.title.value}
                      onChange={(v) => handleEditReplicaA('title', v)}
                      width="100%"
                    />
                    <TextInput
                      label={`공정 스펙 규칙 (Clock #${replicaA.specRule.lamport} · ${replicaA.specRule.actor})`}
                      value={replicaA.specRule.value}
                      onChange={(v) => handleEditReplicaA('specRule', v)}
                      width="100%"
                    />
                    <TextArea
                      label={`조치 합의 메모 (Clock #${replicaA.actionMemo.lamport} · ${replicaA.actionMemo.actor})`}
                      rows={3}
                      value={replicaA.actionMemo.value}
                      onChange={(v) => handleEditReplicaA('actionMemo', v)}
                      width="100%"
                    />

                    <HStack gap={1.5} vAlign="center">
                      <StatusDot variant="accent" label="원격 커서" isPulsing={isBotActive} />
                      <Text type="supporting" color="secondary">
                        원격 피어 [박지훈 책임] 현재 포커스: {botCursorField}
                      </Text>
                    </HStack>
                  </VStack>
                </Card>

                {/* Replica B */}
                <Card padding={4}>
                  <VStack gap={3}>
                    <HStack hAlign="between" vAlign="center">
                      <HStack gap={2} vAlign="center">
                        <Avatar name="이서연" size="sm" />
                        <VStack gap={0.5}>
                          <Heading level={4}>클라이언트 B: 이서연 선임 (YE)</Heading>
                          <Text type="supporting" color="secondary">
                            {isBOffline
                              ? '오프라인 로컬 버퍼링 모드 (재연결 대기)'
                              : 'WebSocket 연결됨 · 실시간 동기화'}
                          </Text>
                        </VStack>
                      </HStack>
                      <HStack gap={1.5} vAlign="center">
                        {isBOffline ? <WifiOff size={14} /> : <Wifi size={14} />}
                        <Badge
                          variant={isBOffline ? 'red' : 'green'}
                          label={isBOffline ? 'OFFLINE' : 'ONLINE'}
                        />
                      </HStack>
                    </HStack>

                    <Divider />

                    <TextInput
                      label={`문서 제목 (Clock #${replicaB.title.lamport} · ${replicaB.title.actor})`}
                      value={replicaB.title.value}
                      onChange={(v) => handleEditReplicaB('title', v)}
                      width="100%"
                    />
                    <TextInput
                      label={`공정 스펙 규칙 (Clock #${replicaB.specRule.lamport} · ${replicaB.specRule.actor})`}
                      value={replicaB.specRule.value}
                      onChange={(v) => handleEditReplicaB('specRule', v)}
                      width="100%"
                    />
                    <TextArea
                      label={`조치 합의 메모 (Clock #${replicaB.actionMemo.lamport} · ${replicaB.actionMemo.actor})`}
                      rows={3}
                      value={replicaB.actionMemo.value}
                      onChange={(v) => handleEditReplicaB('actionMemo', v)}
                      width="100%"
                    />

                    <HStack gap={1.5} vAlign="center">
                      <Radio size={13} />
                      <Text type="supporting" color="secondary">
                        {isBOffline
                          ? '로컬 변경사항이 CRDT Op 큐에 기록되는 중입니다.'
                          : '클라이언트 A와 Lamport Clock이 실시간 일치합니다.'}
                      </Text>
                    </HStack>
                  </VStack>
                </Card>
              </Grid>

              {/* 하단 CRDT 연산 로그 테이블 */}
              <Card padding={3}>
                <VStack gap={2}>
                  <HStack hAlign="between" vAlign="center">
                    <Heading level={4}>CRDT Lamport 연산 로그 (최근 30건)</Heading>
                    <Badge variant="purple" label={`총 ${opLogs.length} ops`} />
                  </HStack>
                  <StackItem size="static">
                    <Table
                      data={opLogs.slice(0, 8)}
                      columns={opColumns}
                      idKey="id"
                      density="compact"
                    />
                  </StackItem>
                </VStack>
              </Card>
            </VStack>
          </ScrollableArea>
        </LayoutContent>
      }
    />
  );
}
