// Hand-drawn SVG art for robots and icons. Every shape is drawn in a
// 100x100 box and positioned by the caller with a transform.

import type { Colour, IconShape } from '../game/types';

export const COLOUR_HEX: Record<Colour, string> = {
  blue: '#12a5e6',
  green: '#2bb673',
  red: '#c8102e',
  yellow: '#f2d50f',
};

const DARK = '#2b2b2b';

export function robotSvg(colour: Colour): string {
  const c = COLOUR_HEX[colour];
  return `
    <line x1="50" y1="4" x2="50" y2="16" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="50" cy="5" r="4" fill="${DARK}"/>
    <rect x="22" y="14" width="56" height="38" rx="10" fill="${DARK}"/>
    <rect x="30" y="21" width="40" height="24" rx="6" fill="${c}"/>
    <circle cx="41" cy="31" r="4" fill="${DARK}"/>
    <circle cx="59" cy="31" r="4" fill="${DARK}"/>
    <rect x="43" y="38" width="14" height="3" rx="1.5" fill="${DARK}"/>
    <rect x="14" y="28" width="7" height="12" rx="3" fill="${DARK}"/>
    <rect x="79" y="28" width="7" height="12" rx="3" fill="${DARK}"/>
    <rect x="30" y="55" width="40" height="26" rx="5" fill="${DARK}"/>
    <rect x="38" y="60" width="24" height="14" rx="3" fill="${c}"/>
    <rect x="18" y="57" width="9" height="20" rx="4" fill="${DARK}"/>
    <rect x="73" y="57" width="9" height="20" rx="4" fill="${DARK}"/>
    <rect x="34" y="82" width="11" height="15" rx="3" fill="${DARK}"/>
    <rect x="55" y="82" width="11" height="15" rx="3" fill="${DARK}"/>`;
}

export function iconSvg(shape: IconShape, colour: Colour): string {
  const c = COLOUR_HEX[colour];
  switch (shape) {
    case 'alien':
      return `
        <path d="M50 8 C24 8 14 30 18 50 C22 70 40 92 50 92 C60 92 78 70 82 50 C86 30 76 8 50 8Z" fill="${c}"/>
        <path d="M28 46 C36 44 44 50 44 60 C36 62 28 56 28 46Z" fill="#fff"/>
        <path d="M72 46 C64 44 56 50 56 60 C64 62 72 56 72 46Z" fill="#fff"/>`;
    case 'camera':
      return `
        <path d="M34 22 L40 12 H60 L66 22Z" fill="${c}"/>
        <rect x="8" y="22" width="84" height="64" rx="8" fill="${c}"/>
        <circle cx="50" cy="54" r="20" fill="#fff"/>
        <circle cx="50" cy="54" r="12" fill="${c}"/>
        <rect x="14" y="28" width="12" height="7" rx="2" fill="#fff"/>`;
    case 'speech':
      return `
        <ellipse cx="52" cy="44" rx="42" ry="32" fill="${c}"/>
        <path d="M20 62 L8 90 L42 72Z" fill="${c}"/>`;
    case 'play':
      return `
        <circle cx="50" cy="50" r="42" fill="${c}"/>
        <path d="M41 32 L68 50 L41 68Z" fill="#fff"/>`;
    case 'music':
      return `
        <path d="M30 20 L86 8 V70 H78 V24 L38 32 V80 H30Z" fill="${c}"/>
        <ellipse cx="22" cy="80" rx="14" ry="11" fill="${c}"/>
        <ellipse cx="70" cy="70" rx="14" ry="11" fill="${c}"/>`;
    case 'ghost':
      return `
        <path d="M18 92 V44 C18 22 32 8 50 8 C68 8 82 22 82 44 V92 L71 82 L61 92 L50 82 L39 92 L29 82Z" fill="${c}"/>
        <circle cx="38" cy="42" r="5" fill="#fff"/>
        <circle cx="62" cy="42" r="5" fill="#fff"/>`;
    case 'book':
      return `
        <rect x="16" y="8" width="66" height="80" rx="6" fill="none" stroke="${c}" stroke-width="8"/>
        <path d="M16 82 Q16 94 28 94 H84" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <line x1="32" y1="30" x2="66" y2="30" stroke="${c}" stroke-width="7" stroke-linecap="round"/>
        <line x1="32" y1="46" x2="66" y2="46" stroke="${c}" stroke-width="7" stroke-linecap="round"/>
        <line x1="32" y1="62" x2="54" y2="62" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`;
  }
}
