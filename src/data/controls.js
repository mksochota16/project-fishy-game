/** Joystick options (Settings). The first choice is the default. */
export const STICK_OPTIONS = {
  place: { name: 'Position', choices: { thumb: 'Under your thumb', corner: 'In the corner' } },
  side: { name: 'Side', choices: { left: 'Left', right: 'Right' } },
  size: { name: 'Size', choices: { medium: 'Medium', small: 'Small', large: 'Large' }, order: ['small', 'medium', 'large'] },
  feel: { name: 'Sensitivity', choices: { normal: 'Normal', gentle: 'Gentle', quick: 'Quick' }, order: ['gentle', 'normal', 'quick'] },
};

/** Valid joystick options from anything: a wrong or missing one becomes the default. */
export function normalizeStick(s) {
  return Object.fromEntries(Object.entries(STICK_OPTIONS).map(([k, o]) =>
    [k, s && Object.hasOwn(o.choices, s[k]) ? s[k] : Object.keys(o.choices)[0]]));
}

/** Texts are written for a joystick on the left; swap the sides for the right. */
export const sided = (text, side) => side !== 'right' ? text
  : text.replace(/\b(left|right)( thumb)|(on the )(left|right)\b/g, (m, a, thumb, on, b) =>
    a ? (a === 'left' ? 'right' : 'left') + thumb : on + (b === 'left' ? 'right' : 'left'));
