#!/bin/bash
# =============================================================================
# Airvana 服务管理脚本
# 用法: ./service.sh {start|stop|restart|status} [backend|frontend|all]
# 示例:
#   ./service.sh start          # 启动全部服务
#   ./service.sh stop backend   # 停止后端
#   ./service.sh restart        # 重启全部服务
#   ./service.sh status         # 查看状态
# =============================================================================

set -e

# ======================== 配置 ========================

# 自动检测项目目录
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
WEB_DIR="$PROJECT_DIR/web"
RUNTIME_DIR="$PROJECT_DIR/runtime"

# 端口配置
BACKEND_PORT=8484
FRONTEND_PORT=5173

# PID 文件
BACKEND_PID_FILE="$RUNTIME_DIR/backend.pid"
FRONTEND_PID_FILE="$RUNTIME_DIR/frontend.pid"

# 日志文件（启动时动态生成带时间戳的文件名）
get_log_filename() {
    local service=$1
    local timestamp=$(date +"%Y%m%d_%H%M%S")
    echo "$RUNTIME_DIR/${service}_${timestamp}.log"
}

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# ======================== 工具函数 ========================

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_title() {
    echo ""
    echo -e "${BLUE}==================== $1 ====================${NC}"
    echo ""
}

# 确保 runtime 目录存在
ensure_runtime_dir() {
    mkdir -p "$RUNTIME_DIR"
}

# 检查进程是否运行
is_running() {
    local pid_file=$1
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if ps -p "$pid" > /dev/null 2>&1; then
            return 0
        fi
    fi
    return 1
}

# 通过端口检查进程
is_port_in_use() {
    local port=$1
    if lsof -i :$port | grep -q LISTEN 2>/dev/null; then
        return 0
    fi
    return 1
}

# 获取端口对应的 PID
get_pid_by_port() {
    local port=$1
    lsof -i :$port | grep LISTEN | awk '{print $2}' | head -1
}

# ======================== 后端服务 ========================

start_backend() {
    log_info "启动后端服务..."

    if is_port_in_use $BACKEND_PORT; then
        log_warn "后端服务已在运行 (端口 $BACKEND_PORT)"
        return 0
    fi

    ensure_runtime_dir
    local log_file=$(get_log_filename "backend")

    cd "$PROJECT_DIR"

    # 检查是否有虚拟环境（远程服务器）
    if [ -d "/home/ubuntu/Airvana_env" ]; then
        source /home/ubuntu/Airvana_env/bin/activate
    fi

    # 设置生产模式
    export DEV_MODE=false

    nohup uvicorn main:app --host 0.0.0.0 --port $BACKEND_PORT > "$log_file" 2>&1 &
    local pid=$!
    echo $pid > "$BACKEND_PID_FILE"

    # 等待服务启动（最多 10 秒，每秒检查一次）
    local max_wait=10
    local waited=0
    while [ $waited -lt $max_wait ]; do
        sleep 1
        waited=$((waited + 1))
        if is_port_in_use $BACKEND_PORT; then
            log_info "后端服务启动成功"
            log_info "  PID: $pid"
            log_info "  端口: $BACKEND_PORT"
            log_info "  日志: $log_file"
            return 0
        fi
    done

    log_error "后端服务启动失败（等待 ${max_wait} 秒超时），请检查日志: $log_file"
    return 1
}

stop_backend() {
    log_info "停止后端服务..."

    # 先尝试通过 PID 文件停止
    if [ -f "$BACKEND_PID_FILE" ]; then
        local pid=$(cat "$BACKEND_PID_FILE")
        if ps -p "$pid" > /dev/null 2>&1; then
            kill "$pid" 2>/dev/null
            sleep 2
        fi
        rm -f "$BACKEND_PID_FILE"
    fi

    # 再通过端口清理
    if is_port_in_use $BACKEND_PORT; then
        local pid=$(get_pid_by_port $BACKEND_PORT)
        if [ -n "$pid" ]; then
            kill "$pid" 2>/dev/null
            sleep 1
        fi
    fi

    # 清理残留进程
    pkill -f "uvicorn main:app" 2>/dev/null || true
    pkill -f "python main.py" 2>/dev/null || true

    if ! is_port_in_use $BACKEND_PORT; then
        log_info "后端服务已停止"
    else
        log_error "后端服务停止失败"
        return 1
    fi
}

status_backend() {
    if is_port_in_use $BACKEND_PORT; then
        local pid=$(get_pid_by_port $BACKEND_PORT)
        echo -e "后端服务: ${GREEN}运行中${NC} (PID: $pid, 端口: $BACKEND_PORT)"
    else
        echo -e "后端服务: ${RED}未运行${NC}"
    fi
}

# ======================== 前端服务 ========================

start_frontend() {
    log_info "启动前端服务..."

    if is_port_in_use $FRONTEND_PORT; then
        log_warn "前端服务已在运行 (端口 $FRONTEND_PORT)"
        return 0
    fi

    ensure_runtime_dir
    local log_file=$(get_log_filename "frontend")

    cd "$WEB_DIR"

    # 检查是否需要构建（生产环境）
    if [ -d "/home/ubuntu/Airvana" ]; then
        # 远程服务器：构建并使用 preview
        log_info "安装依赖..."
        npm install --silent
        log_info "构建项目..."
        npm run build >> "$log_file" 2>&1
        log_info "启动预览服务..."
        nohup npm run preview >> "$log_file" 2>&1 &
    else
        # 本地开发：直接使用 dev
        nohup npm run dev >> "$log_file" 2>&1 &
    fi

    local pid=$!
    echo $pid > "$FRONTEND_PID_FILE"

    # 等待服务启动（最多 15 秒，每秒检查一次）
    local max_wait=15
    local waited=0
    while [ $waited -lt $max_wait ]; do
        sleep 1
        waited=$((waited + 1))
        if is_port_in_use $FRONTEND_PORT; then
            log_info "前端服务启动成功"
            log_info "  PID: $pid"
            log_info "  端口: $FRONTEND_PORT"
            log_info "  日志: $log_file"
            return 0
        fi
    done

    log_error "前端服务启动失败（等待 ${max_wait} 秒超时），请检查日志: $log_file"
    return 1
}

stop_frontend() {
    log_info "停止前端服务..."

    # 先尝试通过 PID 文件停止
    if [ -f "$FRONTEND_PID_FILE" ]; then
        local pid=$(cat "$FRONTEND_PID_FILE")
        if ps -p "$pid" > /dev/null 2>&1; then
            kill "$pid" 2>/dev/null
            sleep 2
        fi
        rm -f "$FRONTEND_PID_FILE"
    fi

    # 再通过端口清理
    if is_port_in_use $FRONTEND_PORT; then
        local pid=$(get_pid_by_port $FRONTEND_PORT)
        if [ -n "$pid" ]; then
            kill "$pid" 2>/dev/null
            sleep 1
        fi
    fi

    # 清理 vite 相关进程
    pkill -f "vite" 2>/dev/null || true

    if ! is_port_in_use $FRONTEND_PORT; then
        log_info "前端服务已停止"
    else
        log_error "前端服务停止失败"
        return 1
    fi
}

status_frontend() {
    if is_port_in_use $FRONTEND_PORT; then
        local pid=$(get_pid_by_port $FRONTEND_PORT)
        echo -e "前端服务: ${GREEN}运行中${NC} (PID: $pid, 端口: $FRONTEND_PORT)"
    else
        echo -e "前端服务: ${RED}未运行${NC}"
    fi
}

# ======================== 组合命令 ========================

start_all() {
    log_title "启动 Airvana 服务"
    start_backend
    start_frontend
    echo ""
    log_info "全部服务启动完成"
    show_status
}

stop_all() {
    log_title "停止 Airvana 服务"
    stop_frontend
    stop_backend
    log_info "全部服务已停止"
}

restart_all() {
    log_title "重启 Airvana 服务"
    stop_all
    sleep 2
    start_all
}

show_status() {
    log_title "Airvana 服务状态"
    status_backend
    status_frontend
    echo ""

    # 显示最新日志文件（只显示后端和前端各一个）
    echo "最新日志文件:"
    local latest_backend=$(ls -t "$RUNTIME_DIR"/backend_*.log 2>/dev/null | head -1)
    local latest_frontend=$(ls -t "$RUNTIME_DIR"/frontend_*.log 2>/dev/null | head -1)
    [ -n "$latest_backend" ] && echo "  - 后端: $latest_backend"
    [ -n "$latest_frontend" ] && echo "  - 前端: $latest_frontend"
}

# ======================== 主逻辑 ========================

show_usage() {
    echo "用法: $0 {start|stop|restart|status} [backend|frontend|all]"
    echo ""
    echo "命令:"
    echo "  start    启动服务"
    echo "  stop     停止服务"
    echo "  restart  重启服务"
    echo "  status   查看状态"
    echo ""
    echo "服务:"
    echo "  backend  后端服务 (端口 $BACKEND_PORT)"
    echo "  frontend 前端服务 (端口 $FRONTEND_PORT)"
    echo "  all      全部服务 (默认)"
    echo ""
    echo "示例:"
    echo "  $0 start           # 启动全部服务"
    echo "  $0 stop backend    # 停止后端"
    echo "  $0 restart         # 重启全部服务"
    echo "  $0 status          # 查看状态"
}

ACTION=${1:-}
TARGET=${2:-all}

case "$ACTION" in
    start)
        case "$TARGET" in
            backend)  start_backend ;;
            frontend) start_frontend ;;
            all)      start_all ;;
            *)        show_usage; exit 1 ;;
        esac
        ;;
    stop)
        case "$TARGET" in
            backend)  stop_backend ;;
            frontend) stop_frontend ;;
            all)      stop_all ;;
            *)        show_usage; exit 1 ;;
        esac
        ;;
    restart)
        case "$TARGET" in
            backend)  stop_backend; sleep 1; start_backend ;;
            frontend) stop_frontend; sleep 1; start_frontend ;;
            all)      restart_all ;;
            *)        show_usage; exit 1 ;;
        esac
        ;;
    status)
        show_status
        ;;
    *)
        show_usage
        exit 1
        ;;
esac
