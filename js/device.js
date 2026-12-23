// Which kind of device is this? Phones and tablets have little memory and are played with the fingers. A tablet
// stays one with a keyboard, mouse or pen attached, and also when its browser asks for the "desktop site"
// (big Android tablets do that by default, iPads always say they are a Mac).
const N = typeof navigator === 'undefined' ? {} : navigator, dom = typeof screen !== 'undefined' && typeof matchMedia === 'function';
const side = dom ? Math.min(screen.width, screen.height) : 9999, touch = (N.maxTouchPoints || 0) > 1;
export const isPhone = side < 600;
export const isTablet = dom && !isPhone && ((side < 1100 && matchMedia('(pointer: coarse)').matches)
  || /Android|iPad/.test(N.userAgent || '') || (touch && /^Mac|arm|aarch/i.test(N.platform || '')));
export const isTouchDev = isPhone || isTablet; // a computer with a touch screen counts as a computer
