import type {
  AlbumStat,
  ArtistStat,
  EraStat,
  GenreStat,
  ParsedTrack,
  WrappedSummary,
} from '../types/itunes';

function parsePlistValue(node: Element): unknown {
  const tag = node.tagName.toLowerCase();
  switch (tag) {
    case 'string':
      return node.textContent ?? '';
    case 'integer':
      return Number.parseInt(node.textContent ?? '0', 10);
    case 'real':
      return Number.parseFloat(node.textContent ?? '0');
    case 'true':
      return true;
    case 'false':
      return false;
    case 'date': {
      const text = node.textContent?.trim();
      if (!text) return null;
      const d = new Date(text);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    case 'dict': {
      const obj: Record<string, unknown> = {};
      const children = Array.from(node.children);
      for (let i = 0; i < children.length; i += 2) {
        const keyEl = children[i];
        const valEl = children[i + 1];
        if (!keyEl || !valEl || keyEl.tagName.toLowerCase() !== 'key') continue;
        const key = keyEl.textContent ?? '';
        obj[key] = parsePlistValue(valEl);
      }
      return obj;
    }
    case 'array':
      return Array.from(node.children).map(parsePlistValue);
    default:
      return node.textContent ?? null;
  }
}

export function parseItunesXml(
  xmlText: string,
  sourceLabel: string,
  isSample = false
): WrappedSummary {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error(
      'File tidak bisa dibaca sebagai XML yang valid. Pastikan file berasal dari iTunes (File → Library → Export Library...).'
    );
  }

  const plist = doc.querySelector('plist');
  if (!plist) {
    throw new Error(
      'Format plist iTunes tidak ditemukan. Pastikan kamu memilih iTunes Music Library.xml atau Library.xml.'
    );
  }

  const rootDict = Array.from(plist.children).find(
    (el) => el.tagName.toLowerCase() === 'dict'
  );
  if (!rootDict) {
    throw new Error('Struktur root <dict> pada XML iTunes tidak ditemukan.');
  }

  // Extract only top-level keys we need to stay fast on large libraries
  let tracksDictEl: Element | null = null;
  let libraryPersistentId: string | null = null;
  const rootChildren = Array.from(rootDict.children);
  for (let i = 0; i < rootChildren.length; i += 2) {
    const keyEl = rootChildren[i];
    const valEl = rootChildren[i + 1];
    if (!keyEl || !valEl || keyEl.tagName.toLowerCase() !== 'key') continue;
    const key = keyEl.textContent?.trim();
    if (key === 'Tracks' && valEl.tagName.toLowerCase() === 'dict') {
      tracksDictEl = valEl;
    } else if (key === 'Library Persistent ID') {
      libraryPersistentId = valEl.textContent?.trim() ?? null;
    }
  }

  if (!tracksDictEl) {
    throw new Error('Bagian <key>Tracks</key> tidak ditemukan di file XML ini.');
  }

  const tracks: ParsedTrack[] = [];
  const trackChildren = Array.from(tracksDictEl.children);

  for (let i = 0; i < trackChildren.length; i += 2) {
    const keyEl = trackChildren[i];
    const valEl = trackChildren[i + 1];
    if (!keyEl || !valEl || valEl.tagName.toLowerCase() !== 'dict') continue;

    const raw = parsePlistValue(valEl) as Record<string, unknown>;

    // Skip non-music entries (podcasts, movies, TV shows, audiobooks, voice memos)
    if (
      raw['Podcast'] === true ||
      raw['Movie'] === true ||
      raw['TV Show'] === true ||
      raw['Audiobook'] === true
    ) {
      continue;
    }

    const kind = typeof raw['Kind'] === 'string' ? raw['Kind'] : '';
    const genre =
      typeof raw['Genre'] === 'string' && raw['Genre'].trim()
        ? raw['Genre'].trim()
        : 'Uncategorized';

    if (genre.toLowerCase() === 'voice memos' || genre.toLowerCase() === 'podcast') {
      continue;
    }

    const name =
      typeof raw['Name'] === 'string' && raw['Name'].trim()
        ? raw['Name'].trim()
        : 'Untitled Track';
    const artist =
      typeof raw['Artist'] === 'string' && raw['Artist'].trim()
        ? raw['Artist'].trim()
        : 'Unknown Artist';
    const albumArtist =
      typeof raw['Album Artist'] === 'string' && raw['Album Artist'].trim()
        ? raw['Album Artist'].trim()
        : artist;
    const album =
      typeof raw['Album'] === 'string' && raw['Album'].trim()
        ? raw['Album'].trim()
        : 'Single / Unknown Album';

    const totalTimeMs =
      typeof raw['Total Time'] === 'number' ? Math.max(0, raw['Total Time']) : 0;
    const playCount =
      typeof raw['Play Count'] === 'number' ? Math.max(0, raw['Play Count']) : 0;
    const skipCount =
      typeof raw['Skip Count'] === 'number' ? Math.max(0, raw['Skip Count']) : 0;
    const rating = typeof raw['Rating'] === 'number' ? raw['Rating'] : 0;
    const year = typeof raw['Year'] === 'number' ? raw['Year'] : null;
    const dateAdded = raw['Date Added'] instanceof Date ? raw['Date Added'] : null;
    const playDateUtc =
      raw['Play Date UTC'] instanceof Date ? raw['Play Date UTC'] : null;
    const purchased =
      raw['Purchased'] === true || kind.toLowerCase().includes('purchased');

    tracks.push({
      id: String(raw['Track ID'] ?? keyEl.textContent ?? i),
      name,
      artist,
      albumArtist,
      album,
      genre,
      totalTimeMs,
      year,
      dateAdded,
      playCount,
      playDateUtc,
      skipCount,
      rating,
      purchased,
      kind,
    });
  }

  if (tracks.length === 0) {
    throw new Error('Tidak ada lagu musik yang ditemukan di dalam library XML ini.');
  }

  return buildWrappedSummary(tracks, sourceLabel, isSample, libraryPersistentId);
}

export function buildWrappedSummary(
  tracks: ParsedTrack[],
  sourceLabel: string,
  isSample: boolean,
  libraryPersistentId: string | null
): WrappedSummary {
  const playedTracks = tracks.filter((t) => t.playCount > 0);
  const totalPlays = playedTracks.reduce((acc, t) => acc + t.playCount, 0);
  const totalMs = playedTracks.reduce(
    (acc, t) => acc + t.playCount * t.totalTimeMs,
    0
  );
  const totalMinutes = Math.round(totalMs / 60000);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  const purchasedTracks = tracks.filter((t) => t.purchased);
  const purchasedPlays = purchasedTracks.reduce((acc, t) => acc + t.playCount, 0);

  const topSongs = [...playedTracks]
    .sort((a, b) => {
      if (b.playCount !== a.playCount) return b.playCount - a.playCount;
      return b.playCount * b.totalTimeMs - a.playCount * a.totalTimeMs;
    })
    .slice(0, 10);

  // Aggregate Artists
  const artistMap = new Map<
    string,
    { playCount: number; totalMs: number; trackCount: number; topSong: string; topSongPlays: number }
  >();
  for (const t of playedTracks) {
    const key = t.artist;
    const cur = artistMap.get(key) ?? {
      playCount: 0,
      totalMs: 0,
      trackCount: 0,
      topSong: t.name,
      topSongPlays: -1,
    };
    cur.playCount += t.playCount;
    cur.totalMs += t.playCount * t.totalTimeMs;
    cur.trackCount += 1;
    if (t.playCount > cur.topSongPlays) {
      cur.topSong = t.name;
      cur.topSongPlays = t.playCount;
    }
    artistMap.set(key, cur);
  }

  const topArtists: ArtistStat[] = Array.from(artistMap.entries())
    .map(([name, s]) => ({
      name,
      playCount: s.playCount,
      totalMinutes: Math.round(s.totalMs / 60000),
      trackCount: s.trackCount,
      topSong: s.topSong,
    }))
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 8);

  // Aggregate Albums
  const albumMap = new Map<
    string,
    { album: string; artist: string; playCount: number; trackCount: number; year: number | null }
  >();
  for (const t of playedTracks) {
    const key = `${t.album}__${t.albumArtist}`;
    const cur = albumMap.get(key) ?? {
      album: t.album,
      artist: t.albumArtist,
      playCount: 0,
      trackCount: 0,
      year: t.year,
    };
    cur.playCount += t.playCount;
    cur.trackCount += 1;
    if (!cur.year && t.year) cur.year = t.year;
    albumMap.set(key, cur);
  }

  const topAlbums: AlbumStat[] = Array.from(albumMap.values())
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 8);

  // Aggregate Genres
  const genreMap = new Map<string, number>();
  for (const t of playedTracks) {
    genreMap.set(t.genre, (genreMap.get(t.genre) ?? 0) + t.playCount);
  }
  const topGenres: GenreStat[] = Array.from(genreMap.entries())
    .map(([genre, playCount]) => ({
      genre,
      playCount,
      percentage: totalPlays > 0 ? Math.round((playCount / totalPlays) * 100) : 0,
    }))
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 6);

  // Aggregate Eras (by release year)
  const eraMap = new Map<string, number>();
  let eraTotalPlays = 0;
  for (const t of playedTracks) {
    if (!t.year || t.year < 1920 || t.year > 2035) continue;
    const decade = Math.floor(t.year / 10) * 10;
    const label = `${decade}s`;
    eraMap.set(label, (eraMap.get(label) ?? 0) + t.playCount);
    eraTotalPlays += t.playCount;
  }
  const eraBreakdown: EraStat[] = Array.from(eraMap.entries())
    .map(([era, playCount]) => ({
      era,
      playCount,
      percentage: eraTotalPlays > 0 ? Math.round((playCount / eraTotalPlays) * 100) : 0,
    }))
    .sort((a, b) => b.playCount - a.playCount);

  const mostSkipped =
    [...tracks]
      .filter((t) => t.skipCount > 0)
      .sort((a, b) => b.skipCount - a.skipCount)[0] ?? null;

  const oldestGem =
    [...playedTracks]
      .filter((t) => t.year !== null && t.year >= 1920)
      .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))[0] ?? null;

  const recentlyPlayed =
    [...playedTracks]
      .filter((t) => t.playDateUtc !== null)
      .sort(
        (a, b) =>
          (b.playDateUtc?.getTime() ?? 0) - (a.playDateUtc?.getTime() ?? 0)
      )[0] ?? null;

  return {
    sourceLabel,
    isSample,
    libraryPersistentId,
    totalTracks: tracks.length,
    playedTracksCount: playedTracks.length,
    totalPlays,
    totalMinutes,
    totalHours,
    purchasedCount: purchasedTracks.length,
    purchasedPlays,
    topSongs,
    topArtists,
    topAlbums,
    topGenres,
    eraBreakdown,
    mostSkipped,
    oldestGem,
    recentlyPlayed,
    peakEra: eraBreakdown[0] ?? null,
  };
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}
