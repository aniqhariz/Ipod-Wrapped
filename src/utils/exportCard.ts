import type { WrappedSummary } from '../types/itunes';
import { getMonogram, getSleevePalette } from './albumArt';
import { fetchItunesAlbumArt } from './itunesArtwork';

export type ExportFormat = 'story' | 'square';
export type ExportTheme = 'ipod' | 'archival';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}...`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}...`;
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function resolveTopArt(summary: WrappedSummary): Promise<HTMLImageElement | null> {
  const topSong = summary.topSongs[0];
  if (!topSong) return null;
  const url = await fetchItunesAlbumArt(topSong.artist, topSong.album, topSong.name);
  if (!url) return null;
  return loadCorsImage(url);
}

export async function renderWrappedCardDataUrl(
  summary: WrappedSummary,
  format: ExportFormat,
  theme: ExportTheme = 'ipod'
): Promise<string> {
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const topArtImg = await resolveTopArt(summary);

  if (theme === 'archival') {
    return renderArchivalCard(ctx, width, height, summary, format, topArtImg, canvas);
  }

  return renderIpodCard(ctx, width, height, summary, format, topArtImg, canvas);
}

function drawCoverArtBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
  album: string,
  artist: string,
  artImg: HTMLImageElement | null
) {
  const pal = getSleevePalette(`${album}-${artist}`);
  ctx.save();
  roundRect(ctx, x, y, size, size, radius);
  ctx.clip();

  if (artImg) {
    ctx.drawImage(artImg, x, y, size, size);
  } else {
    const artGrad = ctx.createLinearGradient(x, y, x + size, y + size);
    artGrad.addColorStop(0, pal.bg1);
    artGrad.addColorStop(1, pal.bg2);
    ctx.fillStyle = artGrad;
    ctx.fillRect(x, y, size, size);

    ctx.fillStyle = pal.label;
    ctx.font = `800 ${Math.round(size * 0.28)}px "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getMonogram(album), x + size / 2, y + size / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function renderIpodCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  summary: WrappedSummary,
  format: ExportFormat,
  topArtImg: HTMLImageElement | null,
  canvas: HTMLCanvasElement
): string {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#181e29');
  bgGrad.addColorStop(1, '#0b0d12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const pad = 28;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  ctx.strokeStyle = '#9aa2b0';
  ctx.lineWidth = 6;
  roundRect(ctx, pad, pad, cardW, cardH, 36);
  ctx.stroke();

  ctx.save();
  roundRect(ctx, pad, pad, cardW, cardH, 36);
  ctx.clip();

  const barH = format === 'story' ? 116 : 92;
  const barGrad = ctx.createLinearGradient(pad, pad, pad, pad + barH);
  barGrad.addColorStop(0, '#4b5565');
  barGrad.addColorStop(0.49, '#262d39');
  barGrad.addColorStop(0.5, '#191e27');
  barGrad.addColorStop(1, '#11151c');
  ctx.fillStyle = barGrad;
  ctx.fillRect(pad, pad, cardW, barH);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px "Helvetica Neue", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('iPod Wrapped', pad + 44, pad + barH / 2);

  ctx.fillStyle = summary.isSample ? '#93c5fd' : '#cbd5e1';
  ctx.font = '700 26px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    summary.isSample ? 'SAMPLE DATA' : 'iPod',
    pad + cardW - 44,
    pad + barH / 2
  );
  ctx.textAlign = 'left';

  const innerX = pad + 48;
  const innerW = cardW - 96;
  let y = pad + barH + (format === 'story' ? 56 : 34);

  // Hero Cover + #1 Track
  const topSong = summary.topSongs[0];
  if (topSong) {
    if (format === 'story') {
      const artSize = 420;
      const artX = (width - artSize) / 2;
      drawCoverArtBox(
        ctx,
        artX,
        y,
        artSize,
        20,
        topSong.album,
        topSong.artist,
        topArtImg
      );
      y += artSize + 44;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#60a5fa';
      ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('#1 TOP SONG', width / 2, y);
      y += 48;

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 48px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, topSong.name, innerW), width / 2, y);
      y += 46;

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 32px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, topSong.artist, innerW), width / 2, y);
      ctx.textAlign = 'left';
      y += 64;
    } else {
      const artSize = 220;
      drawCoverArtBox(
        ctx,
        innerX,
        y,
        artSize,
        16,
        topSong.album,
        topSong.artist,
        topArtImg
      );

      const tx = innerX + artSize + 34;
      const maxTW = innerX + innerW - tx;

      ctx.fillStyle = '#60a5fa';
      ctx.font = '800 22px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('#1 TOP SONG', tx, y + 34);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 44px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, topSong.name, maxTW), tx, y + 92);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 30px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, topSong.artist, maxTW), tx, y + 144);

      y += artSize + 36;
    }
  }

  // Total Listening Time (single clean box)
  const statBoxH = format === 'story' ? 148 : 112;
  ctx.fillStyle = '#18202e';
  roundRect(ctx, innerX, y, innerW, statBoxH, 20);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  roundRect(ctx, innerX, y, innerW, statBoxH, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#93c5fd';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TOTAL LISTENING TIME', width / 2, y + (format === 'story' ? 42 : 32));

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${format === 'story' ? 58 : 46}px "Helvetica Neue", Arial, sans-serif`;
  ctx.fillText(
    `${summary.totalMinutes.toLocaleString()} menit`,
    width / 2,
    y + (format === 'story' ? 104 : 78)
  );
  ctx.textAlign = 'left';
  y += statBoxH + (format === 'story' ? 52 : 34);

  // Two clean columns: Top 5 Artists & Top 5 Songs (no play counts)
  const colW = (innerW - 48) / 2;
  ctx.fillStyle = '#93c5fd';
  ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TOP ARTISTS', innerX, y);
  ctx.fillText('TOP SONGS', innerX + colW + 48, y);
  y += 48;

  const rowGap = format === 'story' ? 76 : 56;
  for (let i = 0; i < 5; i += 1) {
    const rowY = y + i * rowGap;
    const artist = summary.topArtists[i];
    if (artist) {
      ctx.fillStyle = '#60a5fa';
      ctx.font = '800 28px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(`${i + 1}.`, innerX, rowY);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 30px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, artist.name, colW - 44), innerX + 42, rowY);
    }

    const song = summary.topSongs[i];
    if (song) {
      const rx = innerX + colW + 48;
      ctx.fillStyle = '#60a5fa';
      ctx.font = '800 28px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(`${i + 1}.`, rx, rowY);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 30px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, song.name, colW - 44), rx + 42, rowY);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 20px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, song.artist, colW - 44), rx + 42, rowY + 28);
    }
  }

  // Top 5 Genres section
  const genreY = y + 5 * rowGap + (format === 'story' ? 28 : 14);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TOP GENRES', innerX, genreY);

  const genreText = summary.topGenres
    .slice(0, 5)
    .map((g, idx) => `${idx + 1}. ${g.genre}`)
    .join('   ·   ');
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(truncateText(ctx, genreText, innerW), innerX, genreY + 42);

  ctx.restore();
  return canvas.toDataURL('image/png');
}

function renderArchivalCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  summary: WrappedSummary,
  format: ExportFormat,
  topArtImg: HTMLImageElement | null,
  canvas: HTMLCanvasElement
): string {
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(0, 0, width, height);

  const margin = 32;
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 5;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

  const headerH = 104;
  ctx.fillStyle = '#18181b';
  ctx.fillRect(margin, margin, width - margin * 2, headerH);

  ctx.fillStyle = '#f2efe9';
  ctx.font = '800 38px "Helvetica Neue", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('IPOD WRAPPED', margin + 40, margin + headerH / 2);

  ctx.textAlign = 'right';
  ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(
    summary.isSample ? 'SAMPLE DATA' : 'IPOD',
    width - margin - 40,
    margin + headerH / 2
  );
  ctx.textAlign = 'left';

  const innerX = margin + 44;
  const innerW = width - margin * 2 - 88;
  let y = margin + headerH + (format === 'story' ? 56 : 36);

  const topSong = summary.topSongs[0];
  if (topSong) {
    const artSize = format === 'story' ? 360 : 220;
    drawCoverArtBox(
      ctx,
      innerX,
      y,
      artSize,
      8,
      topSong.album,
      topSong.artist,
      topArtImg
    );

    const metaX = innerX + artSize + 36;
    const maxW = innerX + innerW - metaX;

    ctx.fillStyle = '#1d4ed8';
    ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('SIDE A / #1 TOP SONG', metaX, y + 36);

    ctx.fillStyle = '#18181b';
    ctx.font = `800 ${format === 'story' ? 52 : 44}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(truncateText(ctx, topSong.name, maxW), metaX, y + 102);

    ctx.fillStyle = '#3f3f46';
    ctx.font = '700 32px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(truncateText(ctx, topSong.artist, maxW), metaX, y + 158);

    y += artSize + (format === 'story' ? 48 : 34);
  }

  ctx.strokeStyle = '#d4d0c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(innerX, y);
  ctx.lineTo(innerX + innerW, y);
  ctx.stroke();
  y += 44;

  // Single clean total minutes row
  ctx.fillStyle = '#52525b';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TOTAL LISTENING TIME', innerX, y);
  y += 54;

  ctx.fillStyle = '#18181b';
  ctx.font = '800 64px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(`${summary.totalMinutes.toLocaleString()} menit`, innerX, y);
  y += 62;

  ctx.strokeStyle = '#d4d0c7';
  ctx.beginPath();
  ctx.moveTo(innerX, y);
  ctx.lineTo(innerX + innerW, y);
  ctx.stroke();
  y += 50;

  const colW = (innerW - 48) / 2;
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TOP ARTISTS', innerX, y);
  ctx.fillText('TOP SONGS', innerX + colW + 48, y);
  y += 48;

  const gap = format === 'story' ? 80 : 58;
  for (let i = 0; i < 5; i += 1) {
    const rowY = y + i * gap;
    const artist = summary.topArtists[i];
    if (artist) {
      ctx.fillStyle = '#18181b';
      ctx.font = '700 30px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(
        truncateText(ctx, `${i + 1}. ${artist.name}`, colW),
        innerX,
        rowY
      );
    }

    const song = summary.topSongs[i];
    if (song) {
      const rx = innerX + colW + 48;
      ctx.fillStyle = '#18181b';
      ctx.font = '700 30px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(
        truncateText(ctx, `${i + 1}. ${song.name}`, colW),
        rx,
        rowY
      );
      ctx.fillStyle = '#52525b';
      ctx.font = '500 20px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, song.artist, colW - 34), rx + 34, rowY + 28);
    }
  }

  // Top 5 Genres footer
  const genreY = y + 5 * gap + (format === 'story' ? 32 : 16);
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TOP GENRES', innerX, genreY);

  const genreText = summary.topGenres
    .slice(0, 5)
    .map((g, idx) => `${idx + 1}. ${g.genre}`)
    .join('   ·   ');
  ctx.fillStyle = '#18181b';
  ctx.font = '600 24px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(truncateText(ctx, genreText, innerW), innerX, genreY + 42);

  return canvas.toDataURL('image/png');
}

export async function exportWrappedPng(
  summary: WrappedSummary,
  format: ExportFormat,
  theme: ExportTheme = 'ipod'
): Promise<void> {
  const dataUrl = await renderWrappedCardDataUrl(summary, format, theme);
  if (!dataUrl) return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `ipod-wrapped-${theme}-${format}.png`;
  a.click();
}
