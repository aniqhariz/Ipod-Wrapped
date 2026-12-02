const artworkCache = new Map<string, string | null>();

export async function fetchItunesAlbumArt(
  artist: string,
  album: string,
  trackName?: string
): Promise<string | null> {
  const key = `${artist}__${album}`.toLowerCase();
  if (artworkCache.has(key)) {
    return artworkCache.get(key) ?? null;
  }

  const queryTerm =
    album && album !== 'Single / Unknown Album'
      ? `${artist} ${album}`
      : `${artist} ${trackName ?? ''}`.trim();

  if (!queryTerm) {
    artworkCache.set(key, null);
    return null;
  }

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      queryTerm
    )}&media=music&entity=album&limit=1`;
    const res = await fetch(url);
    if (!res.ok) {
      artworkCache.set(key, null);
      return null;
    }
    const data = (await res.json()) as {
      results?: Array<{ artworkUrl100?: string }>;
    };
    const rawUrl = data.results?.[0]?.artworkUrl100;
    if (!rawUrl) {
      artworkCache.set(key, null);
      return null;
    }
    // Upgrade 100x100 thumbnail to crisp 400x400 cover art
    const hiRes = rawUrl.replace(/100x100bb\./, '400x400bb.');
    artworkCache.set(key, hiRes);
    return hiRes;
  } catch {
    artworkCache.set(key, null);
    return null;
  }
}
