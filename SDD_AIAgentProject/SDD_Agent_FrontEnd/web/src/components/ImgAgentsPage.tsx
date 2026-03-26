import React, { useState, useEffect, useCallback } from 'react';
import { Button, Input, Modal, Spin, ConfigProvider, theme, App } from 'antd';
import {
  FolderOutlined,
  FolderOpenOutlined,
  FileTextOutlined,
  FileImageOutlined,
  FolderAddOutlined,
  FileAddOutlined,
  DeleteOutlined,
  EditOutlined,
  PlayCircleOutlined,
  SaveOutlined,
  CloudUploadOutlined,
  ClockCircleOutlined,
  PictureOutlined,
} from '@ant-design/icons';
import * as fileApi from '../api/file';
import './ImgAgentsPage.css';

const { TextArea } = Input;

interface FileNode {
  name: string;
  type: 'folder' | 'text' | 'image';
  path: string;
  children?: FileNode[];
  has_image?: boolean;
  is_generating?: boolean;
}

// 内部组件，使用 App.useApp() 获取 message 和 modal
const ImgAgentsPageInner: React.FC = () => {
  const { message, modal } = App.useApp();
  const [treeData, setTreeData] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [generatingFiles, setGeneratingFiles] = useState<Set<string>>(new Set());
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  // 创建模态框状态
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [createType, setCreateType] = useState<'file' | 'folder'>('file');
  const [createParentPath, setCreateParentPath] = useState('');
  const [createName, setCreateName] = useState('');

  // 重命名模态框状态
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renamePath, setRenamePath] = useState('');
  const [renameNewName, setRenameNewName] = useState('');

  // Git 提交状态
  const [committing, setCommitting] = useState(false);
  const [lastCommitTime, setLastCommitTime] = useState<string | null>(null);

  // 拖拽状态
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [dragOverItem, setDragOverItem] = useState<string | null>(null);

  // 加载文件树
  const loadTree = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fileApi.getFileTree();
      setTreeData(data.tree);
    } catch (error) {
      message.error('加载文件树失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  // 切换文件夹展开状态
  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  // 选择文件
  const handleSelectFile = async (node: FileNode) => {
    if (node.type === 'folder') {
      toggleFolder(node.path);
      return;
    }

    setSelectedFile(node.path);

    if (node.type === 'image') {
      setIsEditing(false);
      setPreviewImage(fileApi.getImageUrl(node.path));
      setFileContent('');
    } else if (node.type === 'text') {
      setPreviewImage(null);
      try {
        const data = await fileApi.getFileContent(node.path);
        setFileContent(data.content);
        setOriginalContent(data.content);
        setIsEditing(true);
      } catch (error) {
        message.error('加载文件内容失败');
      }
    }
  };

  // 保存文件
  const handleSave = async () => {
    if (!selectedFile || !isEditing) return;

    setSaving(true);
    try {
      await fileApi.saveFile(selectedFile, fileContent);
      setOriginalContent(fileContent);
      message.success('保存成功');
    } catch (error) {
      message.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 生成图片
  const handleGenerate = async (e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    setGeneratingFiles(prev => new Set(prev).add(path));

    try {
      const result = await fileApi.generateImage(path);
      if (result.task_id) {
        message.info('图片生成中...');
        pollGenerateStatus(result.task_id, path);
      }
    } catch (error) {
      message.error('启动生成失败');
      setGeneratingFiles(prev => {
        const next = new Set(prev);
        next.delete(path);
        return next;
      });
    }
  };

  // 轮询生成状态
  const pollGenerateStatus = (taskId: string, path: string) => {
    const interval = setInterval(async () => {
      try {
        const status = await fileApi.getGenerateStatus(taskId);
        if (status.status === 'completed') {
          clearInterval(interval);
          message.success('图片生成成功');
          setGeneratingFiles(prev => {
            const next = new Set(prev);
            next.delete(path);
            return next;
          });
          loadTree();
        } else if (status.status === 'failed') {
          clearInterval(interval);
          message.error(status.message || '图片生成失败');
          setGeneratingFiles(prev => {
            const next = new Set(prev);
            next.delete(path);
            return next;
          });
        }
      } catch (error) {
        clearInterval(interval);
        setGeneratingFiles(prev => {
          const next = new Set(prev);
          next.delete(path);
          return next;
        });
      }
    }, 3000);
  };

  // 创建文件/文件夹
  const handleCreate = async () => {
    if (!createName.trim()) {
      message.error('请输入名称');
      return;
    }

    try {
      await fileApi.createFile(createParentPath, createName, createType);
      message.success('创建成功');
      setCreateModalVisible(false);
      setCreateName('');
      loadTree();
    } catch (error) {
      message.error('创建失败');
    }
  };

  // 删除文件/文件夹
  const handleDelete = async (e: React.MouseEvent, path: string, type: 'file' | 'folder') => {
    e.stopPropagation();
    modal.confirm({
      title: '确认删除',
      content: type === 'folder' ? '删除文件夹会删除其下所有内容，确定要删除吗？' : '确定要删除这个文件吗？',
      okText: '删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await fileApi.deleteFile(path, type);
          message.success('删除成功');
          if (selectedFile === path) {
            setSelectedFile(null);
            setFileContent('');
            setPreviewImage(null);
          }
          loadTree();
        } catch (error) {
          message.error('删除失败');
        }
      },
    });
  };

  // 打开重命名弹窗
  const openRenameModal = (e: React.MouseEvent, path: string, name: string) => {
    e.stopPropagation();
    setRenamePath(path);
    const baseName = name.includes('.') ? name.substring(0, name.lastIndexOf('.')) : name;
    setRenameNewName(baseName);
    setRenameModalVisible(true);
  };

  // 在文件夹内创建文件
  const openCreateFileModal = (e: React.MouseEvent, folderPath: string) => {
    e.stopPropagation();
    setCreateType('file');
    setCreateParentPath(folderPath);
    setCreateModalVisible(true);
  };

  // 在文件夹内创建子文件夹
  const openCreateFolderModal = (e: React.MouseEvent, folderPath: string) => {
    e.stopPropagation();
    setCreateType('folder');
    setCreateParentPath(folderPath);
    setCreateModalVisible(true);
  };

  // 重命名
  const handleRename = async () => {
    if (!renameNewName.trim()) {
      message.error('请输入新名称');
      return;
    }

    try {
      await fileApi.renameFile(renamePath, renameNewName);
      message.success('重命名成功');
      setRenameModalVisible(false);
      setRenameNewName('');
      loadTree();
    } catch (error) {
      message.error('重命名失败');
    }
  };

  // Git 提交
  const handleCommit = async () => {
    setCommitting(true);
    try {
      const result = await fileApi.gitCommit();
      if (result.has_changes) {
        message.success(result.message);
        const now = new Date().toLocaleString('zh-CN');
        setLastCommitTime(now);
      } else {
        message.info(result.message);
      }
    } catch (error: any) {
      message.error(error.message || 'Git 提交失败');
    } finally {
      setCommitting(false);
    }
  };

  // 拖拽开始
  const handleDragStart = (e: React.DragEvent, path: string) => {
    setDraggedItem(path);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', path);
  };

  // 拖拽结束
  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverItem(null);
  };

  // 拖拽经过
  const handleDragOver = (e: React.DragEvent, path: string, isFolder: boolean) => {
    e.preventDefault();
    if (!isFolder) return;
    if (draggedItem === path) return;
    // 不能拖到自己的子目录
    if (draggedItem && path.startsWith(draggedItem + '/')) return;
    setDragOverItem(path);
    e.dataTransfer.dropEffect = 'move';
  };

  // 拖拽离开
  const handleDragLeave = () => {
    setDragOverItem(null);
  };

  // 放置
  const handleDrop = async (e: React.DragEvent, targetFolder: string) => {
    e.preventDefault();
    const sourcePath = e.dataTransfer.getData('text/plain');

    if (!sourcePath || sourcePath === targetFolder) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }

    // 不能移动到自己的子目录
    if (targetFolder.startsWith(sourcePath + '/')) {
      message.error('不能移动到自身的子目录');
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }

    try {
      await fileApi.moveFile(sourcePath, targetFolder);
      message.success('移动成功');
      loadTree();
    } catch (error: any) {
      message.error(error.message || '移动失败');
    } finally {
      setDraggedItem(null);
      setDragOverItem(null);
    }
  };

  // 拖拽到根目录
  const handleDropToRoot = async (e: React.DragEvent) => {
    e.preventDefault();
    const sourcePath = e.dataTransfer.getData('text/plain');

    if (!sourcePath) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }

    // 如果已经在根目录，不需要移动
    if (!sourcePath.includes('/')) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }

    try {
      await fileApi.moveFile(sourcePath, '');
      message.success('移动成功');
      loadTree();
    } catch (error: any) {
      message.error(error.message || '移动失败');
    } finally {
      setDraggedItem(null);
      setDragOverItem(null);
    }
  };

  // 快捷键保存
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (isEditing && fileContent !== originalContent) {
          handleSave();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing, fileContent, originalContent]);

  const hasChanges = fileContent !== originalContent;

  // 渲染文件树节点
  const renderTreeNode = (node: FileNode, level: number = 0) => {
    const isFolder = node.type === 'folder';
    const isExpanded = expandedFolders.has(node.path);
    const isImage = node.type === 'image';
    const isText = node.type === 'text';
    const isSelected = selectedFile === node.path;
    const isHovered = hoveredItem === node.path;
    // 合并服务端状态和本地状态
    const isGenerating = node.is_generating || generatingFiles.has(node.path);
    const hasImage = node.has_image;

    const isDragging = draggedItem === node.path;
    const isDragOver = dragOverItem === node.path;

    return (
      <div key={node.path}>
        <div
          className={`tree-item ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''} ${isDragOver ? 'drag-over' : ''}`}
          style={{ paddingLeft: `${12 + level * 16}px` }}
          onClick={() => handleSelectFile(node)}
          onMouseEnter={() => setHoveredItem(node.path)}
          onMouseLeave={() => setHoveredItem(null)}
          draggable
          onDragStart={(e) => handleDragStart(e, node.path)}
          onDragEnd={handleDragEnd}
          onDragOver={(e) => handleDragOver(e, node.path, isFolder)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => isFolder && handleDrop(e, node.path)}
        >
          {/* 展开/折叠箭头 */}
          <span className={`tree-toggle ${isFolder ? '' : 'hidden'}`}>
            {isFolder && (isExpanded ? '▼' : '▶')}
          </span>

          {/* 图标 */}
          <span className="tree-icon">
            {isFolder ? (
              isExpanded ? <FolderOpenOutlined style={{ color: '#faad14' }} /> : <FolderOutlined style={{ color: '#faad14' }} />
            ) : isImage ? (
              <FileImageOutlined style={{ color: '#1890ff' }} />
            ) : (
              <FileTextOutlined style={{ color: '#8c8c8c' }} />
            )}
          </span>

          {/* 文件名 */}
          <span className="tree-name">{node.name}</span>

          {/* 状态指示器 - 仅对文本文件显示 */}
          {isText && (
            <span className="tree-status">
              {isGenerating ? (
                <Spin size="small" />
              ) : hasImage ? (
                <FileImageOutlined style={{ color: '#52c41a', fontSize: 12 }} title="已生成图片" />
              ) : null}
            </span>
          )}

          {/* 操作按钮 */}
          {isHovered && (
            <span className="tree-actions" onClick={e => e.stopPropagation()}>
              {/* 文件夹操作：新建文件、新建文件夹、重命名、删除 */}
              {isFolder && (
                <>
                  <FileAddOutlined
                    className="action-btn create-file"
                    title="新建文件"
                    onClick={(e) => openCreateFileModal(e, node.path)}
                  />
                  <FolderAddOutlined
                    className="action-btn create-folder"
                    title="新建文件夹"
                    onClick={(e) => openCreateFolderModal(e, node.path)}
                  />
                  <EditOutlined
                    className="action-btn edit"
                    title="重命名"
                    onClick={(e) => openRenameModal(e, node.path, node.name)}
                  />
                </>
              )}
              {/* 文本文件操作：生成图片（仅当没有对应图片时显示）、重命名 */}
              {isText && !isGenerating && hasImage !== true && (
                <PlayCircleOutlined
                  className="action-btn generate"
                  title="生成图片"
                  onClick={(e) => handleGenerate(e, node.path)}
                />
              )}
              {!isFolder && (
                <EditOutlined
                  className="action-btn edit"
                  title="重命名"
                  onClick={(e) => openRenameModal(e, node.path, node.name)}
                />
              )}
              <DeleteOutlined
                className="action-btn delete"
                title="删除"
                onClick={(e) => handleDelete(e, node.path, isFolder ? 'folder' : 'file')}
              />
            </span>
          )}
        </div>

        {/* 子节点 */}
        {isFolder && isExpanded && node.children && (
          <div className="tree-children">
            {node.children.map(child => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="imgagents-page">
      {/* 左侧边栏 - 贯穿整个页面高度 */}
      <div className="sidebar">
        {/* 变动提交按钮 */}
        <div className="commit-section">
          <Button
            type="primary"
            icon={<CloudUploadOutlined />}
            className="commit-btn"
            block
            loading={committing}
            onClick={handleCommit}
          >
            {committing ? '提交中...' : '变动提交'}
          </Button>
          <div className="last-commit">
            <ClockCircleOutlined style={{ marginRight: 4 }} />
            上次提交: {lastCommitTime || '暂无记录'}
          </div>
        </div>

        {/* 资源管理器标题 */}
        <div className="sidebar-header">
          <span className="sidebar-title">资源管理器</span>
          <FolderAddOutlined
            className="header-action"
            title="新建目录"
            onClick={() => {
              setCreateType('folder');
              setCreateParentPath('');
              setCreateModalVisible(true);
            }}
          />
        </div>

        {/* 文件树 */}
        <div
          className={`file-tree ${draggedItem ? 'drag-active' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }}
          onDrop={handleDropToRoot}
        >
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Spin />
            </div>
          ) : treeData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#666' }}>
              目录为空
            </div>
          ) : (
            <>
              {treeData.map(node => renderTreeNode(node))}
              {/* 根目录放置区域 */}
              {draggedItem && (
                <div
                  className="root-drop-zone"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.stopPropagation();
                    handleDropToRoot(e);
                  }}
                >
                  拖到此处移动到根目录
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 主内容区 */}
      <div className="main-container">
        <div className="content-area">
          {/* 标题栏 */}
          <div className="content-header">
            <span>{selectedFile ? selectedFile : '欢迎使用 ImgAgents'}</span>
            {isEditing && (
              <Button
                type="primary"
                icon={<SaveOutlined />}
                onClick={handleSave}
                loading={saving}
                disabled={!hasChanges}
                size="small"
              >
                保存 {hasChanges ? '*' : ''} (Ctrl+S)
              </Button>
            )}
          </div>

          {/* 内容区 */}
          <div className="content-body">
            {!selectedFile ? (
              <div className="empty-state">
                <PictureOutlined className="empty-icon" />
                <div className="empty-title">ImgAgents</div>
                <div className="empty-desc">从左侧选择文件查看内容</div>
              </div>
            ) : previewImage ? (
              <div className="image-preview">
                <img src={previewImage} alt="预览" />
              </div>
            ) : (
              <TextArea
                value={fileContent}
                onChange={(e) => setFileContent(e.target.value)}
                className="text-editor"
                placeholder="在此输入提示词..."
              />
            )}
          </div>
        </div>
      </div>

      {/* 创建模态框 */}
      <Modal
        title={createType === 'file' ? '新建文件' : '新建目录'}
        open={createModalVisible}
        onOk={handleCreate}
        onCancel={() => {
          setCreateModalVisible(false);
          setCreateName('');
        }}
        okText="创建"
        cancelText="取消"
      >
        <Input
          placeholder={createType === 'file' ? '文件名（自动添加 .txt）' : '目录名'}
          value={createName}
          onChange={(e) => setCreateName(e.target.value)}
          onPressEnter={handleCreate}
          autoFocus
        />
      </Modal>

      {/* 重命名模态框 */}
      <Modal
        title="重命名"
        open={renameModalVisible}
        onOk={handleRename}
        onCancel={() => {
          setRenameModalVisible(false);
          setRenameNewName('');
        }}
        okText="确定"
        cancelText="取消"
      >
        <Input
          placeholder="新名称"
          value={renameNewName}
          onChange={(e) => setRenameNewName(e.target.value)}
          onPressEnter={handleRename}
          autoFocus
        />
      </Modal>
    </div>
  );
};

// 导出组件，包裹 ConfigProvider 和 App 以支持暗色主题
export const ImgAgentsPage: React.FC = () => {
  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }}>
      <App style={{ height: '100%' }}>
        <ImgAgentsPageInner />
      </App>
    </ConfigProvider>
  );
};

export default ImgAgentsPage;
