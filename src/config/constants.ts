export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export const PALETTE = { bgDeep: 0x18090f, panel: 0x2c111b, accent: 0xf43f5e, accentLight: 0xfecdd3, danger: 0xef4444, textPrimary: '#f8fafc', textSecondary: '#cbd5e1', textMuted: '#94a3b8', accentCss: '#f43f5e' } as const;
export const GAME_CONSTANTS = { GAME_ID: 'GAME-016', TITLE: 'LAST SEAT', STORAGE_KEY: 'last_seat_v1', FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif", MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace" } as const;
export const SCENES = { BOOT: 'BootScene', PRELOAD: 'PreloadScene', MENU: 'MenuScene', GAME: 'GameScene', PAUSE: 'PauseScene', GAME_OVER: 'GameOverScene' } as const;
