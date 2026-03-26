/**
 * 广告横幅组件 (Phaser 游戏版本)
 * 可复用的广告展示组件，从 JSON 配置文件加载广告内容
 * 自动跟随游戏画布位置和大小，等比例缩放
 */
class AdBanner {
    /**
     * 创建广告横幅实例
     * @param {Object} options - 配置选项
     * @param {string} options.configUrl - JSON 配置文件的 URL
     * @param {string} options.container - 容器元素选择器
     * @param {number} [options.designWidth=540] - 广告设计宽度（基准）
     * @param {number} [options.designHeight=90] - 广告设计高度（基准）
     */
    constructor(options) {
        this.configUrl = options.configUrl;
        this.container = document.querySelector(options.container);
        // 设计稿基准尺寸
        this.designWidth = options.designWidth || 540;
        this.designHeight = options.designHeight || 100;
        this.config = null;
        this.element = null;

        if (!this.container) {
            console.error('AdBanner: Container not found:', options.container);
            return;
        }

        this.init();

        // 监听窗口大小变化
        var self = this;
        window.addEventListener('resize', function() {
            self.updatePosition();
        });

        // 定时更新位置（确保游戏画布加载后能正确定位）
        setInterval(function() {
            self.updatePosition();
        }, 500);
    }

    /**
     * 初始化广告组件
     */
    async init() {
        try {
            await this.loadConfig();
            this.render();
        } catch (error) {
            console.error('AdBanner: Failed to initialize:', error);
        }
    }

    /**
     * 从 JSON 文件加载配置
     */
    async loadConfig() {
        const response = await fetch(this.configUrl);
        if (!response.ok) {
            throw new Error('Failed to load config: ' + response.status);
        }
        this.config = await response.json();
    }

    /**
     * 渲染广告横幅
     */
    render() {
        if (!this.config) {
            console.error('AdBanner: No config loaded');
            return;
        }

        var gameName = this.config.gameName;
        var iconUrl = this.config.iconUrl;
        var gameAdUrl = this.config.gameAdUrl;
        var score = this.config.score;

        // 创建广告 HTML 结构，使用固定的设计尺寸
        var wrapper = document.createElement('div');
        wrapper.className = 'ad-banner-wrapper';
        wrapper.style.width = this.designWidth + 'px';
        wrapper.style.height = this.designHeight + 'px';

        // 初始隐藏，等待 canvas 加载后再显示
        wrapper.style.visibility = 'hidden';

        wrapper.innerHTML =
            '<div class="ad-banner" data-url="' + this.escapeHtml(gameAdUrl) + '">' +
                '<span class="ad-banner-arrow">›</span>' +
                '<img class="ad-banner-icon" src="' + this.escapeHtml(iconUrl) + '" alt="' + this.escapeHtml(gameName) + '" />' +
                '<div class="ad-banner-content">' +
                    '<div class="ad-banner-title">' + this.escapeHtml(gameName) + '</div>' +
                    '<div class="ad-banner-subtitle">' +
                        'Download to earn<br/>' +
                        '<span class="ad-banner-score">' + score + '</span> points' +
                    '</div>' +
                '</div>' +
                '<div class="ad-banner-button">GO</div>' +
            '</div>';

        // 添加点击事件
        var banner = wrapper.querySelector('.ad-banner');
        var self = this;
        banner.addEventListener('click', function() {
            self.handleClick(gameAdUrl);
        });

        // 图片加载错误处理
        var icon = wrapper.querySelector('.ad-banner-icon');
        icon.addEventListener('error', function() {
            icon.src = 'data:image/svg+xml,' + encodeURIComponent(
                '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
                    '<circle cx="40" cy="40" r="38" fill="#ddd" stroke="#ccc" stroke-width="2"/>' +
                    '<text x="40" y="45" text-anchor="middle" fill="#999" font-size="12">No Image</text>' +
                '</svg>'
            );
        });

        this.element = wrapper;
        this.container.appendChild(wrapper);

        // 初始化位置
        this.updatePosition();
    }

    /**
     * 更新广告位置和大小，跟随游戏画布
     * 使用 transform scale 等比例缩放整个广告
     */
    updatePosition() {
        if (!this.element) return;

        // 查找 Phaser 游戏的 canvas
        var canvas = document.querySelector('#game canvas') || document.querySelector('canvas');
        if (!canvas) return;

        // 获取画布的位置和大小
        var canvasRect = canvas.getBoundingClientRect();

        // 检查 canvas 尺寸是否稳定（宽度应该小于视口宽度，说明布局已完成）
        // 如果 canvas 宽度等于或接近视口宽度，说明布局还没完成，不显示广告
        if (canvasRect.width >= window.innerWidth * 0.95) {
            this.element.style.visibility = 'hidden';
            return;
        }

        // 计算缩放比例
        var scale = canvasRect.width / this.designWidth;

        // 计算缩放后的实际高度
        var scaledHeight = this.designHeight * scale;

        // 计算广告左上角位置（使广告底边与画布底边对齐，水平居中）
        var left = canvasRect.left + (canvasRect.width - this.designWidth * scale) / 2;
        var top = canvasRect.bottom - scaledHeight;

        // 应用位置和缩放
        this.element.style.position = 'fixed';
        this.element.style.left = left + 'px';
        this.element.style.top = top + 'px';
        this.element.style.transform = 'scale(' + scale + ')';
        this.element.style.transformOrigin = 'top left';
        // 定位完成后显示广告
        this.element.style.visibility = 'visible';
    }

    /**
     * 处理广告点击
     * @param {string} url - 跳转链接
     */
    handleClick(url) {
        if (url) {
            window.open(url, '_blank');
        }
    }

    /**
     * 转义 HTML 特殊字符，防止 XSS
     * @param {string} str - 需要转义的字符串
     * @returns {string} 转义后的字符串
     */
    escapeHtml(str) {
        if (typeof str !== 'string') return str;
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /**
     * 显示广告
     */
    show() {
        if (this.element) {
            this.element.style.display = 'flex';
        }
    }

    /**
     * 隐藏广告
     */
    hide() {
        if (this.element) {
            this.element.style.display = 'none';
        }
    }

    /**
     * 销毁广告组件
     */
    destroy() {
        if (this.element) {
            this.element.remove();
            this.element = null;
        }
    }
}

// 导出到全局作用域
window.AdBanner = AdBanner;
