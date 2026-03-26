import React from 'react';
import { Avatar as AntAvatar, Card, Progress, Tag, Descriptions, Divider, Empty, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import type { AvatarProfile } from '../types/avatar';
import { getAvatarImageUrl } from '../api/avatar';

const { Text } = Typography;

interface AvatarProfileCardProps {
  avatar: AvatarProfile;
}

const BIG_FIVE_LABELS: Record<string, { label: string; color: string }> = {
  O: { label: '开放性', color: '#1677ff' },
  C: { label: '尽责性', color: '#52c41a' },
  E: { label: '外向性', color: '#fa8c16' },
  A: { label: '宜人性', color: '#eb2f96' },
  N: { label: '神经质', color: '#722ed1' },
};

const SCHWARTZ_LABELS: Record<string, string> = {
  self_direction: '自主',
  stimulation: '刺激',
  hedonism: '享乐',
  achievement: '成就',
  power: '权力',
  security: '安全',
  conformity: '遵从',
  tradition: '传统',
  benevolence: '仁慈',
  universalism: '普世',
};

const EMPTY = <Text type="secondary">-</Text>;

const AvatarProfileCard: React.FC<AvatarProfileCardProps> = ({ avatar }) => {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* 头像 */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <AntAvatar
          size={80}
          src={getAvatarImageUrl(avatar.avatar_url)}
          icon={<UserOutlined />}
        />
      </div>

      {/* 基础信息 */}
      <Card title="基础信息" size="small" style={{ marginBottom: 16 }}>
        <Descriptions column={2} size="small">
          <Descriptions.Item label="姓名">{avatar.name || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="性别">{avatar.gender || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="生日">{avatar.birthdate || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="国家">{avatar.country || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="地址">{avatar.address || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="语言">{avatar.language || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="教育">{avatar.education || EMPTY}</Descriptions.Item>
          <Descriptions.Item label="职业">{avatar.occupation || EMPTY}</Descriptions.Item>
        </Descriptions>
        <Divider style={{ margin: '8px 0' }} />
        <div><strong>核心价值观：</strong>{avatar.core_values || EMPTY}</div>
        <div style={{ marginTop: 4 }}>
          <strong>兴趣爱好：</strong>
          {avatar.interests
            ? avatar.interests.split(/[,，、]/).map((item, i) => (
                <Tag key={i} color="blue" style={{ marginTop: 4 }}>{item.trim()}</Tag>
              ))
            : EMPTY}
        </div>
        <Divider style={{ margin: '8px 0' }} />
        <div><strong>描述：</strong>{avatar.description || EMPTY}</div>
      </Card>

      {/* 语言风格 */}
      <Card title="语言风格" size="small" style={{ marginBottom: 16 }}>
        <div><strong>说话风格：</strong>{avatar.speaking_style || EMPTY}</div>
        <div style={{ marginTop: 8 }}>
          <strong>口头禅：</strong>
          {avatar.catchphrases
            ? avatar.catchphrases.split(/[,，、]/).map((item, i) => (
                <Tag key={i} color="orange" style={{ marginTop: 4 }}>{item.trim()}</Tag>
              ))
            : EMPTY}
        </div>
      </Card>

      {/* 对话示例 */}
      <Card title="对话示例" size="small" style={{ marginBottom: 16 }}>
        {avatar.example_dialogues && avatar.example_dialogues.length > 0 ? (
          avatar.example_dialogues.map((ex, i) => (
            <div key={i} style={{ marginBottom: i < avatar.example_dialogues!.length - 1 ? 12 : 0 }}>
              <div style={{ color: '#1677ff', marginBottom: 2 }}>
                <strong>用户：</strong>{ex.user}
              </div>
              <div style={{ color: '#52c41a' }}>
                <strong>分身：</strong>{ex.assistant}
              </div>
              {i < avatar.example_dialogues!.length - 1 && <Divider style={{ margin: '8px 0' }} />}
            </div>
          ))
        ) : (
          <Empty description="暂无对话示例" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Card>

      {/* 大五人格 */}
      <Card title="大五人格" size="small" style={{ marginBottom: 16 }}>
        {avatar.big_five ? (
          Object.entries(BIG_FIVE_LABELS).map(([key, { label, color }]) => {
            const dim = avatar.big_five?.[key as keyof typeof avatar.big_five];
            return (
              <div key={key} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>{label} ({key})</span>
                  <span style={{ color: '#999', fontSize: 12 }}>{dim?.desc || '-'}</span>
                </div>
                <Progress
                  percent={dim?.score ?? 0}
                  strokeColor={color}
                  size="small"
                  format={(p) => `${p}`}
                />
              </div>
            );
          })
        ) : (
          <Empty description="暂无数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Card>

      {/* Schwartz 价值观 */}
      <Card title="Schwartz 价值观" size="small" style={{ marginBottom: 16 }}>
        {avatar.schwartz_values ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {Object.entries(SCHWARTZ_LABELS).map(([key, label]) => {
              const dim = avatar.schwartz_values?.[key as keyof typeof avatar.schwartz_values];
              return (
                <Tag
                  key={key}
                  color={dim ? (dim.score >= 70 ? 'green' : dim.score >= 50 ? 'blue' : 'default') : 'default'}
                  style={{ padding: '4px 8px' }}
                >
                  {label}: {dim ? `${dim.score} - ${dim.desc}` : '-'}
                </Tag>
              );
            })}
          </div>
        ) : (
          <Empty description="暂无数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Card>
    </div>
  );
};

export default AvatarProfileCard;
