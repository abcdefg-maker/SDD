#!/bin/bash
# =============================================================================
# AIADAvatarAgent 后端 API 服务管理脚本
# 用法: ./service_api.sh {start|stop|restart|status}
# =============================================================================

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
RUNTIME_DIR="$PROJECT_DIR/.run"
PORT=8485
SERVICE_NAME="Avatar API"
PID_FILE="$RUNTIME_DIR/api.pid"

# 虚拟环境路径（本地 / 远程服务器）
VENV_LOCAL="$PROJECT_DIR/../../Airvana_env"
VENV_REMOTE="/home/ubuntu/Airvana_env"

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
NC='\033[0m'

# ======================== 工具函数 ========================

activate_venv() {
    if [ -d "$VENV_REMOTE" ]; then
        source "$VENV_REMOTE/bin/activate"
    elif [ -d "$VENV_LOCAL" ]; then
        source "$VENV_LOCAL/bin/activate"
    fi
}

is_port_in_use() {
    lsof -i :$PORT | grep -q LISTEN 2>/dev/null
}

get_pid_by_port() {
    lsof -i :$PORT | grep LISTEN | awk '{print $2}' | head -1
}

# ======================== 命令 ========================

do_start() {
    echo -e "${GREEN}[INFO]${NC} 启动 $SERVICE_NAME ..."

    if is_port_in_use; then
        local pid=$(get_pid_by_port)
        echo -e "${YELLOW}[WARN]${NC} $SERVICE_NAME 已在运行 (PID: $pid, 端口: $PORT)"
        return 0
    fi

    mkdir -p "$RUNTIME_DIR"
    local log_file="$RUNTIME_DIR/api_$(date +%Y%m%d_%H%M%S).log"

    cd "$PROJECT_DIR"
    activate_venv

    nohup uvicorn main:app --host 0.0.0.0 --port $PORT > "$log_file" 2>&1 &
    local pid=$!
    echo $pid > "$PID_FILE"

    local waited=0
    while [ $waited -lt 10 ]; do
        sleep 1
        waited=$((waited + 1))
        if is_port_in_use; then
            echo -e "${GREEN}[INFO]${NC} $SERVICE_NAME 启动成功 (PID: $pid, 端口: $PORT)"
            echo -e "${GREEN}[INFO]${NC} 日志: $log_file"
            return 0
        fi
    done

    echo -e "${RED}[ERROR]${NC} $SERVICE_NAME 启动超时，请检查日志: $log_file"
    return 1
}

do_stop() {
    echo -e "${GREEN}[INFO]${NC} 停止 $SERVICE_NAME ..."

    if [ -f "$PID_FILE" ]; then
        local pid=$(cat "$PID_FILE")
        if ps -p "$pid" > /dev/null 2>&1; then
            kill "$pid" 2>/dev/null
            sleep 2
        fi
        rm -f "$PID_FILE"
    fi

    if is_port_in_use; then
        local pid=$(get_pid_by_port)
        if [ -n "$pid" ]; then
            kill "$pid" 2>/dev/null
            sleep 1
        fi
    fi

    if ! is_port_in_use; then
        echo -e "${GREEN}[INFO]${NC} $SERVICE_NAME 已停止"
    else
        echo -e "${RED}[ERROR]${NC} $SERVICE_NAME 停止失败"
        return 1
    fi
}

do_status() {
    if is_port_in_use; then
        local pid=$(get_pid_by_port)
        echo -e "$SERVICE_NAME: ${GREEN}运行中${NC} (PID: $pid, 端口: $PORT)"
    else
        echo -e "$SERVICE_NAME: ${RED}未运行${NC}"
    fi
}

# ======================== 主逻辑 ========================

case "${1:-}" in
    start)   do_start ;;
    stop)    do_stop ;;
    restart) do_stop; sleep 1; do_start ;;
    status)  do_status ;;
    *)
        echo "用法: $0 {start|stop|restart|status}"
        echo "  $SERVICE_NAME (端口 $PORT)"
        exit 1
        ;;
esac