/** Illustrated inline-SVG icons in the same flat style as the aquarium art. */
export const ICONS = {
  food: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="16" y="20" width="32" height="36" rx="8" fill="#ff9a3c"/>
    <rect x="16" y="30" width="32" height="14" fill="#ffd166"/>
    <path d="M27 37c3-4 8-4 11 0-3 4-8 4-11 0z" fill="#ff6a3d"/><path d="M27 37l-4-3v6z" fill="#ff6a3d"/>
    <circle cx="35" cy="36" r="1.2" fill="#1f2a3a"/>
    <rect x="14" y="12" width="36" height="11" rx="4" fill="#3fb6d9"/>
    <circle cx="24" cy="17.5" r="1.8" fill="#1f7fa3"/><circle cx="32" cy="17.5" r="1.8" fill="#1f7fa3"/><circle cx="40" cy="17.5" r="1.8" fill="#1f7fa3"/>
    <path d="M22 6l3 3M32 4v4M42 6l-3 3" stroke="#f2b14a" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="#ffd166"/><path d="M16 5l3 3 1.5-1.5a2 2 0 0 0-3-3z" fill="#ff7b6b"/><path d="M4 20l1-4 3 3z" fill="#1d3a4f"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#ff5d7a"/><circle cx="8.5" cy="8.5" r="1.6" fill="#fff" opacity=".7"/></svg>`,
  hunger: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#ffb347"/><path d="M7 11l3-3 2 2 3-1 2 3-3 3-3-1-2 2z" fill="#e8742a"/></svg>`,
  sprout: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V11" stroke="#3d8530" stroke-width="2.5" stroke-linecap="round"/><path d="M12 12C12 7 8 4 3 4c0 5 4 8 9 8z" fill="#7cc45a"/><path d="M12 10c0-4 3-7 8-7 0 4-3 7-8 7z" fill="#5bab45"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="#ffb02e"/><path d="M12 9v5" stroke="#1d3a4f" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.4" fill="#1d3a4f"/></svg>`,
  smile: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffd166"/><circle cx="8.5" cy="10" r="1.5" fill="#6b4a12"/><circle cx="15.5" cy="10" r="1.5" fill="#6b4a12"/><path d="M7.5 14c2.4 3 6.6 3 9 0" stroke="#6b4a12" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="6.5" cy="13.5" r="1.6" fill="#ff9e8a" opacity=".6"/><circle cx="17.5" cy="13.5" r="1.6" fill="#ff9e8a" opacity=".6"/></svg>`,
  partner: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19S2.5 14.8 2.5 10A3.7 3.7 0 0 1 9 7.7 3.7 3.7 0 0 1 15.5 10C15.5 14.8 9 19 9 19z" fill="#ff5d7a"/><path d="M16.5 21s-5-3.3-5-7a2.9 2.9 0 0 1 5-1.9 2.9 2.9 0 0 1 5 1.9c0 3.7-5 7-5 7z" fill="#ff9dbb" stroke="#fff" stroke-width="1.2"/></svg>`,
  lesson: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11v5c3.5 2.6 8.5 2.6 12 0v-5z" fill="#1597b8"/><path d="M12 4L1.5 9.5 12 15l10.5-5.5z" fill="#0e6f8c"/><path d="M20.5 10.5V17" stroke="#ffb52e" stroke-width="1.8" stroke-linecap="round"/><circle cx="20.5" cy="18" r="1.7" fill="#ffb52e"/></svg>`,
  gift: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" fill="#ff8f5c"/><rect x="3" y="7" width="18" height="5" rx="1.5" fill="#ffae80"/><rect x="10.5" y="7" width="3" height="14" fill="#fff"/><path d="M12 7C9 7 7 5.5 7.5 4S11 3 12 7c1-4 4-4.5 4.5-3S15 7 12 7z" fill="#ff5d7a"/></svg>`,
  sell: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5h8.5L21.5 14 13 22 3 12.5z" fill="#5bbf4a"/><circle cx="7.5" cy="9" r="1.8" fill="#fff"/><path d="M11 12.5l4 4M13.5 10.5l4 4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>`,
  medicine: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="11" y="3" width="10" height="5" rx="2" fill="#ff5d8f"/><path d="M9 10h14v16a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3z" fill="#bfeaf5"/><path d="M9 14h14v8H9z" fill="#ffffff"/><rect x="14.5" y="15" width="3" height="6" fill="#ff5d8f"/><rect x="13" y="16.5" width="6" height="3" fill="#ff5d8f"/><rect x="12" y="8" width="8" height="3" fill="#8fc9db"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" fill="#ffd23f"/><circle cx="19" cy="4.5" r="1.6" fill="#ffd23f"/><circle cx="5" cy="19" r="1.2" fill="#ffd23f"/></svg>`,
  play: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="#ff5d8f"/><path d="M16 4a12 12 0 0 1 0 24c-4-3-6-7.5-6-12s2-9 6-12z" fill="#ffd23f"/><path d="M16 4c4 3 6 7.5 6 12s-2 9-6 12" fill="#4fb3e8"/><circle cx="16" cy="16" r="12" fill="none" stroke="#fff" stroke-width="1.5" opacity=".6"/><ellipse cx="11" cy="10" rx="3" ry="1.8" fill="#fff" opacity=".7" transform="rotate(-30 11 10)"/></svg>`,
  sad: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#9fb3c8"/><circle cx="8.5" cy="10" r="1.5" fill="#1d3a4f"/><circle cx="15.5" cy="10" r="1.5" fill="#1d3a4f"/><path d="M8 17c2-2 6-2 8 0" stroke="#1d3a4f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  bell: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a2.4 2.4 0 0 1 2.4 2.5C22.600 6.600 25 10 25 14.500V20l2.600 3.400c.7 1 .1 2.100-1.100 2.100H5.500c-1.200 0-1.800-1.100-1.100-2.100L7 20v-5.500C7 10 9.400 6.600 13.600 5.500A2.400 2.400 0 0 1 16 3z" fill="#ffb531"/><path d="M10.500 15c0-3 1.300-5 3.500-6" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/><path d="M12.500 27.200h7a3.500 3 0 0 1-7 0z" fill="#e2892a"/></svg>`,
  gear: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13.23 5.98L13.60 2.00L18.40 2.00L18.77 5.98L21.13 6.95L24.20 4.41L27.59 7.80L25.05 10.87L26.02 13.23L30.00 13.60L30.00 18.40L26.02 18.77L25.05 21.13L27.59 24.20L24.20 27.59L21.13 25.05L18.77 26.02L18.40 30.00L13.60 30.00L13.23 26.02L10.87 25.05L7.80 27.59L4.41 24.20L6.95 21.13L5.98 18.77L2.00 18.40L2.00 13.60L5.98 13.23L6.95 10.87L4.41 7.80L7.80 4.41L10.87 6.95z" fill="#1597b8" stroke="#1597b8" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="16" r="4.8" fill="#f7feff"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="10" fill="#e8a412"/><circle cx="12" cy="11.5" r="10" fill="#ffd23f"/><circle cx="12" cy="11.5" r="6.8" fill="#ffe48a"/><path d="M12 7l1.3 2.9 3.1.3-2.4 2 .8 3.1L12 13.6l-2.8 1.7.8-3.1-2.4-2 3.1-.3z" fill="#f0b51e"/></svg>`,
  pearl: `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="17" rx="10" ry="4.5" fill="#c9a5d8"/><circle cx="12" cy="11" r="8" fill="#f3ecff"/><circle cx="12" cy="11" r="8" fill="none" stroke="#d8c8ef" stroke-width="1.5"/><circle cx="9.3" cy="8.3" r="2.4" fill="#fff"/></svg>`,
  shop: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M10 24h44l-3 30a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="#3fb6d9"/>
    <path d="M8 16h48l-2 10H10z" fill="#ff9a3c"/>
    <path d="M8 16h8l-1 10H10zM24 16h8v10h-9zM40 16h8l2 10h-9z" fill="#ffd166"/>
    <path d="M22 41c5-7 13-7 18 0-5 7-13 7-18 0z" fill="#ffb42e"/><path d="M22 41l-7-5v10z" fill="#ff6a3d"/>
    <circle cx="34" cy="39.5" r="2.2" fill="#1f2a3a"/><circle cx="26" cy="41" r="1.6" fill="#ef5a2a"/><circle cx="29" cy="44" r="1.3" fill="#ef5a2a"/>
    <path d="M24 16V10a8 8 0 0 1 16 0v6" stroke="#1f7fa3" stroke-width="3" fill="none"/>
  </svg>`,
  bag: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="8" y="24" width="48" height="30" rx="6" fill="#b86b2e"/>
    <path d="M8 30a24 14 0 0 1 48 0z" fill="#d98a3d"/>
    <rect x="8" y="30" width="48" height="5" fill="#8f4f1e"/>
    <rect x="27" y="28" width="10" height="12" rx="2" fill="#ffd23f"/><circle cx="32" cy="34" r="2" fill="#8f4f1e"/>
    <circle cx="18" cy="20" r="4" fill="#ffd23f"/><circle cx="44" cy="19" r="3.4" fill="#f3ecff"/><path d="M30 14l3 4-3 4-3-4z" fill="#7fd4ff"/>
  </svg>`,
  chest: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="10" width="18" height="11" rx="2" fill="#b86b2e"/><path d="M3 12a9 6 0 0 1 18 0z" fill="#d98a3d"/><rect x="10" y="11" width="4" height="5" rx="1" fill="#ffd23f"/><circle cx="7" cy="6" r="2" fill="#ffd23f"/><circle cx="17" cy="5" r="1.6" fill="#fff"/></svg>`,
  unlock: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V7a4 4 0 0 1 7.6-1.7" stroke="#b4c8d2" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="5" y="10" width="14" height="11" rx="3" fill="#cfdfe7"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3" fill="#7aa3b8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#7aa3b8" stroke-width="2.6" fill="none"/><circle cx="12" cy="15" r="1.8" fill="#f7feff"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18" stroke="currentColor" stroke-width="2" stroke-dasharray="2.5 2.5"/><path d="M9.5 6 3 18h6.5z" fill="currentColor"/><path d="M14.5 6 21 18h-6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  brush: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29c-5 0-8-1.6-8-3.4 0-1.4 1.6-2.3 4-2.8V16c0-2 1.8-3.4 4-3.4s4 1.4 4 3.4v6.8c2.4.5 4 1.4 4 2.8 0 1.8-3 3.4-8 3.4z" fill="#ff8a5c"/><path d="M14.6 13.2C11 10 9.6 6 11 3c3.2 1.6 5 5 5 9.4M17.4 13.2c2-3.6 5.6-5.6 9-4.6-1 3.6-4.6 5.6-8.6 5.4" fill="#5bbf4a"/><path d="M15.4 12.8c-.4-3.8.6-7.4 3.4-9.6 1.4 3.4.4 7.2-2.2 9.8" fill="#86d86a"/><ellipse cx="16" cy="25.6" rx="8" ry="2.2" fill="#ffb08a"/></svg>`,
  tank: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="7" width="26" height="20" rx="5" fill="#7fdcf0"/><rect x="3" y="21" width="26" height="6" rx="3" fill="#f2cf8d"/><path d="M9 21c0-4 1.6-6 2.4-8M12 21c0-3-1-5-1.4-7" stroke="#5bbf4a" stroke-width="2" stroke-linecap="round" fill="none"/><ellipse cx="20" cy="14" rx="4.2" ry="2.8" fill="#ff9a3c"/><path d="M23.6 14l3 -2.4v4.8z" fill="#ff9a3c"/><circle cx="18.6" cy="13.4" r=".9" fill="#1f2a3a"/><rect x="3" y="7" width="26" height="20" rx="5" fill="none" stroke="#0e6f8c" stroke-width="2"/></svg>`,
  book: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 7c4-2 8-2 12 1v19c-4-3-8-3-12-1z" fill="#5bbf4a"/><path d="M28 7c-4-2-8-2-12 1v19c4-3 8-3 12-1z" fill="#7ed36a"/><path d="M16 8v19" stroke="#3d8a3a" stroke-width="1.6"/><ellipse cx="22" cy="15" rx="3.4" ry="2.3" fill="#ff9a3c"/><path d="M19 15l-2.4-1.8v3.6z" fill="#ff9a3c"/><circle cx="23.2" cy="14.5" r=".8" fill="#1f2a3a"/><path d="M7 12c2-.6 4-.6 6 .4M7 16c2-.6 4-.6 6 .4M7 20c2-.6 4-.6 6 .4" stroke="#e8ffe0" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>`,
  trophy: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 5h14v6a7 7 0 0 1-14 0z" fill="#ffc531"/><path d="M9 7H5c0 4 2 6 5 6.5M23 7h4c0 4-2 6-5 6.5" stroke="#ffc531" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="14" y="17" width="4" height="5" fill="#e0a000"/><rect x="10" y="22" width="12" height="5" rx="2" fill="#b8742a"/><path d="M13 7.5c0 2.5.6 4.5 2 5.6" stroke="#fff3b0" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`,
  fishes: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 22c6-9 21-11 30-1l9-7c2 5 2 11 0 16l-9-6C29 34 14 32 8 22z" fill="#ff9a3c"/><circle cx="17" cy="20" r="2.6" fill="#17415a"/><path d="M56 45c-6-9-21-11-30-1l-9-7c-2 5-2 11 0 16l9-6c9 10 24 8 30-2z" fill="#3cb9dc"/><circle cx="47" cy="43" r="2.6" fill="#17415a"/></svg>`,
  boost: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 11h-5v5H8v-5H3z" fill="#4fb8ff"/><rect x="8" y="18" width="8" height="4" rx="1.5" fill="#ffb35c"/></svg>`,
  tree: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v5M5 17v-3q0-2 2-2h10q2 0 2 2v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="5" r="3.2" fill="currentColor"/><circle cx="5" cy="19" r="3.2" fill="currentColor"/><circle cx="19" cy="19" r="3.2" fill="currentColor"/></svg>`,
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="#ffd23f"/></svg>`,
  male: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="14" r="6" stroke="#3a8fe0" stroke-width="3" fill="none"/><path d="M14.5 9.5L20 4M15 4h5v5" stroke="#3a8fe0" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  female: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6" stroke="#ef5d9c" stroke-width="3" fill="none"/><path d="M12 15v7M8.5 19h7" stroke="#ef5d9c" stroke-width="3" stroke-linecap="round"/></svg>`,
};

/** A small face whose mouth follows happiness (0–100). */
export function moodFace(h) {
  const k = Math.max(-1, Math.min(1, (h - 50) / 40));
  const fill = h >= 70 ? '#ffd166' : h >= 35 ? '#ffe3a3' : '#9fb3c8';
  const cy = 15 - k * 1.5, ctrl = cy + k * 5;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${fill}"/><circle cx="8.5" cy="10" r="1.5" fill="#3a3a2a"/><circle cx="15.5" cy="10" r="1.5" fill="#3a3a2a"/><path d="M7.5 ${cy}Q12 ${ctrl} 16.5 ${cy}" stroke="#3a3a2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
}
