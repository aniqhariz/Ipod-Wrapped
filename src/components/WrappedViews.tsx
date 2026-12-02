import { useEffect, useRef, useState } from 'react';
import type { WrappedSummary } from '../types/itunes';
import { formatDuration } from '../utils/itunesParser';
import {
  exportWrappedPng,
  renderWrappedCardDataUrl,
  type ExportFormat,
  type ExportTheme,
} from '../utils/exportCard';
import { AlbumSleeve } from './AlbumSleeve';
import { CoverFlowStage } from './CoverFlowStage';

export type WrappedTab = 'overview' | 'songs' | 'artists' | 'export';

interface WrappedViewsProps {
  summary: WrappedSummary;
  activeTab: WrappedTab;
  onSelectTab: (tab: WrappedTab) => void;
  onResetLibrary: () => void;
}

export function WrappedViews({
  summary,
  activeTab,
  onSelectTab,
  onResetLibrary,
}: WrappedViewsProps) {
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportTheme, setExportTheme] = useState<ExportTheme>('ipod');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('story');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const previewDialogRef = useRef<HTMLDialogElement>(null);

  const topSong = summary.topSongs[0] ?? null;

  useEffect(() => {
    if (activeTab !== 'export') return;
    let active = true;
    void renderWrappedCardDataUrl(summary, exportFormat, exportTheme).then((url) => {
      if (active) setPreviewUrl(url);
    });
    return () => {
      active = false;
    };
  }, [activeTab, summary, exportFormat, exportTheme]);

  const handleExport = async () => {
    await exportWrappedPng(summary, exportFormat, exportTheme);
    setExportStatus(
      `Kartu ${exportTheme === 'archival' ? 'Liner Notes' : 'iPod'} (${
        exportFormat === 'story' ? '1080x1920' : '1080x1080'
      }) berhasil diunduh.`
    );
  };

  if (activeTab === 'overview') {
    return (
      <div className="ipod-view ipod-view--dark" role="tabpanel" aria-labelledby="tab-overview">
        {summary.isSample && (
          <div className="sample-banner" role="status">
            <span>SAMPLE DATA</span>
            <span>Contoh library 2008-2012. Muat Library.xml kamu untuk data asli.</span>
          </div>
        )}

        <section className="hero-stat-card" aria-label="Ringkasan waktu dengar">
          <p className="eyebrow-label">TOTAL LISTENING TIME</p>
          <p className="hero-stat-value">{summary.totalMinutes.toLocaleString()} menit</p>
          <p className="hero-stat-sub">Setara {summary.totalHours} jam mendengarkan musik</p>
        </section>

        {topSong && (
          <section className="now-playing-card" aria-label="Lagu nomor satu">
            <div className="now-playing-card__head">
              <span className="eyebrow-label">#1 TOP SONG</span>
              <button
                type="button"
                className="inline-link-btn"
                onClick={() => onSelectTab('songs')}
              >
                Lihat Top 5
              </button>
            </div>
            <div className="now-playing-card__body">
              <AlbumSleeve
                album={topSong.album}
                artist={topSong.artist}
                trackName={topSong.name}
                size="md"
              />
              <div className="now-playing-card__meta">
                <h2 className="track-title">{topSong.name}</h2>
                <p className="track-artist">{topSong.artist}</p>
                <p className="track-album">{topSong.album}</p>
                <div className="scrubber-row" aria-hidden="true">
                  <span className="scrubber-time">0:00</span>
                  <div className="scrubber-track">
                    <div className="scrubber-fill" />
                    <div className="scrubber-knob" />
                  </div>
                  <span className="scrubber-time">{formatDuration(topSong.totalTimeMs)}</span>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="insights-grid" aria-label="Sorotan teratas">
          {summary.topArtists[0] && (
            <div className="insight-tile">
              <span className="insight-tile__label">#1 ARTIST</span>
              <strong className="insight-tile__title">{summary.topArtists[0].name}</strong>
            </div>
          )}
          {summary.topGenres[0] && (
            <div className="insight-tile">
              <span className="insight-tile__label">#1 GENRE</span>
              <strong className="insight-tile__title">{summary.topGenres[0].genre}</strong>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (activeTab === 'songs') {
    return (
      <div className="ipod-view ipod-view--coverflow-portrait" role="tabpanel" aria-labelledby="tab-songs">
        <CoverFlowStage tracks={summary.topSongs} />
      </div>
    );
  }

  if (activeTab === 'artists') {
    return (
      <div className="ipod-view ipod-view--light" role="tabpanel" aria-labelledby="tab-artists">
        <div className="ios-section-group">
          <h2 className="ios-group-header">TOP 5 ARTISTS</h2>
          <ol className="ios-grouped-list">
            {summary.topArtists.slice(0, 5).map((artist, idx) => (
              <li key={artist.name} className="ios-grouped-item genre-row">
                <span className="genre-row__name">
                  {idx + 1}. {artist.name}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="ios-section-group">
          <h2 className="ios-group-header">TOP 5 GENRES</h2>
          <ol className="ios-grouped-list">
            {summary.topGenres.slice(0, 5).map((g, idx) => (
              <li key={g.genre} className="ios-grouped-item genre-row">
                <span className="genre-row__name">
                  {idx + 1}. {g.genre}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  // Export tab
  return (
    <div className="ipod-view ipod-view--dark" role="tabpanel" aria-labelledby="tab-export">
      <div className="export-panel">
        <h2 className="export-panel__title">Simpan Kartu Wrapped</h2>

        <div className="segmented-group" role="group" aria-label="Pilih gaya kartu">
          <button
            type="button"
            className={`segmented-btn ${exportTheme === 'ipod' ? 'is-active' : ''}`}
            onClick={() => setExportTheme('ipod')}
            aria-pressed={exportTheme === 'ipod'}
          >
            iPod
          </button>
          <button
            type="button"
            className={`segmented-btn ${exportTheme === 'archival' ? 'is-active' : ''}`}
            onClick={() => setExportTheme('archival')}
            aria-pressed={exportTheme === 'archival'}
          >
            Liner Notes
          </button>
        </div>

        <div className="segmented-group" role="group" aria-label="Pilih ukuran kartu">
          <button
            type="button"
            className={`segmented-btn ${exportFormat === 'story' ? 'is-active' : ''}`}
            onClick={() => setExportFormat('story')}
            aria-pressed={exportFormat === 'story'}
          >
            Story 9:16
          </button>
          <button
            type="button"
            className={`segmented-btn ${exportFormat === 'square' ? 'is-active' : ''}`}
            onClick={() => setExportFormat('square')}
            aria-pressed={exportFormat === 'square'}
          >
            Square 1:1
          </button>
        </div>

        {previewUrl && (
          <div className="export-preview-box">
            <img
              src={previewUrl}
              alt="Preview kartu iPod Wrapped"
              width={exportFormat === 'story' ? 270 : 300}
              height={exportFormat === 'story' ? 480 : 300}
              className="export-preview-img"
            />
            <button
              type="button"
              className="glossy-btn glossy-btn--secondary"
              onClick={() => previewDialogRef.current?.showModal()}
            >
              Perbesar Preview
            </button>
          </div>
        )}

        <dialog
          ref={previewDialogRef}
          className="preview-dialog"
          aria-labelledby="preview-dialog-title"
          onClick={(e) => {
            if (e.target === previewDialogRef.current) {
              previewDialogRef.current.close();
            }
          }}
        >
          <div className="preview-dialog__inner">
            <div className="preview-dialog__head">
              <h3 id="preview-dialog-title" className="preview-dialog__title">
                Preview Kartu ({exportFormat === 'story' ? '1080x1920' : '1080x1080'})
              </h3>
              <button
                type="button"
                className="header-reset-btn"
                onClick={() => previewDialogRef.current?.close()}
              >
                Tutup
              </button>
            </div>
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview penuh kartu iPod Wrapped"
                width={1080}
                height={exportFormat === 'story' ? 1920 : 1080}
                className="preview-dialog__img"
              />
            )}
          </div>
        </dialog>

        <div className="export-actions">
          <button
            type="button"
            className="glossy-btn glossy-btn--primary"
            onClick={() => void handleExport()}
          >
            Download Kartu (PNG)
          </button>
        </div>

        {exportStatus && (
          <p className="export-status" role="status">
            {exportStatus}
          </p>
        )}

        <hr className="ios-divider" />

        <div className="library-source-box">
          <p className="library-source-box__label">SUMBER DATA AKTIF</p>
          <p className="library-source-box__name">{summary.sourceLabel}</p>
          <p className="library-source-box__meta">
            {summary.totalTracks.toLocaleString()} total lagu terdeteksi
          </p>
          <button
            type="button"
            className="glossy-btn glossy-btn--ghost"
            onClick={onResetLibrary}
          >
            Ganti / Muat File XML Lain
          </button>
        </div>
      </div>
    </div>
  );
}
