import { useEffect, useState } from 'react';
import { getMonogram, getSleevePalette } from '../utils/albumArt';
import { fetchItunesAlbumArt } from '../utils/itunesArtwork';

interface AlbumSleeveProps {
  album: string;
  artist: string;
  trackName?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function AlbumSleeve({
  album,
  artist,
  trackName,
  size = 'md',
}: AlbumSleeveProps) {
  const pal = getSleevePalette(`${album}-${artist}`);
  const monogram = getMonogram(album);
  const [artUrl, setArtUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgFailed = failedUrl !== null && failedUrl === artUrl;

  useEffect(() => {
    let active = true;
    void fetchItunesAlbumArt(artist, album, trackName).then((url) => {
      if (active) setArtUrl(url);
    });
    return () => {
      active = false;
    };
  }, [artist, album, trackName]);

  const dim = size === 'sm' ? 44 : size === 'lg' ? 96 : 72;

  return (
    <div
      className={`album-sleeve album-sleeve--${size}`}
      style={{
        background: `linear-gradient(145deg, ${pal.bg1} 0%, ${pal.bg2} 100%)`,
        borderColor: pal.accent,
      }}
      aria-hidden="true"
    >
      {artUrl && !imgFailed ? (
        <img
          src={artUrl}
          alt=""
          width={dim}
          height={dim}
          className="album-sleeve__img"
          onError={() => setFailedUrl(artUrl)}
        />
      ) : (
        <>
          <div className="album-sleeve__groove" />
          <span className="album-sleeve__monogram" style={{ color: pal.label }}>
            {monogram}
          </span>
        </>
      )}
      <span className="album-sleeve__gloss" />
    </div>
  );
}
