// Button icons, drawn as inline SVG so every graphic in the game is coded.

const svg = (body, view = '0 0 48 48') =>
  `<svg viewBox="${view}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS = {
  home: svg(
    '<path d="M8 24 L24 9 L40 24" stroke="#7a4b2a" stroke-width="4.5"/>' +
      '<path d="M13 21 V39 H35 V21" fill="#ffd166" stroke="#7a4b2a" stroke-width="4"/>' +
      '<rect x="20.5" y="27" width="7" height="12" rx="2" fill="#ef476f" stroke="#7a4b2a" stroke-width="3"/>',
  ),
  squish: svg(
    '<ellipse cx="24" cy="36" rx="17" ry="6.5" fill="#ff8fab" stroke="#7a4b2a" stroke-width="3"/>' +
      '<path d="M16 8 V20 M24 6 V20 M32 8 V20" stroke="#7a4b2a" stroke-width="4"/>' +
      '<path d="M11 16 Q24 30 37 16" stroke="#7a4b2a" stroke-width="3.5"/>' +
      '<path d="M18 25 L24 30 L30 25" stroke="#e85d04" stroke-width="3.5"/>',
  ),
  turn: svg(
    '<path d="M36 16 A14 14 0 1 0 38 28" stroke="#3a86ff" stroke-width="5"/>' +
      '<path d="M36 7 V17 H26" stroke="#3a86ff" stroke-width="5"/>',
  ),
  flip: svg(
    '<path d="M24 6 V42" stroke="#7a4b2a" stroke-width="3" stroke-dasharray="4 4"/>' +
      '<path d="M19 14 L7 24 L19 34 Z" fill="#8338ec" stroke="#5a189a" stroke-width="3"/>' +
      '<path d="M29 14 L41 24 L29 34 Z" fill="#c77dff" stroke="#5a189a" stroke-width="3"/>',
  ),
  camera: svg(
    '<rect x="5" y="14" width="38" height="26" rx="6" fill="#4cc9f0" stroke="#1d3557" stroke-width="3.5"/>' +
      '<path d="M16 14 L19 8 H29 L32 14" fill="#4cc9f0" stroke="#1d3557" stroke-width="3.5"/>' +
      '<circle cx="24" cy="27" r="8" fill="#fff" stroke="#1d3557" stroke-width="3.5"/>' +
      '<circle cx="37" cy="19.5" r="2" fill="#1d3557"/>',
  ),
  photos: svg(
    '<rect x="9" y="7" width="32" height="27" rx="4" fill="#fff" stroke="#7a4b2a" stroke-width="3" transform="rotate(8 25 20)"/>' +
      '<rect x="6" y="12" width="32" height="27" rx="4" fill="#fff" stroke="#7a4b2a" stroke-width="3.5"/>' +
      '<path d="M10 34 L18 24 L24 30 L28 26 L34 34 Z" fill="#06d6a0"/>' +
      '<circle cx="29" cy="19" r="3.5" fill="#ffd166"/>',
  ),
  scene: svg(
    '<rect x="5" y="8" width="38" height="32" rx="6" fill="#bfe7ff" stroke="#7a4b2a" stroke-width="3.5"/>' +
      '<path d="M7 36 L18 22 L26 30 L31 25 L41 36 Z" fill="#06d6a0" stroke="#2d6a4f" stroke-width="2.5"/>' +
      '<circle cx="34" cy="16" r="4.5" fill="#ffd166"/>',
  ),
  // Coloring Book tools. `currentColor` takes the chosen color.
  crayon: svg(
    '<path d="M10 38 L30 18 L36 24 L16 44 Z" fill="currentColor" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<path d="M30 18 L38 8 L42 14 L36 24 Z" fill="currentColor" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<path d="M16 32 L24 40 M22 26 L30 34" stroke="#fff" stroke-width="2.5" opacity="0.8"/>',
  ),
  pencil: svg(
    '<path d="M8 40 L12 30 L34 8 L40 14 L18 36 Z" fill="#f6c453" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<path d="M8 40 L12 30 L18 36 Z" fill="#f2d9b0" stroke="#5a3a22" stroke-width="2"/>' +
      '<path d="M8 40 L10 35 L13 38 Z" fill="currentColor"/>' +
      '<path d="M34 8 L40 14" stroke="currentColor" stroke-width="5"/>',
  ),
  marker: svg(
    '<path d="M14 40 L10 44 L8 42 L12 38 Z" fill="currentColor" stroke="#5a3a22" stroke-width="2"/>' +
      '<rect x="15" y="10" width="12" height="30" rx="4" transform="rotate(45 21 25)" fill="#fff" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<rect x="22" y="4" width="12" height="14" rx="4" transform="rotate(45 28 11)" fill="currentColor" stroke="#5a3a22" stroke-width="2.5"/>',
  ),
  paint: svg(
    '<path d="M30 6 L40 16 L24 30 L18 24 Z" fill="#c8956b" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<path d="M18 24 L24 30 Q22 42 8 42 Q8 28 18 24 Z" fill="currentColor" stroke="#5a3a22" stroke-width="2.5"/>',
  ),
  eraser: svg(
    '<path d="M6 32 L24 14 L40 30 L28 42 L16 42 Z" fill="#ffb3c6" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<path d="M6 32 L16 42 L28 42 L18 32 Z" fill="#fff" stroke="#5a3a22" stroke-width="2.5"/>' +
      '<path d="M30 44 L42 44" stroke="#5a3a22" stroke-width="3"/>',
  ),
  sparkles: svg(
    '<path d="M22 6 Q24 20 36 22 Q24 24 22 38 Q20 24 8 22 Q20 20 22 6 Z" fill="#ffd166" stroke="#c98a00" stroke-width="2"/>' +
      '<path d="M37 30 Q38 36 43 37 Q38 38 37 44 Q36 38 31 37 Q36 36 37 30 Z" fill="#fff3b0" stroke="#c98a00" stroke-width="1.5"/>' +
      '<circle cx="38" cy="10" r="2.5" fill="#ffd166"/>',
  ),
  rinse: svg(
    '<path d="M24 6 Q36 22 36 30 A12 12 0 0 1 12 30 Q12 22 24 6 Z" fill="#8fd3ff" stroke="#1d3557" stroke-width="3"/>' +
      '<path d="M18 30 A6 6 0 0 0 24 36" stroke="#fff" stroke-width="3"/>',
  ),
  newPage: svg(
    '<path d="M10 6 L30 6 L38 14 L38 42 L10 42 Z" fill="#fff" stroke="#7a4b2a" stroke-width="3"/>' +
      '<path d="M30 6 L30 14 L38 14" fill="none" stroke="#7a4b2a" stroke-width="3"/>' +
      '<path d="M17 34 Q20 24 24 30 Q28 22 31 32" stroke="#ef476f" stroke-width="3"/>' +
      '<circle cx="19" cy="18" r="3.5" fill="#ffd166"/>',
  ),
  saveBook: svg(
    '<path d="M8 10 Q16 6 24 10 L24 40 Q16 36 8 40 Z" fill="#c77dff" stroke="#5a189a" stroke-width="3"/>' +
      '<path d="M24 10 Q32 6 40 10 L40 40 Q32 36 24 40 Z" fill="#e0c3ff" stroke="#5a189a" stroke-width="3"/>' +
      '<path d="M32 18 L32 30 M26 24 L38 24" stroke="#06a77d" stroke-width="4"/>',
  ),
  book: svg(
    '<rect x="8" y="6" width="32" height="36" rx="4" fill="#ef476f" stroke="#7a1f3d" stroke-width="3"/>' +
      '<rect x="12" y="10" width="24" height="18" rx="3" fill="#fff"/>' +
      '<path d="M16 24 L21 18 L25 22 L28 19 L33 24 Z" fill="#06d6a0"/>' +
      '<path d="M14 36 L34 36" stroke="#ffd166" stroke-width="3"/>',
  ),
  restart: svg(
    '<path d="M12 24 A12 12 0 1 0 18 13" stroke="#3a86ff" stroke-width="5"/>' +
      '<path d="M10 6 L18 13 L9 18" stroke="#3a86ff" stroke-width="5"/>',
  ),
  speed: svg(
    '<path d="M6 12 L18 24 L6 36" stroke="#fff" stroke-width="6"/>' +
      '<path d="M18 12 L30 24 L18 36" stroke="#fff" stroke-width="6"/>' +
      '<path d="M30 12 L42 24 L30 36" stroke="#fff" stroke-width="6"/>',
  ),
  jump: svg(
    '<path d="M24 40 L24 12" stroke="#fff" stroke-width="5"/>' +
      '<path d="M12 22 L24 9 L36 22" stroke="#fff" stroke-width="5"/>' +
      '<path d="M10 44 Q24 34 38 44" stroke="#fff" stroke-width="3.5" opacity="0.8"/>',
  ),
  shovel: svg(
    '<path d="M24 5 V25" stroke="#7a4b2a" stroke-width="5"/>' +
      '<path d="M17 5 H31" stroke="#7a4b2a" stroke-width="5"/>' +
      '<path d="M13 25 H35 V31 Q35 43 24 44 Q13 43 13 31 Z" fill="#dbe4f0" stroke="#4a5a70" stroke-width="3"/>' +
      '<path d="M18 30 Q20 38 24 39" stroke="#fff" stroke-width="2.5"/>',
  ),
  close: svg('<path d="M12 12 L36 36 M36 12 L12 36" stroke="#7a4b2a" stroke-width="6"/>'),
  back: svg('<path d="M30 9 L14 24 L30 39" stroke="#7a4b2a" stroke-width="6"/>'),
};
