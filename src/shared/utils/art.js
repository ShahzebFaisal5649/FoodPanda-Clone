// Original, self-contained SVG artwork so the app needs no third-party images.
const PALETTES = [
  ['#0f766e', '#99f6e4'], ['#b45309', '#fde68a'], ['#9a3412', '#fed7aa'],
  ['#3730a3', '#c7d2fe'], ['#166534', '#bbf7d0'], ['#155e75', '#a5f3fc'],
];

export function art(glyph, seed = 0) {
  const [dark, light] = PALETTES[seed % PALETTES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><rect width="400" height="300" fill="${dark}"/><circle cx="${60 + (seed * 47) % 300}" cy="30" r="120" fill="${light}" opacity=".16"/><circle cx="${350 - (seed * 31) % 260}" cy="300" r="140" fill="${light}" opacity=".12"/><ellipse cx="200" cy="222" rx="112" ry="20" fill="#000" opacity=".22"/><circle cx="200" cy="145" r="92" fill="#fffaf0"/><circle cx="200" cy="145" r="72" fill="${light}" opacity=".45"/><text x="200" y="178" font-size="92" text-anchor="middle">${glyph}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
