import React, { useEffect, useState, useCallback } from 'react';
import { Card, Select, Typography, Spin, Empty, Avatar, Button, Divider } from 'antd';
import { AppstoreOutlined, BlockOutlined, PlayCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { getGameConfig } from '../api';
import SystemPromptSetting from './SystemPromptSetting';
import type { GameConfig, UserSelection } from '../types';
import './GameConfigPanel.css';

const { Text, Title } = Typography;

interface GameConfigPanelProps {
  selection: UserSelection;
  onSelectionChange: (selection: UserSelection) => void;
}

const GameConfigPanel: React.FC<GameConfigPanelProps> = ({
  selection,
  onSelectionChange
}) => {
  const [config, setConfig] = useState<GameConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // 加载配置
  const loadConfig = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await getGameConfig();
      setConfig(data);
    } catch (error) {
      const err = error as Error;
      setErrorMsg(err.message || '加载配置失败');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  // 根据分类筛选模版
  const filteredTemplates = config?.game_templates.filter(
    t => !selection.categorize || t.categorize_code === selection.categorize.categorize_code
  ) || [];

  // 处理分类变化
  const handleCategorizeChange = (code: string | undefined) => {
    const categorize = code
      ? config?.game_categorizes.find(c => c.categorize_code === code)
      : undefined;

    // 如果当前选中的模版不属于新分类，清除模版选择
    let template = selection.template;
    if (template && categorize && template.categorize_code !== categorize.categorize_code) {
      template = undefined;
    }

    onSelectionChange({
      ...selection,
      categorize,
      template
    });
  };

  // 处理模版变化
  const handleTemplateChange = (code: string | undefined) => {
    const template = code
      ? config?.game_templates.find(t => t.template_code === code)
      : undefined;

    onSelectionChange({
      ...selection,
      template
    });
  };

  // 处理广告游戏变化
  const handleAdGameChange = (code: string | undefined) => {
    const adGame = code
      ? config?.ad_games.find(g => g.game_code === code)
      : undefined;

    onSelectionChange({
      ...selection,
      adGame
    });
  };

  if (loading) {
    return (
      <div className="game-config-loading">
        <Spin />
      </div>
    );
  }

  if (!config) {
    return (
      <div className="game-config-empty">
        <Empty description={errorMsg || '加载配置失败'}>
          <Button icon={<ReloadOutlined />} onClick={loadConfig}>
            重新加载
          </Button>
        </Empty>
      </div>
    );
  }

  return (
    <div className="game-config-panel">
      {/* 系统提示词设置 */}
      <SystemPromptSetting />
      <Divider style={{ margin: '8px 0 16px' }} />

      <Title level={5} className="panel-title">游戏配置</Title>

      {/* 游戏分类 */}
      <Card size="small" className="config-card">
        <div className="config-item">
          <Text type="secondary">
            <AppstoreOutlined /> 游戏分类
          </Text>
          <Select
            placeholder="选择分类"
            allowClear
            value={selection.categorize?.categorize_code}
            onChange={handleCategorizeChange}
            style={{ width: '100%' }}
            options={config.game_categorizes.map(c => ({
              value: c.categorize_code,
              label: (
                <div className="select-option">
                  <Avatar size="small" src={c.categorize_icon_url || c.categorize_icon} />
                  <span>{c.categorize_name}</span>
                </div>
              )
            }))}
          />
        </div>
      </Card>

      {/* 游戏模版 */}
      <Card size="small" className="config-card">
        <div className="config-item">
          <Text type="secondary">
            <BlockOutlined /> 游戏模版
          </Text>
          <Select
            placeholder="选择模版"
            allowClear
            value={selection.template?.template_code}
            onChange={handleTemplateChange}
            style={{ width: '100%' }}
            options={filteredTemplates.map(t => ({
              value: t.template_code,
              label: (
                <div className="select-option">
                  <Avatar size="small" src={t.template_icon_url || t.template_icon} />
                  <span>{t.template_name}</span>
                </div>
              )
            }))}
          />
        </div>
      </Card>

      {/* 广告游戏 */}
      <Card size="small" className="config-card">
        <div className="config-item">
          <Text type="secondary">
            <PlayCircleOutlined /> 推广游戏
          </Text>
          <Select
            placeholder="选择广告游戏"
            allowClear
            value={selection.adGame?.game_code}
            onChange={handleAdGameChange}
            style={{ width: '100%' }}
            options={config.ad_games.map(g => ({
              value: g.game_code,
              label: (
                <div className="select-option">
                  <Avatar size="small" src={g.game_icon_url || g.game_icon} />
                  <span>{g.game_name}</span>
                </div>
              )
            }))}
          />
        </div>
      </Card>

      {/* 当前选择摘要 */}
      {(selection.categorize || selection.template || selection.adGame) && (
        <Card size="small" className="config-card summary-card">
          <Text type="secondary">当前选择：</Text>
          <div className="selection-summary">
            {selection.categorize && (
              <Text>分类: {selection.categorize.categorize_name}</Text>
            )}
            {selection.template && (
              <Text>模版: {selection.template.template_name}</Text>
            )}
            {selection.adGame && (
              <Text>推广: {selection.adGame.game_name}</Text>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default GameConfigPanel;