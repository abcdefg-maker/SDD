---
name: deploy
description: 提交本地代码，推送到远程仓库，并部署到生产环境
disable-model-invocation: true
---

# Deploy - 提交代码并部署到生产环境

## 当前状态
- 分支: !`git branch --show-current`
- 状态: !`git status --short`
- 最近提交: !`git log --oneline -3`

## 执行步骤

### 1. 检查 Git 状态

查看当前的修改：

```bash
git status
git diff --stat
```

如果没有任何修改，询问用户是否只需要部署（跳过提交步骤）。

### 2. 添加文件并提交

将修改的文件添加到暂存区：

```bash
git add -A
```

**警告检查**：如果发现以下敏感文件被修改，警告用户并停止：
- `.env` 文件
- 包含 `key`、`secret`、`password` 的文件

根据修改内容生成中文提交信息，格式：
- `feat: 新增xxx功能`
- `fix: 修复xxx问题`
- `docs: 更新文档`
- `refactor: 重构xxx`
- `perf: 优化xxx`
- `test: 添加测试`
- `chore: 其他修改`

提交代码：

```bash
git commit -m "$(cat <<'EOF'
提交信息

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

### 3. 推送到远程仓库

```bash
git push origin master
```

如果失败，先拉取再推送：

```bash
git pull --rebase origin master && git push origin master
```

### 4. 部署到生产环境

使用部署脚本：

```bash
./deploy.sh
```

如果 deploy.sh 不可用，手动部署：

```bash
ssh -i /Users/CDP/aws_env/ec2_key/dev_ai_global.pem ubuntu@34.220.119.9 << 'DEPLOY_EOF'
cd /home/ubuntu/Airvana

# 停止旧进程
pkill -f "uvicorn main:app" || true
sleep 1

# 拉取最新代码
git checkout -- .
git pull origin master

# 更新资源项目
cd /home/ubuntu/aiADConfigArtPrj
git checkout -- .
git pull origin master

# 启动服务
cd /home/ubuntu/Airvana
./start.sh

echo "=== 部署完成 ==="
DEPLOY_EOF
```

### 5. 验证部署

```bash
sleep 3
curl -s --max-time 10 http://34.220.119.9:8484/docs | grep -q "Airvana" && echo "服务正常运行" || echo "服务可能未启动"
```

## 完成输出

输出以下信息：
- Commit hash 和提交信息
- 推送状态
- 部署状态
- API 文档: http://34.220.119.9:8484/docs

## 服务器信息

| 项目 | 值 |
|------|-----|
| 服务器 | ubuntu@34.220.119.9 |
| SSH Key | /Users/CDP/aws_env/ec2_key/dev_ai_global.pem |
| 项目路径 | /home/ubuntu/Airvana |
| 远程仓库 | codeup.aliyun.com |
