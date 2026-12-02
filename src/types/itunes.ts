export interface ParsedTrack {
  id: string;
  name: string;
  artist: string;
  albumArtist: string;
  album: string;
  genre: string;
  totalTimeMs: number;
  year: number | null;
  dateAdded: Date | null;
  playCount: number;
  playDateUtc: Date | null;
  skipCount: number;
  rating: number; // 0-100 (20 per star)
  purchased: boolean;
  kind: string;
}

export interface ArtistStat {
  name: string;
  playCount: number;
  totalMinutes: number;
  trackCount: number;
  topSong: string;
}

export interface AlbumStat {
  album: string;
  artist: string;
  playCount: number;
  trackCount: number;
  year: number | null;
}

export interface GenreStat {
  genre: string;
  playCount: number;
  percentage: number;
}

export interface EraStat {
  era: string;
  playCount: number;
  percentage: number;
}

export interface WrappedSummary {
  sourceLabel: string;
  isSample: boolean;
  libraryPersistentId: string | null;
  totalTracks: number;
  playedTracksCount: number;
  totalPlays: number;
  totalMinutes: number;
  totalHours: number;
  purchasedCount: number;
  purchasedPlays: number;
  topSongs: ParsedTrack[];
  topArtists: ArtistStat[];
  topAlbums: AlbumStat[];
  topGenres: GenreStat[];
  eraBreakdown: EraStat[];
  mostSkipped: ParsedTrack | null;
  oldestGem: ParsedTrack | null;
  recentlyPlayed: ParsedTrack | null;
  peakEra: EraStat | null;
}
