export interface SleevePalette {
  bg1: string;
  bg2: string;
  accent: string;
  label: string;
}

const SLEEVE_PALETTES: SleevePalette[] = [
  { bg1: '#1c2b4a', bg2: '#0f172a', accent: '#3b82f6', label: '#dbeafe' },
  { bg1: '#3b1d2a', bg2: '#1a0d13', accent: '#e11d48', label: '#ffe4e6' },
  { bg1: '#1d352d', bg2: '#0d1b17', accent: '#10b981', label: '#d1fae5' },
  { bg1: '#3d2c14', bg2: '#1d1408', accent: '#f59e0b', label: '#fef3c7' },
  { bg1: '#2d243b', bg2: '#15111d', accent: '#8b5cf6', label: '#ede9fe' },
  { bg1: '#2b303a', bg2: '#12151a', accent: '#94a3b8', label: '#f1f5f9' },
];

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getSleevePalette(seed: string): SleevePalette {
  const idx = hashString(seed) % SLEEVE_PALETTES.length;
  return SLEEVE_PALETTES[idx];
}

export function getMonogram(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '♪';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
