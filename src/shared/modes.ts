export const MODES = {
    // size = most players in a room, min = fewest to start
    duel:  { label: "1v1",   size: 2, min: 2, teams: false },
    ffa:   { label: "FFA", size: 8, min: 3, teams: false },
    teams: { label: "Teams", size: 8, min: 4, teams: true  },   // starts full, or with an even count >= 4 that held for 30s
} as const;

export type ModeId = keyof typeof MODES;   // "duel" | "ffa" | "teams"

// how good a bot is. The numbers behind each level are in server/bots.ts
export const BOT_LEVELS = {
    easy:   { label: "Easy",   color: "#2e7d5b" },
    medium: { label: "Medium", color: "#a86a12" },
    hard:   { label: "Hard",   color: "#b3263f" },
} as const;

export type BotLevel = keyof typeof BOT_LEVELS;   // "easy" | "medium" | "hard"
