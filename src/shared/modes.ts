export const MODES = {
    // size = most players in a room, min = fewest to start
    duel:  { label: "1v1",   size: 2, min: 2, teams: false },
    ffa:   { label: "3 FFA", size: 3, min: 3, teams: false },
    teams: { label: "Teams", size: 8, min: 4, teams: true  },   // starts full, or with an even count >= 4 that held for 30s
} as const;

export type ModeId = keyof typeof MODES;   // "duel" | "ffa" | "teams"

