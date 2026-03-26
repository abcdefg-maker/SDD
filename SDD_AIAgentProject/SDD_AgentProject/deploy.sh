#!/bin/bash
# =============================================================================
# AIADAvatarAgentAIGPrj 部署脚本
# 用法: ./deploy.sh
# 功能: 连接远程服务器 → 拉取最新代码 → 安装依赖 → 数据库迁移 → 重启服务
# =============================================================================

set -e

# ======================== 配置 ========================

EC2_HOST="ubuntu@34.220.119.9"
KEY_PATH="/Users/CDP/aws_env/ec2_key/dev_ai_global.pem"
PROJECT_DIR="/home/ubuntu/AIADAvatarAgentAIGPrj"
REPO_URL="https://dev_cdp:pt-DC5ptjROQckXbos7qVdQ6WRL_384b6374-5f6e-4c02-afff-b08efa5cb518@codeup.aliyun.com/686cc9c7ef24fb34afabac5d/aiADGameSpace/AlgAIADCoderGroup/aiADAgentsGroup/AIADAvatarAgentAIGPrj.git"
PORT=8485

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
echo -e "${BLUE}   AIADAvatarAgent 部署脚本${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "服务器: $EC2_HOST"
echo "项目目录: $PROJECT_DIR"
echo "服务端口: $PORT"
echo ""

# 检查 SSH 密钥
if [ ! -f "$KEY_PATH" ]; then
    log_error "SSH 密钥文件不存在: $KEY_PATH"
    exit 1
fi

log_step "连接远程服务器并部署"

ssh -i "$KEY_PATH" "$EC2_HOST" << 'REMOTE_SCRIPT'
set -e

PROJECT_DIR="/home/ubuntu/AIADAvatarAgentAIGPrj"
REPO_URL="https://dev_cdp:pt-DC5ptjROQckXbos7qVdQ6WRL_384b6374-5f6e-4c02-afff-b08efa5cb518@codeup.aliyun.com/686cc9c7ef24fb34afabac5d/aiADGameSpace/AlgAIADCoderGroup/aiADAgentsGroup/AIADAvatarAgentAIGPrj.git"
PORT=8485

# 数据库环境变量
export GLOBAL_MYSQL_USERNAME="dev_cdp"
export GLOBAL_MYSQL_PASSWORD="ct9SM0ArTUNQwCuUl"
export AIRVANA_BASE_URL="http://localhost:8484"

cd /home/ubuntu

# 1. 检查项目目录
echo "[1/6] 检查项目目录..."
if [ ! -d "$PROJECT_DIR" ]; then
    echo "  项目不存在，正在克隆..."
    git clone "$REPO_URL"
fi
cd "$PROJECT_DIR"
echo "  目录: $(pwd)"

# 2. 停止服务
echo ""
echo "[2/6] 停止现有服务..."
if [ -f "$PROJECT_DIR/.run/api.pid" ]; then
    pid=$(cat "$PROJECT_DIR/.run/api.pid")
    if ps -p "$pid" > /dev/null 2>&1; then
        kill "$pid" 2>/dev/null || true
    fi
    rm -f "$PROJECT_DIR/.run/api.pid"
fi
# 兜底：按端口杀进程
lsof -ti :$PORT | xargs kill 2>/dev/null || true
sleep 2
echo "  服务已停止"

# 3. 拉取最新代码
echo ""
echo "[3/6] 拉取最新代码..."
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

# 4. 安装依赖
echo ""
echo "[4/6] 安装依赖..."
source /home/ubuntu/Airvana_env/bin/activate
pip install -r requirements.txt -q
echo "  依赖安装完成"

# 5. 数据库迁移
echo ""
echo "[5/6] 执行数据库迁移..."
alembic upgrade head 2>&1 || echo "  [WARN] 迁移跳过或无新迁移"
echo "  数据库迁移完成"

# 6. 启动服务
echo ""
echo "[6/6] 启动服务..."

# 确保 .run 和 static 目录存在
mkdir -p "$PROJECT_DIR/.run"
mkdir -p "$PROJECT_DIR/static/avatars"
mkdir -p "$PROJECT_DIR/static/user_avatars"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
LOG_FILE="$PROJECT_DIR/.run/api_${TIMESTAMP}.log"

nohup uvicorn main:app --host 0.0.0.0 --port $PORT > "$LOG_FILE" 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > "$PROJECT_DIR/.run/api.pid"
sleep 3

if lsof -i :$PORT | grep -q LISTEN; then
    echo "  服务启动成功 (PID: $BACKEND_PID)"
    echo "  日志: $LOG_FILE"
else
    echo "  服务启动失败，查看日志:"
    tail -20 "$LOG_FILE"
fi

# 验证服务
echo ""
echo "=========================================="
if lsof -i :$PORT | grep -q LISTEN; then
    echo "  ✓ Avatar API: 运行中 (端口 $PORT)"
else
    echo "  ✗ Avatar API: 未运行"
fi
echo ""
echo "  部署完成"
echo "=========================================="
echo ""
echo "  API 地址: http://34.220.119.9:$PORT"
echo "  API 文档: http://34.220.119.9:$PORT/docs"
echo "  健康检查: http://34.220.119.9:$PORT/health"
echo ""
REMOTE_SCRIPT

# 同步本地代码状态
log_step "同步本地仓库状态"
cd /Users/CDP/project/LifeX/Airvana/AIADAvatarAgentAIGPrj
git fetch origin master
log_info "本地仓库已同步"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}       部署完成${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""