import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { ParsedTrack } from '../types/itunes';
import { getMonogram, getSleevePalette } from '../utils/albumArt';
import { fetchItunesAlbumArt } from '../utils/itunesArtwork';
import { formatDuration } from '../utils/itunesParser';

interface CoverFlowStageProps {
  tracks: ParsedTrack[];
}

export function CoverFlowStage({ tracks }: CoverFlowStageProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [artMap, setArtMap] = useState<Record<string, string | null>>({});
  const dragStartX = useRef<number | null>(null);
  const didDrag = useRef(false);

  const items = tracks.slice(0, 5);
  const current = items[activeIdx] ?? items[0];

  useEffect(() => {
    let active = true;
    for (const track of items) {
      if (track.id in artMap) continue;
      void fetchItunesAlbumArt(track.artist, track.album, track.name).then((url) => {
        if (!active) return;
        setArtMap((prev) => ({ ...prev, [track.id]: url }));
      });
    }
    return () => {
      active = false;
    };
  }, [items, artMap]);

  const selectIndex = (nextIdx: number) => {
    if (didDrag.current) return;
    const clamped = Math.max(0, Math.min(items.length - 1, nextIdx));
    if (clamped !== activeIdx) {
      setIsFlipped(false);
      setActiveIdx(clamped);
    } else {
      setIsFlipped((prev) => !prev);
    }
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setActiveIdx((prev) => (prev > 0 ? prev - 1 : items.length - 1));
  };

  const handleNext = () => {
    setIsFlipped(false);
    setActiveIdx((prev) => (prev < items.length - 1 ? prev + 1 : 0));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
    didDrag.current = false;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const deltaX = e.clientX - dragStartX.current;
    if (Math.abs(deltaX) > 36) {
      didDrag.current = true;
      if (deltaX < 0) {
        setIsFlipped(false);
        setActiveIdx((prev) => (prev < items.length - 1 ? prev + 1 : prev));
      } else {
        setIsFlipped(false);
        setActiveIdx((prev) => (prev > 0 ? prev - 1 : prev));
      }
      dragStartX.current = e.clientX;
    }
  };

  const handlePointerUp = () => {
    dragStartX.current = null;
    setTimeout(() => {
      didDrag.current = false;
    }, 0);
  };

  const handleStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'Escape' && isFlipped) {
      e.preventDefault();
      setIsFlipped(false);
    }
  };

  if (!current) {
    return (
      <div className="cf-empty">
        <p>Belum ada lagu dengan play count untuk ditampilkan di Cover Flow.</p>
      </div>
    );
  }

  return (
    <div className="cf-portrait-wrap">
      <div
        className="cf-stage cf-stage--portrait"
        tabIndex={0}
        onKeyDown={handleStageKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label="Cover Flow 3D lagu teratas. Geser kiri atau kanan untuk berpindah album."
      >
        <div className="cf-carousel cf-carousel--portrait" role="listbox" aria-label="Album Cover Flow">
          {items.map((track, idx) => {
            const offset = idx - activeIdx;
            const abs = Math.abs(offset);
            if (abs > 3) return null;

            const pal = getSleevePalette(`${track.album}-${track.artist}`);
            const monogram = getMonogram(track.album);
            const artUrl = artMap[track.id] ?? null;
            const isCenter = offset === 0;

            const translateX =
              offset === 0 ? 0 : Math.sign(offset) * (88 + (abs - 1) * 34);
            const translateZ = offset === 0 ? 40 : -32 - abs * 20;
            const rotateY = offset === 0 ? 0 : offset < 0 ? 55 : -55;
            const zIndex = 20 - abs;

            return (
              <div
                key={track.id}
                className={`cf-slot cf-slot--portrait ${isCenter ? 'is-center' : ''}`}
                style={{
                  zIndex,
                  transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg)`,
                }}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={isCenter}
                  aria-label={`#${idx + 1} ${track.name} oleh ${track.artist}`}
                  className={`cf-card ${isCenter && isFlipped ? 'is-flipped' : ''}`}
                  onClick={() => selectIndex(idx)}
                >
                  {/* Front Album Cover */}
                  <span
                    className="cf-card__face cf-card__front"
                    style={{
                      background: `linear-gradient(145deg, ${pal.bg1} 0%, ${pal.bg2} 100%)`,
                      borderColor: isCenter ? pal.accent : 'rgba(255,255,255,0.22)',
                    }}
                  >
                    {artUrl ? (
                      <img
                        src={artUrl}
                        alt={`Sampul album ${track.album} oleh ${track.artist}`}
                        width={132}
                        height={132}
                        className="cf-cover-img"
                        draggable={false}
                      />
                    ) : (
                      <>
                        <span className="cf-vinyl-ring" aria-hidden="true" />
                        <span className="cf-monogram" style={{ color: pal.label }}>
                          {monogram}
                        </span>
                        <span className="cf-cover-album">{track.album}</span>
                      </>
                    )}
                    <span className="cf-rank-tag">#{idx + 1}</span>
                    <span className="cf-gloss" aria-hidden="true" />
                  </span>

                  {/* Back Info Face */}
                  <span className="cf-card__face cf-card__back">
                    <span className="cf-back-rank">TOP #{idx + 1}</span>
                    <span className="cf-back-title">{track.name}</span>
                    <span className="cf-back-artist">{track.artist}</span>
                    <span className="cf-back-stats">
                      <span>{formatDuration(track.totalTimeMs)}</span>
                      {track.year ? <span>{track.year}</span> : null}
                    </span>
                    {track.purchased && (
                      <span className="cf-back-purchased">iTunes Purchased</span>
                    )}
                  </span>
                </button>

                {/* Glossy Black Floor Reflection */}
                <div
                  className="cf-reflection cf-reflection--portrait"
                  aria-hidden="true"
                  style={
                    artUrl
                      ? { backgroundImage: `url(${artUrl})`, backgroundSize: 'cover' }
                      : { background: `linear-gradient(145deg, ${pal.bg1} 0%, ${pal.bg2} 100%)` }
                  }
                />
              </div>
            );
          })}
        </div>

        <div className="cf-caption">
          <p className="cf-caption__artist">{current.artist}</p>
          <p className="cf-caption__title">
            #{activeIdx + 1} · {current.name}
          </p>
        </div>

        <div className="cf-controls">
          <div className="cf-controls__left">
            <button
              type="button"
              className="cf-circle-btn"
              onClick={handlePrev}
              aria-label="Lagu sebelumnya"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M15.5 5.5 9 12l6.5 6.5V5.5zM7 6h2v12H7V6z" />
              </svg>
            </button>
            <button
              type="button"
              className="cf-circle-btn"
              onClick={handleNext}
              aria-label="Lagu berikutnya"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M8.5 5.5 15 12l-6.5 6.5V5.5zM15 6h2v12h-2V6z" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className={`cf-circle-btn ${isFlipped ? 'is-active' : ''}`}
            onClick={() => setIsFlipped((prev) => !prev)}
            aria-label={isFlipped ? 'Tutup detail lagu' : 'Lihat detail lagu (i)'}
            aria-pressed={isFlipped}
          >
            <span className="cf-info-glyph" aria-hidden="true">i</span>
          </button>
        </div>
      </div>

      {/* Synced Classic iPod Tracklist underneath in Portrait */}
      <ol className="ios-tracklist" aria-label="Daftar 5 lagu teratas">
        {items.map((track, idx) => (
          <li
            key={track.id}
            className={`ios-tracklist__row ${idx === activeIdx ? 'is-active' : ''}`}
          >
            <button
              type="button"
              className="ios-tracklist__btn"
              onClick={() => {
                setIsFlipped(false);
                setActiveIdx(idx);
              }}
            >
              <span className="ios-tracklist__num">{idx + 1}</span>
              <span className="ios-tracklist__info">
                <span className="ios-tracklist__name">{track.name}</span>
                <span className="ios-tracklist__artist">
                  {track.artist} · {track.album}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
