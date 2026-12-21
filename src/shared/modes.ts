export const MODES = {
    duel:  { label: "1v1",   size: 2, teams: false },
    ffa:   { label: "3 FFA", size: 3, teams: false },
    teams: { label: "2v2",   size: 4, teams: true  },
} as const;

export type ModeId = keyof typeof MODES;   // "duel" | "ffa" | "teams"

