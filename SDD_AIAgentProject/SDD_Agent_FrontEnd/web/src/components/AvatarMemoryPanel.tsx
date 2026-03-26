import React, { useMemo } from 'react';
import { Typography, Spin, Empty, Divider, Button, Tooltip } from 'antd';
import { ThunderboltOutlined } from '@ant-design/icons';
import type { AvatarMemories, MemoryItem } from '../types/avatar';

const { Text } = Typography;

interface AvatarMemoryPanelProps {
  avatarName: string;
  memories: AvatarMemories | null;
  loading: boolean;
  reflecting?: boolean;
  onReflect?: () => void;
}

interface MemoryGroup {
  label: string;
  emoji: string;
  color: string;
  items: MemoryItem[];
}

/**
 * Classify memories into three importance groups:
 * - core (>=7): red
 * - important (>=4): orange
 * - normal (<4): grey
 *
 * Within each group, sort by repeat_count descending.
 * Empty groups are excluded.
 */
const groupMemories = (items: MemoryItem[]): MemoryGroup[] => {
  const core: MemoryItem[] = [];
  const important: MemoryItem[] = [];
  const normal: MemoryItem[] = [];

  for (const item of items) {
    if (item.importance >= 7) {
      core.push(item);
    } else if (item.importance >= 4) {
      important.push(item);
    } else {
      normal.push(item);
    }
  }

  const sortByRepeat = (a: MemoryItem, b: MemoryItem) => b.repeat_count - a.repeat_count;
  core.sort(sortByRepeat);
  important.sort(sortByRepeat);
  normal.sort(sortByRepeat);

  const groups: MemoryGroup[] = [];
  if (core.length > 0) {
    groups.push({ label: '核心记忆', emoji: '\uD83D\uDD34', color: '#ff4d4f', items: core });
  }
  if (important.length > 0) {
    groups.push({ label: '重要记忆', emoji: '\uD83D\uDFE0', color: '#fa8c16', items: important });
  }
  if (normal.length > 0) {
    groups.push({ label: '一般记忆', emoji: '\u26AA', color: '#8c8c8c', items: normal });
  }

  return groups;
};

/**
 * Format a date string to MM-DD.
 */
const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${month}-${day}`;
};

/**
 * Render a single memory item.
 * - Left: memory text in the group's color
 * - Right: importance badge, repeat count, date
 */
const MemoryItemRow: React.FC<{ item: MemoryItem; color: string; emoji: string; dateField: 'updated_at' | 'created_at' }> = ({
  item,
  color,
  emoji,
  dateField,
}) => {
  const dateStr = dateField === 'updated_at' ? item.updated_at : item.created_at;

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '4px 0' }}>
      <div style={{ flex: 1, minWidth: 0, color, lineHeight: 1.6, wordBreak: 'break-word' }}>
        {item.memory}
      </div>
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#999', whiteSpace: 'nowrap', paddingTop: 2 }}>
        <span>{emoji}{item.importance}</span>
        <span>{'\uD83D\uDD01'}{item.repeat_count}</span>
        {dateStr && <span>{formatDate(dateStr)}</span>}
      </div>
    </div>
  );
};

/**
 * Render a memory section (long-term or historical).
 */
const MemorySection: React.FC<{
  title: string;
  groups: MemoryGroup[];
  dateField: 'updated_at' | 'created_at';
}> = ({ title, groups, dateField }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Text strong style={{ fontSize: 14, marginBottom: 8, flexShrink: 0 }}>{title}</Text>
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {groups.length === 0 ? (
          <Empty description="暂无记忆" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <Divider plain style={{ margin: '8px 0', fontSize: 12 }}>
                {group.emoji} {group.label}
              </Divider>
              {group.items.map((item) => (
                <MemoryItemRow
                  key={item.id}
                  item={item}
                  color={group.color}
                  emoji={group.emoji}
                  dateField={dateField}
                />
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const AvatarMemoryPanel: React.FC<AvatarMemoryPanelProps> = ({ avatarName, memories, loading, reflecting, onReflect }) => {
  const longTermGroups = useMemo(
    () => groupMemories(memories?.long_term ?? []),
    [memories?.long_term],
  );

  const historicalGroups = useMemo(
    () => groupMemories(memories?.historical ?? []),
    [memories?.historical],
  );

  return (
    <div className="avatar-memory-panel">
      <Text strong style={{ fontSize: 16, marginBottom: 12, display: 'block', textAlign: 'center' }}>
        {'\uD83E\uDDE0'} {avatarName} 对你的记忆
      </Text>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <Spin />
        </div>
      ) : !memories ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <Empty description="暂无记忆" />
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 0, flex: 1, minHeight: 0 }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff', borderRadius: 6, border: '1px solid #f0f0f0', padding: 10 }}>
            <MemorySection
              title="未反思记忆"
              groups={historicalGroups}
              dateField="created_at"
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 6px', flexShrink: 0 }}>
            <Tooltip title="将未反思记忆反思生成长期记忆">
              <div
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: 'pointer' }}
                onClick={onReflect}
              >
                <Button
                  type="text"
                  icon={<ThunderboltOutlined />}
                  loading={reflecting}
                  size="small"
                  style={{ color: '#fa8c16' }}
                >
                  反思
                </Button>
                <span style={{ color: '#fa8c16', fontSize: 16 }}>{'\u{27A1}'}</span>
              </div>
            </Tooltip>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff', borderRadius: 6, border: '1px solid #f0f0f0', padding: 10 }}>
            <MemorySection
              title="长期记忆"
              groups={longTermGroups}
              dateField="updated_at"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default AvatarMemoryPanel;
