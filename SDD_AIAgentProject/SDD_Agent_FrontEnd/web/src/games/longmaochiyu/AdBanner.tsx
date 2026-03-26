import React, { useState, useEffect } from 'react';
import './AdBanner.css';

export interface AdConfig {
  gameName: string;
  iconUrl: string;
  gameAdUrl: string;
  score: number;
}

interface AdBannerProps {
  config?: AdConfig;
  configUrl?: string;
  className?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({ config: directConfig, configUrl, className = '' }) => {
  const [config, setConfig] = useState<AdConfig | null>(directConfig || null);
  const [error, setError] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [ready, setReady] = useState(false);

  // 延迟显示广告，等待页面布局稳定
  useEffect(() => {
    const timer = setTimeout(() => {
      setReady(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // 如果直接传入 config，使用它
    if (directConfig) {
      setConfig(directConfig);
      return;
    }

    // 否则从 URL 加载
    if (!configUrl) return;

    const loadConfig = async () => {
      try {
        const response = await fetch(configUrl);
        if (!response.ok) throw new Error('Failed to load config');
        const data = await response.json();
        setConfig(data);
      } catch (err) {
        console.error('AdBanner: Failed to load config:', err);
        setError(true);
      }
    };

    loadConfig();
  }, [directConfig, configUrl]);

  const handleClick = () => {
    if (config?.gameAdUrl) {
      window.open(config.gameAdUrl, '_blank');
    }
  };

  const handleImgError = () => {
    setImgError(true);
  };

  // 未准备好或出错或无配置时不显示
  if (!ready || error || !config) {
    return null;
  }

  const fallbackIcon = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
    '<circle cx="40" cy="40" r="38" fill="#ddd" stroke="#ccc" stroke-width="2"/>' +
    '<text x="40" y="45" text-anchor="middle" fill="#999" font-size="12">No Image</text>' +
    '</svg>'
  )}`;

  return (
    <div className={`ad-banner-react ${className}`} onClick={handleClick}>
      <span className="ad-banner-react-arrow">›</span>
      <img
        className="ad-banner-react-icon"
        src={imgError ? fallbackIcon : config.iconUrl}
        alt={config.gameName}
        onError={handleImgError}
      />
      <div className="ad-banner-react-content">
        <div className="ad-banner-react-title">{config.gameName}</div>
        <div className="ad-banner-react-subtitle">
          Download to earn<br />
          <span className="ad-banner-react-score">{config.score}</span> points
        </div>
      </div>
      <div className="ad-banner-react-button">GO</div>
    </div>
  );
};

export default AdBanner;
