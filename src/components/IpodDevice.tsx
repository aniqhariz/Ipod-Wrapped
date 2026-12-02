import type { KeyboardEvent, ReactNode } from 'react';
import type { WrappedTab } from './WrappedViews';

interface IpodDeviceProps {
  title: string;
  activeTab: WrappedTab | null;
  orientation?: 'portrait' | 'landscape';
  onSelectTab?: (tab: WrappedTab) => void;
  onHomePress?: () => void;
  children: ReactNode;
}

const TABS: { id: WrappedTab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Wrapped', icon: 'disc' },
  { id: 'songs', label: 'Cover Flow', icon: 'note' },
  { id: 'artists', label: 'Artists', icon: 'mic' },
  { id: 'export', label: 'Export', icon: 'share' },
];

function TabIcon({ kind }: { kind: string }) {
  switch (kind) {
    case 'disc':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'note':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M9 18V5l10-2v13" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </svg>
      );
    case 'mic':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
          <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
          <line x1="12" y1="18" x2="12" y2="21" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M12 3v12" />
          <path d="m7 8 5-5 5 5" />
          <path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
        </svg>
      );
  }
}

export function IpodDevice({
  title,
  activeTab,
  orientation = 'portrait',
  onSelectTab,
  onHomePress,
  children,
}: IpodDeviceProps) {
  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!onSelectTab) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TABS[(index + 1) % TABS.length];
      onSelectTab(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = TABS[(index - 1 + TABS.length) % TABS.length];
      onSelectTab(prev.id);
    }
  };

  const isLandscape = orientation === 'landscape';

  return (
    <div
      className={`ipod-chassis ${isLandscape ? 'ipod-chassis--landscape' : ''}`}
      aria-label={`iPod device in ${isLandscape ? 'landscape' : 'portrait'} mode`}
    >
      <div className={`ipod-bezel ${isLandscape ? 'ipod-bezel--landscape' : ''}`}>
        {/* Top ambient sensor dot (left side in landscape) */}
        <div className="ipod-top-sensor" aria-hidden="true" />

        <div className={`ipod-screen ${isLandscape ? 'ipod-screen--landscape' : ''}`}>
          {/* Classic iOS Status Bar */}
          <div className="ios-statusbar" aria-hidden="true">
            <span className="ios-statusbar__left">
              iPod
              <svg
                className="ios-wifi-icon"
                viewBox="0 0 16 12"
                width="12"
                height="9"
                fill="currentColor"
              >
                <path d="M8 9.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm-3.2-2a4.6 4.6 0 0 1 6.4 0l1.1-1.1a6.2 6.2 0 0 0-8.6 0l1.1 1.1zm-2.3-2.3a7.9 7.9 0 0 1 11 0l1.1-1.1a9.5 9.5 0 0 0-13.2 0l1.1 1.1z" />
              </svg>
            </span>
            <span className="ios-statusbar__time">9:42 AM</span>
            <span className="ios-statusbar__battery">
              <span className="ios-battery-body">
                <span className="ios-battery-fill" />
              </span>
              <span className="ios-battery-tip" />
            </span>
          </div>

          {/* Classic iOS Glossy Header (hidden in full-screen landscape Cover Flow) */}
          {!isLandscape && (
            <div className="ios-navbar">
              <span className="ios-navbar__title">{title}</span>
            </div>
          )}

          {/* Screen Content */}
          <div className="ipod-screen-body">{children}</div>

          {/* Classic iOS Bottom Tab Bar (hidden in full-screen landscape Cover Flow) */}
          {!isLandscape && activeTab && onSelectTab && (
            <div className="ios-tabbar" role="tablist" aria-label="iPod Wrapped navigation">
              {TABS.map((tab, idx) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    className={`ios-tabbar__btn ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelectTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    <TabIcon kind={tab.icon} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Physical Home Button (right side in landscape) */}
        <div className="ipod-home-wrap">
          <button
            type="button"
            className="ipod-home-btn"
            onClick={onHomePress}
            aria-label="iPod Home button: return to overview"
          >
            <span className="ipod-home-square" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
