/** GDD §8. */
export const PALETTE = {
  soot: '#0b090d',
  dark: '#1b1720',
  ash: '#5d5763',
  mist: '#8f8894',
  bone: '#d9d0bd',
  violet: '#2a1c3d',
  dusk: '#6b2f45',
  ember: '#e8783c',
  gold: '#f0d596',
  deadlight: '#b9f2cf',
  green: '#4f8a5b',
  rust: '#b0503a',
  steel: '#e6edf2',
  blood: '#a8323a',
} as const;

/** The players' colours, by `PlayerSlot.colour`. */
export const PLAYER_COLOURS = [PALETTE.green, PALETTE.rust];
