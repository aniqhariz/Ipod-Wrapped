import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { IpodDevice } from './components/IpodDevice';
import { WrappedViews, type WrappedTab } from './components/WrappedViews';
import { SAMPLE_ITUNES_XML } from './data/sampleLibrary';
import type { WrappedSummary } from './types/itunes';
import { exportWrappedPng } from './utils/exportCard';
import { parseItunesXml } from './utils/itunesParser';
import './App.css';

type AppState =
  | { status: 'empty' }
  | { status: 'loading'; fileName: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; summary: WrappedSummary };

const TAB_TITLES: Record<WrappedTab, string> = {
  overview: 'iPod Wrapped',
  songs: 'Cover Flow',
  artists: 'Artists & Genres',
  export: 'Export Card',
};

export function App() {
  const [appState, setAppState] = useState<AppState>({ status: 'empty' });
  const [activeTab, setActiveTab] = useState<WrappedTab>('overview');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processXmlText = (text: string, sourceLabel: string, isSample = false) => {
    try {
      const summary = parseItunesXml(text, sourceLabel, isSample);
      setActiveTab('overview');
      setAppState({ status: 'ready', summary });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to parse XML file. Make sure it is a valid iTunes XML file.';
      setAppState({ status: 'error', message });
    }
  };

  const handleFile = async (file: File) => {
    setAppState({ status: 'loading', fileName: file.name });
    try {
      const text = await file.text();
      processXmlText(text, file.name, false);
    } catch {
      setAppState({
        status: 'error',
        message: 'Failed to read file from your device. Try selecting the XML file again.',
      });
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleLoadSample = () => {
    setAppState({ status: 'loading', fileName: 'Sample iPod Library' });
    processXmlText(SAMPLE_ITUNES_XML, 'Sample Library (2008-2012)', true);
  };

  const handleReset = () => {
    setAppState({ status: 'empty' });
    setActiveTab('overview');
  };

  const deviceTitle =
    appState.status === 'ready' ? TAB_TITLES[activeTab] : 'iPod Wrapped';

  return (
    <div className="studio-shell">
      <header className="studio-header">
        <div className="studio-header__inner">
          <div className="brand-mark">
            <span className="brand-mark__badge" aria-hidden="true">
              ♪
            </span>
            <div>
              <h1 className="brand-title">iPod Wrapped</h1>
              <p className="brand-subtitle">
                iPod music recap from your iTunes library
              </p>
            </div>
          </div>
          {appState.status === 'ready' && (
            <button
              type="button"
              className="header-reset-btn"
              onClick={handleReset}
            >
              Change Library
            </button>
          )}
        </div>
      </header>

      <main className="studio-main">
        <section className="guide-column" aria-label="Guide and quick controls">
          {appState.status !== 'ready' ? (
            <div className="guide-card">
              <h2 className="guide-card__title">How to Export Your iTunes Data</h2>
              <ol className="guide-steps">
                <li>
                  <strong>Sync your iPod</strong> with iTunes on your computer so your latest play counts are saved.
                </li>
                <li>
                  In iTunes, open <code>File → Library → Export Library...</code> and save it as <code>Library.xml</code>.
                </li>
                <li>
                  Select or drag your <code>Library.xml</code> (or <code>iTunes Music Library.xml</code>) file onto the iPod screen.
                </li>
              </ol>
              <p className="privacy-note">
                100% processed locally in your browser. Your music files and library data are never uploaded to any server.
              </p>
            </div>
          ) : (
            <div className="guide-card">
              <h2 className="guide-card__title">Quick Navigation</h2>
              <p className="guide-card__sub">
                Source: <strong>{appState.summary.sourceLabel}</strong>
              </p>
              <div className="chapter-list">
                {(Object.keys(TAB_TITLES) as WrappedTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`chapter-btn ${activeTab === tab ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {TAB_TITLES[tab]}
                  </button>
                ))}
              </div>
              <div className="quick-export-box">
                <button
                  type="button"
                  className="glossy-btn glossy-btn--primary"
                  onClick={() => void exportWrappedPng(appState.summary, 'story')}
                >
                  Download Story Card (PNG)
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="device-column" aria-label="Interactive iPod screen">
          <IpodDevice
            title={deviceTitle}
            activeTab={appState.status === 'ready' ? activeTab : null}
            orientation="portrait"
            onSelectTab={setActiveTab}
            onHomePress={() => {
              if (appState.status === 'ready') {
                setActiveTab('overview');
              }
            }}
          >
            {appState.status === 'empty' && (
              <div
                className={`ipod-view ipod-view--dark drop-stage ${isDragging ? 'is-dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <div className="drop-stage__icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="10" y="6" width="28" height="36" rx="4" />
                    <circle cx="24" cy="21" r="7" />
                    <circle cx="24" cy="21" r="2" />
                    <line x1="17" y1="34" x2="31" y2="34" />
                  </svg>
                </div>
                <h2 className="drop-stage__title">Load iTunes Library.xml</h2>
                <p className="drop-stage__desc">
                  Drag your XML file here or choose from your computer to view your Wrapped.
                </p>

                <input
                  ref={fileInputRef}
                  id="itunes-xml-input"
                  type="file"
                  accept=".xml,text/xml,application/xml"
                  className="sr-only"
                  onChange={handleFileInputChange}
                />
                <label htmlFor="itunes-xml-input" className="glossy-btn glossy-btn--primary">
                  Choose Library.xml
                </label>

                <button
                  type="button"
                  className="glossy-btn glossy-btn--secondary"
                  onClick={handleLoadSample}
                >
                  Try Sample Library
                </button>
              </div>
            )}

            {appState.status === 'loading' && (
              <div className="ipod-view ipod-view--dark state-stage" role="status">
                <p className="state-stage__title">Reading Library...</p>
                <p className="state-stage__desc">{appState.fileName}</p>
                <progress className="ios-progress" aria-label="Processing XML file" />
              </div>
            )}

            {appState.status === 'error' && (
              <div className="ipod-view ipod-view--dark state-stage" role="alert">
                <p className="state-stage__title">Unable to Read File</p>
                <p className="state-stage__desc">{appState.message}</p>
                <div className="state-stage__actions">
                  <button
                    type="button"
                    className="glossy-btn glossy-btn--primary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose Another File
                  </button>
                  <button
                    type="button"
                    className="glossy-btn glossy-btn--secondary"
                    onClick={handleLoadSample}
                  >
                    Try Sample Library
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xml,text/xml,application/xml"
                  className="sr-only"
                  onChange={handleFileInputChange}
                />
              </div>
            )}

            {appState.status === 'ready' && (
              <WrappedViews
                summary={appState.summary}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                onResetLibrary={handleReset}
              />
            )}
          </IpodDevice>
        </section>
      </main>

      <footer className="studio-footer">
        <p>iPod Wrapped: processed locally in your browser for iPod &amp; iTunes XML.</p>
      </footer>
    </div>
  );
}

export default App;
