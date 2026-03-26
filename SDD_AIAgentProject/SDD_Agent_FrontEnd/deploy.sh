#!/bin/bash
# =============================================================================
# Airvana 部署脚本
# 用法: ./deploy.sh
# 功能: 连接远程服务器 → 拉取最新代码 → 重启服务
# =============================================================================

set -e

# ======================== 配置 ========================

EC2_HOST="ubuntu@34.220.119.9"
KEY_PATH="/Users/CDP/aws_env/ec2_key/dev_ai_global.pem"
PROJECT_DIR="/home/ubuntu/Airvana"
REPO_URL="https://dev_cdp_freetime:pt-7g4xmKZ0FuPfytpB3pCsbPdW_38ec8185-6158-4155-9902-9c9c7b8cbf8b@codeup.aliyun.com/64db4609ba97c6b2e76c0a2d/Airvana/Airvana.git"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# ======================== 函数 ========================

log_step() {
    echo ""
    echo -e "${BLUE}[STEP]${NC} $1"
    echo "----------------------------------------"
}

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# ======================== 主逻辑 ========================

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}       Airvana 部署脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "服务器: $EC2_HOST"
echo "项目目录: $PROJECT_DIR"
echo ""

# 检查 SSH 密钥
if [ ! -f "$KEY_PATH" ]; then
    log_error "SSH 密钥文件不存在: $KEY_PATH"
    exit 1
fi

log_step "连接远程服务器并部署"

ssh -i "$KEY_PATH" "$EC2_HOST" << 'REMOTE_SCRIPT'
set -e

PROJECT_DIR="/home/ubuntu/Airvana"
REPO_URL="https://dev_cdp_freetime:pt-7g4xmKZ0FuPfytpB3pCsbPdW_38ec8185-6158-4155-9902-9c9c7b8cbf8b@codeup.aliyun.com/64db4609ba97c6b2e76c0a2d/Airvana/Airvana.git"

cd /home/ubuntu

# 1. 检查项目目录
echo "[1/7] 检查项目目录..."
if [ ! -d "$PROJECT_DIR" ]; then
    echo "  项目不存在，正在克隆..."
    git clone "$REPO_URL"
fi
cd "$PROJECT_DIR"
echo "  目录: $(pwd)"

# 2. 停止后端服务（Nginx 管理前端，不需要手动停止）
echo ""
echo "[2/7] 停止后端服务..."
lsof -ti :8484 | xargs kill 2>/dev/null || true
sleep 2
echo "  后端服务已停止"

# 3. 拉取最新代码
echo ""
echo "[3/7] 拉取最新代码..."
git checkout -- .
git clean -fd
git pull origin master
echo "  代码已更新"

# 显示最新提交
echo ""
echo "  最新提交:"
git log --oneline -3 | while read line; do
    echo "    $line"
done

# 4. 安装依赖 + 数据库迁移
echo ""
echo "[4/7] 安装依赖 + 数据库迁移..."

# 确保 runtime 和 static 目录存在
mkdir -p "$PROJECT_DIR/runtime"
mkdir -p "$PROJECT_DIR/static/user-avatars"

# 激活虚拟环境
source /home/ubuntu/Airvana_env/bin/activate

# 安装依赖
pip install -r requirements.txt -q
echo "  依赖安装完成"

# 数据库迁移（首次部署需 alembic stamp head 标记基线）
alembic upgrade head 2>&1 || echo "  [WARN] 迁移跳过或无新迁移"
echo "  数据库迁移完成"

# 5. 启动后端
echo ""
echo "[5/7] 启动服务..."

# 启动后端
echo "  启动后端服务..."
export DEV_MODE=false
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
nohup uvicorn main:app --host 0.0.0.0 --port 8484 > "$PROJECT_DIR/runtime/backend_${TIMESTAMP}.log" 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > "$PROJECT_DIR/runtime/backend.pid"
sleep 2

if lsof -i :8484 | grep -q LISTEN; then
    echo "    后端启动成功 (PID: $BACKEND_PID)"
else
    echo "    后端启动失败"
fi

# 6. 构建前端 + 配置 Nginx
echo ""
echo "[6/7] 构建前端 + 配置 Nginx..."
cd "$PROJECT_DIR/web"
npm install --silent
npm run build
echo "  前端构建完成"

# 配置 Nginx SPA fallback
sudo cp "$PROJECT_DIR/nginx/airvana-frontend.conf" /etc/nginx/sites-available/airvana-frontend
sudo ln -sf /etc/nginx/sites-available/airvana-frontend /etc/nginx/sites-enabled/airvana-frontend
sudo nginx -t 2>&1 && sudo systemctl reload nginx
echo "  Nginx 配置已更新并重载"

sleep 1
if lsof -i :4173 | grep -q LISTEN; then
    echo "    前端启动成功 (Nginx, 端口 4173)"
else
    echo "    前端启动失败"
fi

# 7. 验证服务
echo ""
echo "[7/7] 验证服务状态..."
echo ""
if lsof -i :8484 | grep -q LISTEN; then
    echo "  ✓ 后端服务: 运行中 (端口 8484)"
else
    echo "  ✗ 后端服务: 未运行"
fi

if lsof -i :4173 | grep -q LISTEN; then
    echo "  ✓ 前端服务: 运行中 (端口 4173)"
else
    echo "  ✗ 前端服务: 未运行"
fi

echo ""
echo "=========================================="
echo "  部署完成"
echo "=========================================="
echo ""
echo "  后端 API: http://34.220.119.9:8484"
echo "  前端页面: http://34.220.119.9:4173"
echo "  API 文档: http://34.220.119.9:8484/docs"
echo ""
REMOTE_SCRIPT

# 同步本地代码状态
log_step "同步本地仓库状态"
git fetch origin master
log_info "本地仓库已同步"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}       部署完成${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
