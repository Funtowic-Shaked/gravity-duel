import type { Nebula, Planet } from "../src/shared/physics";
import { makePlanet } from "./maps";

export interface GameMap {
    name: string;
    planets: Planet[];
    nebulas: Nebula[];
}

// The 15 maps of the game. randomMap() below picks one of them for every room.
// They were made at random, then bots played 1v1, FFA and Teams on them and the best ones stayed.
// The screen is 1600 x 900. planets: makePlanet(x, y, radius), nebulas: size 1 is about 500 px wide.
export const MAPS: GameMap[] = [
    {
        name: "Lone Planet",
        planets: [makePlanet(800, 450, 29)],
        nebulas: [
            { x: 961, y: 121, size: 0.9, color: 0x1e4fd8 },
            { x: 1095, y: 494, size: 1.5, color: 0x8a2be2 },
            { x: 1294, y: 303, size: 1.2, color: 0x8a2be2 },
            { x: 386, y: 177, size: 1.3, color: 0x8a2be2 },
            { x: 1190, y: 802, size: 1.4, color: 0x5b3cc4 },
            { x: 735, y: 181, size: 1.4, color: 0x1e4fd8 },
        ],
    },
    {
        name: "Big Blue",
        planets: [makePlanet(800, 450, 51)],
        nebulas: [
            { x: 1319, y: 511, size: 1.5, color: 0xd84315 },
            { x: 366, y: 364, size: 1.1, color: 0xc2185b },
            { x: 1294, y: 716, size: 0.8, color: 0x9c1c3a },
            { x: 1144, y: 129, size: 0.9, color: 0xd84315 },
            { x: 1485, y: 212, size: 1.4, color: 0xd84315 },
            { x: 738, y: 557, size: 1.4, color: 0xc2185b },
            { x: 675, y: 161, size: 1.5, color: 0xc2185b },
        ],
    },
    {
        name: "Twin Giants",
        planets: [makePlanet(922, 476, 46), makePlanet(678, 424, 46)],
        nebulas: [
            { x: 144, y: 451, size: 1.4, color: 0x0f6f8f },
            { x: 1433, y: 695, size: 1.6, color: 0x15a08a },
            { x: 187, y: 662, size: 1.5, color: 0x15a08a },
            { x: 1385, y: 254, size: 1.3, color: 0x1e4fd8 },
            { x: 1048, y: 235, size: 0.8, color: 0x1e4fd8 },
            { x: 451, y: 526, size: 1.1, color: 0x1e4fd8 },
            { x: 716, y: 464, size: 1.1, color: 0x0f6f8f },
        ],
    },
    {
        name: "Wide Twins",
        planets: [makePlanet(536, 490, 43), makePlanet(1064, 410, 43)],
        nebulas: [
            { x: 1055, y: 334, size: 1.3, color: 0x5b3cc4 },
            { x: 211, y: 437, size: 1.5, color: 0x5b3cc4 },
            { x: 1190, y: 229, size: 0.7, color: 0xc2185b },
            { x: 221, y: 127, size: 1.5, color: 0x0f6f8f },
            { x: 1057, y: 700, size: 1.5, color: 0x5b3cc4 },
            { x: 537, y: 574, size: 1.2, color: 0x0f6f8f },
            { x: 381, y: 215, size: 0.9, color: 0xc2185b },
        ],
    },
    {
        name: "High Road",
        planets: [makePlanet(577, 363, 26), makePlanet(978, 232, 30)],
        nebulas: [
            { x: 955, y: 554, size: 1.3, color: 0x2e8b57 },
            { x: 1139, y: 817, size: 1.3, color: 0x0f6f8f },
            { x: 897, y: 761, size: 0.8, color: 0x0f6f8f },
            { x: 796, y: 115, size: 1, color: 0x2e8b57 },
            { x: 1460, y: 606, size: 1, color: 0x2e8b57 },
            { x: 527, y: 475, size: 1, color: 0x0f6f8f },
        ],
    },
    {
        name: "Crooked Pair",
        planets: [makePlanet(592, 539, 26), makePlanet(673, 293, 27)],
        nebulas: [
            { x: 177, y: 84, size: 1.4, color: 0x9c1c3a },
            { x: 876, y: 540, size: 1.6, color: 0xc98a1b },
            { x: 1254, y: 273, size: 1, color: 0xd84315 },
            { x: 610, y: 364, size: 1.4, color: 0xc98a1b },
            { x: 1443, y: 633, size: 1.5, color: 0x9c1c3a },
        ],
    },
    {
        name: "Far Corner",
        planets: [makePlanet(156, 717, 22), makePlanet(758, 440, 21)],
        nebulas: [
            { x: 689, y: 745, size: 1.2, color: 0xc2185b },
            { x: 886, y: 410, size: 1.6, color: 0x5b3cc4 },
            { x: 222, y: 167, size: 0.8, color: 0xd84315 },
            { x: 1126, y: 540, size: 1.6, color: 0xc2185b },
            { x: 333, y: 283, size: 1.4, color: 0x0f6f8f },
        ],
    },
    {
        name: "Iron Belt",
        planets: [makePlanet(800, 450, 46), makePlanet(524, 461, 39), makePlanet(1076, 439, 39)],
        nebulas: [
            { x: 1162, y: 106, size: 1.5, color: 0xd84315 },
            { x: 1288, y: 762, size: 1.6, color: 0x8a2be2 },
            { x: 271, y: 94, size: 1, color: 0xc2185b },
            { x: 744, y: 791, size: 1.5, color: 0xd84315 },
            { x: 784, y: 474, size: 0.9, color: 0x8a2be2 },
            { x: 429, y: 525, size: 1.4, color: 0x8a2be2 },
            { x: 1277, y: 451, size: 1, color: 0x8a2be2 },
        ],
    },
    {
        name: "Stepping Stones",
        planets: [makePlanet(539, 425, 48), makePlanet(575, 157, 33), makePlanet(909, 418, 49)],
        nebulas: [
            { x: 823, y: 130, size: 1.4, color: 0x1e4fd8 },
            { x: 812, y: 655, size: 1.6, color: 0x5b3cc4 },
            { x: 1385, y: 815, size: 0.9, color: 0x5b3cc4 },
            { x: 315, y: 155, size: 0.9, color: 0x1e4fd8 },
            { x: 591, y: 424, size: 1, color: 0x8a2be2 },
            { x: 1134, y: 236, size: 1.1, color: 0x5b3cc4 },
            { x: 983, y: 759, size: 1.2, color: 0x1e4fd8 },
        ],
    },
    {
        name: "Zigzag",
        planets: [makePlanet(884, 566, 21), makePlanet(626, 395, 26), makePlanet(1128, 449, 32)],
        nebulas: [
            { x: 787, y: 689, size: 1.6, color: 0xd84315 },
            { x: 400, y: 523, size: 1.1, color: 0xc2185b },
            { x: 1030, y: 449, size: 1.1, color: 0xc2185b },
            { x: 232, y: 264, size: 1.5, color: 0xc2185b },
            { x: 522, y: 281, size: 1, color: 0x8a2be2 },
        ],
    },
    {
        name: "Little Triangle",
        planets: [makePlanet(795, 519, 33), makePlanet(995, 209, 25), makePlanet(609, 272, 24)],
        nebulas: [
            { x: 565, y: 189, size: 1.2, color: 0x0f6f8f },
            { x: 129, y: 598, size: 1.6, color: 0xc2185b },
            { x: 826, y: 729, size: 1.3, color: 0x0f6f8f },
            { x: 1403, y: 481, size: 1.4, color: 0x0f6f8f },
            { x: 1383, y: 143, size: 1.4, color: 0xc2185b },
            { x: 1137, y: 359, size: 1.1, color: 0x0f6f8f },
        ],
    },
    {
        name: "East Side",
        planets: [makePlanet(1468, 751, 45), makePlanet(1046, 395, 46), makePlanet(1466, 203, 21)],
        nebulas: [
            { x: 1454, y: 555, size: 1.4, color: 0x5b3cc4 },
            { x: 629, y: 602, size: 1.6, color: 0x0f6f8f },
            { x: 819, y: 431, size: 1.4, color: 0x4aa3df },
            { x: 484, y: 812, size: 1.3, color: 0x5b3cc4 },
            { x: 181, y: 249, size: 1, color: 0x5b3cc4 },
        ],
    },
    {
        name: "Diagonal",
        planets: [makePlanet(894, 370, 40), makePlanet(706, 530, 40), makePlanet(212, 761, 33), makePlanet(1388, 139, 33)],
        nebulas: [
            { x: 611, y: 648, size: 0.7, color: 0x1e4fd8 },
            { x: 1389, y: 515, size: 1.6, color: 0x1e4fd8 },
            { x: 906, y: 609, size: 1, color: 0x8a2be2 },
            { x: 335, y: 457, size: 1.6, color: 0x8a2be2 },
            { x: 160, y: 601, size: 1.3, color: 0x5b3cc4 },
            { x: 1160, y: 652, size: 0.8, color: 0x5b3cc4 },
        ],
    },
    {
        name: "Drifters",
        planets: [makePlanet(497, 418, 44), makePlanet(988, 269, 32), makePlanet(927, 549, 25), makePlanet(195, 163, 23)],
        nebulas: [
            { x: 394, y: 671, size: 1.1, color: 0xc98a1b },
            { x: 935, y: 419, size: 0.9, color: 0x9c1c3a },
            { x: 629, y: 158, size: 1.4, color: 0xc98a1b },
            { x: 770, y: 796, size: 1.5, color: 0xd84315 },
            { x: 757, y: 343, size: 1.5, color: 0x9c1c3a },
            { x: 287, y: 499, size: 0.8, color: 0xc98a1b },
        ],
    },
    {
        name: "Four Moons",
        planets: [makePlanet(697, 506, 31), makePlanet(903, 394, 31), makePlanet(1141, 475, 23), makePlanet(459, 425, 23)],
        nebulas: [
            { x: 572, y: 209, size: 1.4, color: 0xc2185b },
            { x: 366, y: 769, size: 1.2, color: 0xd84315 },
            { x: 848, y: 501, size: 1.5, color: 0xc2185b },
            { x: 1415, y: 685, size: 0.7, color: 0xc2185b },
            { x: 472, y: 422, size: 1.2, color: 0xd84315 },
            { x: 204, y: 307, size: 1.4, color: 0x0f6f8f },
        ],
    },
];

// every room calls this once, so every game starts on a random map from the list
export function randomMap(): GameMap {
    return MAPS[Math.floor(Math.random() * MAPS.length)];
}
