import './IosSystemChrome.css';

export type IosStatusBarProps = {
  time?: string;
  className?: string;
};

/** iOS 专用顶部状态栏（按设计稿 Status bar - iPhone 54px 规格）。 */
export function IosStatusBar({ time = '9:41', className }: IosStatusBarProps) {
  const assets = `${import.meta.env.BASE_URL}preview/ios/`;
  return (
    <div
      className={className ? `preview-system-status ios-status-bar ${className}` : 'preview-system-status ios-status-bar'}
      aria-hidden="true"
    >
      <span className="ios-status-bar-time">{time}</span>
      <span className="ios-status-bar-spacer" />
      <span className="ios-status-bar-levels">
        <img src={`${assets}cellular.svg`} width="19.2" height="12.23" alt="" />
        <img src={`${assets}wifi.svg`} width="17.14" height="12.33" alt="" />
        <img src={`${assets}battery.svg`} width="27.33" height="13" alt="" />
      </span>
    </div>
  );
}

export type IosHomeIndicatorProps = {
  className?: string;
};

/** iOS 专用底部 Home Indicator 安全区指示条。 */
export function IosHomeIndicator({ className }: IosHomeIndicatorProps) {
  return (
    <div
      className={className ? `preview-home-indicator ios-home-indicator ${className}` : 'preview-home-indicator ios-home-indicator'}
      aria-hidden="true"
    >
      <span />
    </div>
  );
}
