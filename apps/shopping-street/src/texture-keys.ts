// Sprite/background texture keys generated procedurally at runtime by textures.ts.
// Kept DOM-free so Node tests can import this manifest without a canvas.
export const SPRITE_KEYS = [
  'player',
  'playerWalk',
  'npc1',
  'npc1Walk',
  'npc2',
  'npc2Walk',
  'vending',
  'vending2',
  'pole',
  'bench',
  'planter',
  'signboard',
  'crates',
  'torii',
  'stoneLantern',
] as const;

export const BG_KEYS = ['bg-day', 'bg-evening', 'bg-night'] as const;

export const EXTRA_KEYS = ['glow', 'shadow'] as const;
