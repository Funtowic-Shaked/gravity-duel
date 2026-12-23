import type { Planet, Position } from "../src/shared/physics";
import type { GameMap } from "./mapList";
import { makePlanet } from "./maps";

// 20 maps for the big-world version of the game, 18 picked from 250 generated ones, plus 2 with moving planets.
// The 15 maps in mapList.ts are for the small 1600 x 900 world and are not changed by this file.
// How they were tested: README.md next to this folder.

// The world size these maps were made for. For another size use scaleMap() below.
export const LARGE_WORLD = { width: 6400, height: 3600 };

export type PlanetKind = "moon" | "rock" | "gas" | "sun" | "iron";

// a normal Planet plus what it's made of, so the drawing code can give each kind its own colour
export interface LargePlanet extends Planet {
    kind: PlanetKind;
    color: number;
    orbit?: Orbit;   // only planets that move have one
}

// an oval path around another planet of the same map
export interface Orbit {
    around: number;    // index of the planet in the middle (it must come earlier in the list)
    radiusX: number;
    radiusY: number;
    period: number;    // seconds for one full trip, negative = the other way round
    phase: number;     // angle at time 0, radians
}

export interface LargeMap extends GameMap {
    planets: LargePlanet[];
}

// ---------- planet kinds ----------
// density multiplies the mass that makePlanet() gives: 1 = a normal planet of that size.
// Careful with small heavy planets: above about 1.3 a ship can't always take off again.
function makeKind(kind: PlanetKind, color: number, x: number, y: number, radius: number, density: number): LargePlanet {
    const planet = makePlanet(x, y, radius);
    return { ...planet, mass: planet.mass * density, kind, color };
}
const moon = (x: number, y: number, radius: number) => makeKind("moon", 0x8e9bb8, x, y, radius, 1);
const rock = (x: number, y: number, radius: number) => makeKind("rock", 0x3b4cca, x, y, radius, 1);                          // today's planets
const gas = (x: number, y: number, radius: number, density: number) => makeKind("gas", 0xc9793a, x, y, radius, density);     // huge but light
const sun = (x: number, y: number, radius: number, density: number) => makeKind("sun", 0xf2b632, x, y, radius, density);     // huge and strong
const iron = (x: number, y: number, radius: number, density: number) => makeKind("iron", 0xb03048, x, y, radius, density);   // small and heavy

// ---------- moving planets ----------
function orbiting(planet: LargePlanet, around: number, radiusX: number, radiusY: number, period: number, phase: number): LargePlanet {
    return { ...planet, orbit: { around, radiusX, radiusY, period, phase } };
}

// Where every planet is at a moment in time. It only depends on the time, so the server and
// all players get the same answer without sending planet positions over the network.
export function placeAt(planets: LargePlanet[], seconds: number): LargePlanet[] {
    const placed: LargePlanet[] = [];
    for (const p of planets) {
        if (p.orbit === undefined) {
            placed.push(p);
            continue;
        }
        const o = p.orbit;
        const middle = placed[o.around];   // already moved, so a moon follows its planet
        const a = o.phase + (seconds / o.period) * Math.PI * 2;
        placed.push({ ...p, posX: middle.posX + Math.cos(a) * o.radiusX, posY: middle.posY + Math.sin(a) * o.radiusY });
    }
    return placed;
}

// ---------- the maps ----------
export const LARGE_MAPS: LargeMap[] = [
    {   // MOVING: three rings of planets circle the sun, the inner ones fastest
        name: "Clockwork",
        planets: placeAt([
            sun(3200, 1800, 163, 0.7), orbiting(rock(0, 0, 30), 0, 960, 540, -69, 2.969),
            orbiting(rock(0, 0, 25), 0, 960, 540, -69, 5.064), orbiting(rock(0, 0, 30), 0, 960, 540, -69, 7.158),
            orbiting(rock(0, 0, 34), 0, 1488, 837, -113, 4.836), orbiting(rock(0, 0, 27), 0, 1488, 837, -113, 6.092),
            orbiting(rock(0, 0, 28), 0, 1488, 837, -113, 7.349), orbiting(rock(0, 0, 26), 0, 1488, 837, -113, 8.606),
            orbiting(rock(0, 0, 39), 0, 1488, 837, -113, 9.862), orbiting(rock(0, 0, 25), 0, 2816, 1584, -275, 1.924),
            orbiting(rock(0, 0, 40), 0, 2816, 1584, -275, 2.821), orbiting(rock(0, 0, 27), 0, 2816, 1584, -275, 3.719),
            orbiting(rock(0, 0, 34), 0, 2816, 1584, -275, 4.616), orbiting(rock(0, 0, 30), 0, 2816, 1584, -275, 5.514),
            orbiting(rock(0, 0, 39), 0, 2816, 1584, -275, 6.412), orbiting(rock(0, 0, 31), 0, 2816, 1584, -275, 7.309),
            gas(360, 333, 95, 0.5), rock(6040, 293, 47),
            gas(6040, 3267, 95, 0.5), rock(360, 3307, 41),
        ], 0),
        nebulas: [
            { x: 3200, y: 1800, size: 3.2, color: 0xc98a1b }, { x: 3400, y: 1693, size: 2.4, color: 0xc98a1b },
            { x: 4287, y: 1804, size: 2, color: 0xc98a1b }, { x: 4224, y: 2029, size: 2.7, color: 0xc98a1b },
            { x: 2875, y: 2471, size: 2.1, color: 0x15a08a }, { x: 2336, y: 2187, size: 2.3, color: 0xc98a1b },
            { x: 2181, y: 1641, size: 2.7, color: 0x15a08a }, { x: 2324, y: 1237, size: 1.6, color: 0x15a08a },
            { x: 3172, y: 1200, size: 1.7, color: 0x15a08a }, { x: 3836, y: 1367, size: 2.3, color: 0x15a08a },
            { x: 4669, y: 2517, size: 2.1, color: 0x0f6f8f }, { x: 3761, y: 2825, size: 2.7, color: 0x0f6f8f },
            { x: 2497, y: 2816, size: 1.5, color: 0x0f6f8f }, { x: 1552, y: 2339, size: 1.5, color: 0x0f6f8f },
            { x: 1448, y: 1417, size: 1.7, color: 0x0f6f8f }, { x: 2329, y: 904, size: 2.3, color: 0x0f6f8f },
            { x: 2899, y: 707, size: 2.3, color: 0x0f6f8f }, { x: 4640, y: 1033, size: 2, color: 0x0f6f8f },
            { x: 6081, y: 1408, size: 2.3, color: 0x1e4fd8 }, { x: 6012, y: 2193, size: 1.7, color: 0x1e4fd8 },
            { x: 4872, y: 3137, size: 2.4, color: 0x1e4fd8 }, { x: 3987, y: 3264, size: 2.1, color: 0x1e4fd8 },
            { x: 2424, y: 3295, size: 2.3, color: 0x1e4fd8 }, { x: 621, y: 2275, size: 2.7, color: 0x1e4fd8 },
            { x: 1047, y: 807, size: 2, color: 0x1e4fd8 }, { x: 1553, y: 591, size: 1.6, color: 0x1e4fd8 },
            { x: 2869, y: 208, size: 2, color: 0x1e4fd8 }, { x: 4141, y: 319, size: 2.4, color: 0x1e4fd8 },
            { x: 5417, y: 684, size: 2.1, color: 0x0f6f8f }, { x: 5360, y: 2160, size: 3.6, color: 0x1e4fd8 },
            { x: 5821, y: 780, size: 3.6, color: 0x0f6f8f }, { x: 1769, y: 3268, size: 3.6, color: 0x1e4fd8 },
            { x: 1479, y: 3107, size: 3.3, color: 0x1e4fd8 }, { x: 4952, y: 48, size: 2.9, color: 0x0f6f8f },
            { x: 6036, y: 2143, size: 2.8, color: 0x1e4fd8 }, { x: 4061, y: 3200, size: 3.6, color: 0x15a08a },
            { x: 6051, y: 1412, size: 3.1, color: 0x0f6f8f },
        ],
    },
    {   // MOVING: planets with their own moons circle the sun, small worlds far outside
        name: "Grand Orbit",
        planets: placeAt([
            sun(3200, 1800, 166, 0.7), orbiting(rock(0, 0, 35), 0, 1312, 739, -83, 4.5),
            orbiting(moon(0, 0, 16), 1, 173, 173, -14, 5.985), orbiting(moon(0, 0, 16), 1, 173, 173, -14, 9.126),
            orbiting(rock(0, 0, 35), 0, 1312, 739, -83, 6.071), orbiting(moon(0, 0, 16), 4, 165, 165, 14, 1.767),
            orbiting(moon(0, 0, 16), 4, 165, 165, 14, 4.909), orbiting(rock(0, 0, 35), 0, 1312, 739, -83, 7.641),
            orbiting(moon(0, 0, 19), 7, 169, 169, 18, 3.039), orbiting(moon(0, 0, 19), 7, 169, 169, 18, 6.18),
            orbiting(rock(0, 0, 38), 0, 1312, 739, -83, 9.212), orbiting(moon(0, 0, 18), 10, 178, 178, -19, 2.956),
            orbiting(moon(0, 0, 18), 10, 178, 178, -19, 6.097), orbiting(rock(0, 0, 25), 0, 2816, 1584, -204, 0.446),
            orbiting(rock(0, 0, 38), 0, 2816, 1584, -204, 1.231), orbiting(rock(0, 0, 28), 0, 2816, 1584, -204, 2.017),
            orbiting(rock(0, 0, 39), 0, 2816, 1584, -204, 2.802), orbiting(rock(0, 0, 25), 0, 2816, 1584, -204, 3.587),
            orbiting(rock(0, 0, 40), 0, 2816, 1584, -204, 4.373), orbiting(rock(0, 0, 32), 0, 2816, 1584, -204, 5.158),
            orbiting(rock(0, 0, 38), 0, 2816, 1584, -204, 5.944), rock(360, 293, 47),
            rock(6040, 293, 43), rock(6040, 3307, 40),
            rock(360, 3307, 40),
        ], 0),
        nebulas: [
            { x: 3200, y: 1800, size: 3.2, color: 0xc98a1b }, { x: 3400, y: 1693, size: 2.4, color: 0xc98a1b },
            { x: 3784, y: 1187, size: 2.5, color: 0xd84315 }, { x: 4375, y: 1617, size: 2.3, color: 0xd84315 },
            { x: 4351, y: 1985, size: 1.7, color: 0xd84315 }, { x: 4059, y: 2363, size: 1.9, color: 0xc98a1b },
            { x: 2991, y: 2488, size: 2, color: 0xd84315 }, { x: 2357, y: 2305, size: 1.6, color: 0xd84315 },
            { x: 1967, y: 1779, size: 2.5, color: 0xd84315 }, { x: 4123, y: 717, size: 2.1, color: 0x5b3cc4 },
            { x: 5007, y: 1419, size: 2, color: 0x5b3cc4 }, { x: 4428, y: 2745, size: 2.3, color: 0x5b3cc4 },
            { x: 2999, y: 3001, size: 2.1, color: 0x5b3cc4 }, { x: 1235, y: 2135, size: 2.7, color: 0x5b3cc4 },
            { x: 1565, y: 1383, size: 1.6, color: 0x5b3cc4 }, { x: 2964, y: 689, size: 1.7, color: 0x5b3cc4 },
            { x: 4724, y: 453, size: 2.7, color: 0x1e4fd8 }, { x: 5456, y: 671, size: 2.3, color: 0x1e4fd8 },
            { x: 5891, y: 1745, size: 1.7, color: 0x1e4fd8 }, { x: 5013, y: 3020, size: 2, color: 0x1e4fd8 },
            { x: 4443, y: 3153, size: 2, color: 0x1e4fd8 }, { x: 2492, y: 3267, size: 1.9, color: 0x1e4fd8 },
            { x: 1865, y: 3141, size: 1.7, color: 0x1e4fd8 }, { x: 279, y: 2244, size: 2.1, color: 0x1e4fd8 },
            { x: 291, y: 1991, size: 2.4, color: 0x1e4fd8 }, { x: 1293, y: 591, size: 2.1, color: 0x5b3cc4 },
            { x: 2559, y: 237, size: 2.1, color: 0x1e4fd8 }, { x: 6135, y: 1364, size: 2.9, color: 0x5b3cc4 },
            { x: 1752, y: 831, size: 2.8, color: 0x5b3cc4 }, { x: 2491, y: 2345, size: 3.2, color: 0x5b3cc4 },
            { x: 2208, y: 1237, size: 2.5, color: 0x1e4fd8 }, { x: 5867, y: 476, size: 2.9, color: 0x1e4fd8 },
            { x: 987, y: 1107, size: 2.8, color: 0xd84315 }, { x: 1241, y: 1228, size: 3.2, color: 0x5b3cc4 },
            { x: 1849, y: 212, size: 2.5, color: 0x1e4fd8 },
        ],
    },
    {   // two suns with a cluster of little worlds between them (number 240 of the 250)
        name: "Twin Suns",
        planets: [
            sun(2187, 1455, 172, 0.7), sun(4213, 2145, 172, 0.7), rock(5351, 513, 48), rock(1049, 3087, 48),
            rock(5239, 2876, 42), rock(1161, 724, 42), rock(5701, 1701, 39), rock(699, 1899, 39),
            rock(3328, 1869, 33), rock(3072, 1731, 33), moon(4544, 3051, 20), moon(1856, 549, 20),
            moon(3375, 1572, 17), moon(3025, 2028, 17), moon(4596, 749, 16), moon(1804, 2851, 16),
        ],
        nebulas: [
            { x: 3285, y: 1672, size: 1.9, color: 0x2e8b57 }, { x: 3795, y: 2317, size: 1.5, color: 0xc98a1b },
            { x: 4291, y: 2895, size: 2, color: 0xd84315 }, { x: 4963, y: 2853, size: 1.5, color: 0xd84315 },
            { x: 5143, y: 2891, size: 1.3, color: 0xd84315 }, { x: 5435, y: 2536, size: 2.1, color: 0xd84315 },
            { x: 5729, y: 1944, size: 1.3, color: 0xd84315 }, { x: 5577, y: 1845, size: 2.4, color: 0xd84315 },
            { x: 5580, y: 1083, size: 2, color: 0xd84315 }, { x: 5379, y: 963, size: 1.6, color: 0xd84315 },
            { x: 5056, y: 804, size: 2.4, color: 0x9c1c3a }, { x: 4668, y: 807, size: 1.6, color: 0xd84315 },
            { x: 4244, y: 895, size: 2.1, color: 0xc98a1b }, { x: 3688, y: 1496, size: 2.5, color: 0xc98a1b },
            { x: 3200, y: 1948, size: 1.9, color: 0x2e8b57 }, { x: 2384, y: 2416, size: 2.5, color: 0xc98a1b },
            { x: 2132, y: 2655, size: 1.6, color: 0xc98a1b }, { x: 1477, y: 2780, size: 2.3, color: 0xd84315 },
            { x: 1203, y: 2864, size: 2.3, color: 0x9c1c3a }, { x: 1115, y: 2579, size: 1.7, color: 0xd84315 },
            { x: 991, y: 2339, size: 1.7, color: 0xd84315 }, { x: 812, y: 1749, size: 2.5, color: 0xd84315 },
            { x: 828, y: 1245, size: 2.3, color: 0x9c1c3a }, { x: 1149, y: 872, size: 2.3, color: 0x9c1c3a },
            { x: 1313, y: 767, size: 2.5, color: 0x9c1c3a }, { x: 1839, y: 817, size: 1.6, color: 0xd84315 },
            { x: 2451, y: 944, size: 2.1, color: 0xc98a1b }, { x: 2976, y: 1375, size: 1.7, color: 0xc98a1b },
            { x: 901, y: 1379, size: 2.9, color: 0xd84315 }, { x: 5109, y: 2421, size: 3.9, color: 0xd84315 },
            { x: 547, y: 2887, size: 2.4, color: 0x9c1c3a }, { x: 3439, y: 1883, size: 3.5, color: 0x2e8b57 },
            { x: 4401, y: 2447, size: 3.6, color: 0xc98a1b }, { x: 3076, y: 216, size: 3.5, color: 0xd84315 },
            { x: 2755, y: 1620, size: 3.5, color: 0x2e8b57 }, { x: 5880, y: 2329, size: 4, color: 0x9c1c3a },
            { x: 5832, y: 352, size: 2.5, color: 0x9c1c3a }, { x: 5847, y: 1281, size: 2.9, color: 0x9c1c3a },
        ],
    },
    {   // two light giants, planets on a figure eight around them (number 172 of the 250)
        name: "Violet Eight",
        planets: [
            gas(2152, 2027, 116, 0.55), gas(4248, 1573, 116, 0.55), rock(2929, 1885, 64), rock(3471, 1715, 64),
            rock(5463, 695, 62), rock(937, 2905, 62), rock(3172, 1648, 50), rock(3228, 1952, 50),
            rock(4621, 3068, 40), rock(1779, 532, 40), rock(5759, 1892, 35), rock(641, 1708, 35),
            rock(4557, 793, 27), rock(1843, 2807, 27), moon(5253, 2872, 15), moon(1147, 728, 15),
        ],
        nebulas: [
            { x: 3381, y: 2152, size: 1.6, color: 0x1e4fd8 }, { x: 3865, y: 2445, size: 1.7, color: 0x5b3cc4 },
            { x: 4575, y: 2900, size: 1.6, color: 0x8a2be2 }, { x: 4947, y: 2792, size: 2.7, color: 0x8a2be2 },
            { x: 5092, y: 2871, size: 1.9, color: 0xc2185b }, { x: 5327, y: 2620, size: 2.4, color: 0x8a2be2 },
            { x: 5533, y: 2159, size: 2.3, color: 0x8a2be2 }, { x: 5507, y: 1644, size: 1.5, color: 0x8a2be2 },
            { x: 5580, y: 999, size: 2.7, color: 0xc2185b }, { x: 5159, y: 989, size: 1.6, color: 0x8a2be2 },
            { x: 4971, y: 736, size: 1.5, color: 0x8a2be2 }, { x: 4343, y: 937, size: 2.3, color: 0x8a2be2 },
            { x: 4296, y: 984, size: 1.3, color: 0x8a2be2 }, { x: 3460, y: 1496, size: 1.7, color: 0x1e4fd8 },
            { x: 3160, y: 1689, size: 1.7, color: 0x1e4fd8 }, { x: 2449, y: 2399, size: 2.5, color: 0x5b3cc4 },
            { x: 2109, y: 2851, size: 2.3, color: 0x8a2be2 }, { x: 1753, y: 2897, size: 2, color: 0x8a2be2 },
            { x: 1097, y: 2948, size: 2.1, color: 0xc2185b }, { x: 929, y: 2587, size: 1.5, color: 0xc2185b },
            { x: 688, y: 2140, size: 2, color: 0x8a2be2 }, { x: 676, y: 1691, size: 1.7, color: 0x8a2be2 },
            { x: 939, y: 1357, size: 2.1, color: 0x8a2be2 }, { x: 1187, y: 707, size: 2.3, color: 0xc2185b },
            { x: 1609, y: 627, size: 2.5, color: 0x8a2be2 }, { x: 2043, y: 800, size: 1.7, color: 0x5b3cc4 },
            { x: 2512, y: 991, size: 1.6, color: 0x5b3cc4 }, { x: 2861, y: 1608, size: 1.9, color: 0x1e4fd8 },
            { x: 1296, y: 1732, size: 3.1, color: 0x8a2be2 }, { x: 624, y: 1915, size: 3.6, color: 0x8a2be2 },
            { x: 2337, y: 2397, size: 3.1, color: 0x5b3cc4 }, { x: 5989, y: 1219, size: 3.9, color: 0xc2185b },
            { x: 3515, y: 2741, size: 3.2, color: 0x5b3cc4 }, { x: 6271, y: 1275, size: 3.5, color: 0xc2185b },
            { x: 5852, y: 2827, size: 3.5, color: 0xc2185b }, { x: 5257, y: 1052, size: 3.7, color: 0x8a2be2 },
            { x: 1211, y: 629, size: 3.9, color: 0xc2185b }, { x: 6040, y: 2931, size: 2.5, color: 0xc2185b },
        ],
    },
    {   // giant head on the left, a tail of planets that shrink (number 116 of the 250)
        name: "Golden Comet",
        planets: [
            gas(1724, 1248, 150, 0.4), rock(2569, 1679, 65), rock(3220, 1271, 65), rock(3331, 797, 65),
            rock(5245, 767, 51), rock(2677, 1243, 50), rock(6048, 2568, 49), rock(3075, 1860, 48),
            rock(3568, 2088, 41), rock(4060, 2320, 40), rock(4779, 1133, 40), rock(3732, 1419, 39),
            rock(4273, 1456, 30), rock(1601, 2577, 26), iron(2435, 3337, 26, 1.3), rock(2063, 3080, 25),
            moon(4819, 1469, 21), moon(5573, 2863, 19), moon(5884, 1604, 17), moon(5344, 1565, 16),
            moon(4576, 2451, 15), moon(5047, 2773, 15),
        ],
        nebulas: [
            { x: 1736, y: 1163, size: 1.9, color: 0xc98a1b }, { x: 1925, y: 1204, size: 2.1, color: 0xd84315 },
            { x: 2069, y: 1427, size: 1.5, color: 0xc98a1b }, { x: 2241, y: 1535, size: 1.6, color: 0xc98a1b },
            { x: 2459, y: 1460, size: 2, color: 0xc98a1b }, { x: 2647, y: 1504, size: 2.4, color: 0xc98a1b },
            { x: 2892, y: 1321, size: 1.6, color: 0xc98a1b }, { x: 3077, y: 1376, size: 2.4, color: 0xc98a1b },
            { x: 3248, y: 1492, size: 1.6, color: 0xc98a1b }, { x: 3436, y: 1537, size: 2.5, color: 0x9c1c3a },
            { x: 3592, y: 1708, size: 2.5, color: 0xc98a1b }, { x: 3720, y: 1997, size: 1.5, color: 0x9c1c3a },
            { x: 3943, y: 1904, size: 1.9, color: 0x9c1c3a }, { x: 4040, y: 2312, size: 1.9, color: 0x9c1c3a },
            { x: 4255, y: 2251, size: 1.9, color: 0x9c1c3a }, { x: 4480, y: 2148, size: 1.5, color: 0x9c1c3a },
            { x: 4851, y: 1453, size: 1.6, color: 0x9c1c3a }, { x: 4851, y: 2257, size: 1.5, color: 0x9c1c3a },
            { x: 5107, y: 2028, size: 2.3, color: 0x9c1c3a }, { x: 5436, y: 1499, size: 1.7, color: 0xc2185b },
            { x: 5571, y: 1763, size: 2.4, color: 0xc2185b }, { x: 5588, y: 2499, size: 1.5, color: 0xc2185b },
            { x: 5820, y: 2365, size: 1.6, color: 0xc2185b }, { x: 6175, y: 1733, size: 2.1, color: 0xc2185b },
            { x: 2415, y: 967, size: 1.5, color: 0xc98a1b }, { x: 991, y: 1524, size: 1.9, color: 0xd84315 },
            { x: 2457, y: 1747, size: 2, color: 0xc98a1b }, { x: 4309, y: 2029, size: 1.3, color: 0x9c1c3a },
            { x: 3631, y: 169, size: 1.7, color: 0xc98a1b }, { x: 3327, y: 3029, size: 1.9, color: 0x9c1c3a },
            { x: 5755, y: 569, size: 1.6, color: 0x9c1c3a }, { x: 1725, y: 3040, size: 1.9, color: 0xc98a1b },
            { x: 4055, y: 608, size: 1.6, color: 0xc98a1b }, { x: 2653, y: 1333, size: 2.7, color: 0xc98a1b },
            { x: 3248, y: 2996, size: 2.9, color: 0x9c1c3a }, { x: 425, y: 207, size: 3.2, color: 0xd84315 },
            { x: 1623, y: 447, size: 2.4, color: 0xd84315 }, { x: 2159, y: 587, size: 3.7, color: 0xc98a1b },
            { x: 904, y: 2676, size: 3.1, color: 0xd84315 }, { x: 4096, y: 2221, size: 2.5, color: 0x9c1c3a },
            { x: 3253, y: 255, size: 3.2, color: 0xc98a1b }, { x: 916, y: 1228, size: 3.7, color: 0xd84315 },
            { x: 4243, y: 3149, size: 2.7, color: 0x9c1c3a },
        ],
    },
    {   // the same idea in cold colours, with a tighter tail (number 184 of the 250)
        name: "Blue Comet",
        planets: [
            gas(1608, 1561, 154, 0.5), rock(2885, 1981, 65), rock(2381, 1783, 64), rock(2444, 1479, 53),
            rock(2984, 1500, 47), rock(3388, 2183, 40), rock(3525, 1519, 38), rock(3889, 2389, 36),
            rock(1864, 2780, 31), rock(4072, 1507, 29), iron(4709, 2717, 29, 1.25), rock(5663, 1215, 29),
            moon(4621, 1484, 21), moon(5137, 1619, 19), moon(2092, 903, 19), moon(4925, 2716, 18),
            moon(1215, 2928, 18), moon(5392, 3024, 17), moon(4380, 2649, 16), moon(4612, 819, 16),
            moon(4316, 3136, 16), moon(5677, 1640, 15),
        ],
        nebulas: [
            { x: 1472, y: 1571, size: 2.1, color: 0x0f6f8f }, { x: 1705, y: 1393, size: 1.3, color: 0x15a08a },
            { x: 1855, y: 1629, size: 2, color: 0x0f6f8f }, { x: 2025, y: 1760, size: 2.1, color: 0x0f6f8f },
            { x: 2273, y: 1515, size: 2, color: 0x0f6f8f }, { x: 2471, y: 1512, size: 2.1, color: 0x0f6f8f },
            { x: 2580, y: 1939, size: 1.5, color: 0x0f6f8f }, { x: 2839, y: 1647, size: 2.3, color: 0x5b3cc4 },
            { x: 2981, y: 1908, size: 2.3, color: 0x0f6f8f }, { x: 3144, y: 2077, size: 2.4, color: 0x5b3cc4 },
            { x: 3453, y: 1532, size: 2.4, color: 0x0f6f8f }, { x: 3523, y: 2157, size: 2, color: 0x5b3cc4 },
            { x: 3863, y: 1461, size: 2.3, color: 0x5b3cc4 }, { x: 3995, y: 1783, size: 2.3, color: 0x5b3cc4 },
            { x: 4105, y: 2204, size: 1.3, color: 0x5b3cc4 }, { x: 4368, y: 1883, size: 2.1, color: 0x5b3cc4 },
            { x: 4621, y: 1612, size: 1.5, color: 0x5b3cc4 }, { x: 4724, y: 2073, size: 1.6, color: 0xc2185b },
            { x: 4804, y: 2640, size: 1.7, color: 0xc2185b }, { x: 5235, y: 1515, size: 2.1, color: 0xc2185b },
            { x: 5153, y: 2864, size: 1.9, color: 0xc2185b }, { x: 5564, y: 1827, size: 1.6, color: 0xc2185b },
            { x: 5569, y: 2760, size: 2.5, color: 0xc2185b }, { x: 5963, y: 1812, size: 1.5, color: 0xc2185b },
            { x: 951, y: 3185, size: 1.5, color: 0x0f6f8f }, { x: 1505, y: 1779, size: 1.9, color: 0x15a08a },
            { x: 6296, y: 2361, size: 1.5, color: 0xc2185b }, { x: 2789, y: 323, size: 2.3, color: 0x0f6f8f },
            { x: 1180, y: 2525, size: 2, color: 0x0f6f8f }, { x: 5455, y: 1340, size: 1.9, color: 0xc2185b },
            { x: 1823, y: 521, size: 2.3, color: 0x15a08a }, { x: 3412, y: 2231, size: 1.7, color: 0x5b3cc4 },
            { x: 5604, y: 1325, size: 1.9, color: 0xc2185b }, { x: 2711, y: 1244, size: 2.9, color: 0x0f6f8f },
            { x: 1277, y: 3408, size: 3.3, color: 0x0f6f8f }, { x: 4112, y: 641, size: 3.9, color: 0x0f6f8f },
            { x: 5337, y: 1143, size: 3.9, color: 0xc2185b }, { x: 5896, y: 3004, size: 3.2, color: 0xc2185b },
            { x: 3099, y: 1044, size: 3.6, color: 0x0f6f8f }, { x: 655, y: 1137, size: 3.7, color: 0x15a08a },
            { x: 4752, y: 1929, size: 4, color: 0x5b3cc4 }, { x: 4628, y: 1311, size: 3.2, color: 0x5b3cc4 },
            { x: 2679, y: 1029, size: 2.9, color: 0x0f6f8f },
        ],
    },
    {   // tiny heavy core, a ring of moons, a giant in every corner (number 45 of the 250)
        name: "Event Horizon",
        planets: [
            gas(1135, 3219, 126, 0.45), gas(5265, 381, 126, 0.45), gas(659, 401, 105, 0.55), gas(5741, 3199, 105, 0.55),
            rock(415, 1796, 56), rock(5985, 1804, 56), rock(3976, 2308, 35), rock(3132, 1297, 34),
            rock(3973, 1915, 33), rock(4392, 1640, 30), rock(3739, 1191, 29), iron(3200, 1800, 26, 1.3),
            moon(2396, 2155, 20), moon(1635, 2011, 20), moon(3933, 1477, 20), moon(2577, 2505, 19),
            moon(2471, 1323, 19), moon(3263, 2265, 17), moon(2408, 1683, 16),
        ],
        nebulas: [
            { x: 4456, y: 1631, size: 1.9, color: 0x15a08a }, { x: 4409, y: 1859, size: 2.1, color: 0x15a08a },
            { x: 4216, y: 2079, size: 1.9, color: 0x15a08a }, { x: 3901, y: 2265, size: 2.1, color: 0x15a08a },
            { x: 3503, y: 2395, size: 1.6, color: 0x4aa3df }, { x: 3067, y: 2453, size: 1.9, color: 0x4aa3df },
            { x: 2647, y: 2433, size: 1.6, color: 0x4aa3df }, { x: 2293, y: 2337, size: 1.5, color: 0x5b3cc4 },
            { x: 2049, y: 2176, size: 2.1, color: 0x4aa3df }, { x: 1944, y: 1969, size: 1.9, color: 0x5b3cc4 },
            { x: 1991, y: 1741, size: 1.6, color: 0x5b3cc4 }, { x: 2184, y: 1521, size: 1.5, color: 0x5b3cc4 },
            { x: 2499, y: 1335, size: 2, color: 0xc2185b }, { x: 2897, y: 1205, size: 2.1, color: 0xc2185b },
            { x: 3333, y: 1147, size: 2.1, color: 0xc2185b }, { x: 3753, y: 1167, size: 2.1, color: 0xc2185b },
            { x: 4107, y: 1263, size: 1.7, color: 0xc2185b }, { x: 4351, y: 1424, size: 1.9, color: 0x15a08a },
            { x: 6332, y: 301, size: 2.1, color: 0xc2185b }, { x: 1039, y: 3595, size: 1.9, color: 0x4aa3df },
            { x: 6233, y: 3468, size: 1.5, color: 0x15a08a }, { x: 23, y: 1220, size: 2.3, color: 0x5b3cc4 },
            { x: 5849, y: 1709, size: 1.6, color: 0x15a08a }, { x: 560, y: 1687, size: 1.6, color: 0x5b3cc4 },
            { x: 5485, y: 271, size: 2.4, color: 0xc2185b }, { x: 1039, y: 2749, size: 2.3, color: 0x4aa3df },
            { x: 5348, y: 525, size: 1.6, color: 0xc2185b }, { x: 331, y: 2852, size: 1.6, color: 0x4aa3df },
            { x: 6107, y: 1304, size: 2.3, color: 0x15a08a }, { x: 719, y: 1475, size: 2.5, color: 0x5b3cc4 },
            { x: 6280, y: 2281, size: 1.3, color: 0x15a08a }, { x: 1247, y: 3557, size: 2.1, color: 0x5b3cc4 },
            { x: 5673, y: 1080, size: 3.1, color: 0x15a08a }, { x: 6247, y: 349, size: 2.8, color: 0xc2185b },
            { x: 312, y: 2795, size: 2.8, color: 0x4aa3df }, { x: 3004, y: 1507, size: 3.3, color: 0x5b3cc4 },
            { x: 6295, y: 2807, size: 3.2, color: 0x15a08a }, { x: 6117, y: 3180, size: 3.9, color: 0x15a08a },
            { x: 2472, y: 2936, size: 3.2, color: 0x4aa3df }, { x: 2189, y: 2357, size: 2.5, color: 0x4aa3df },
            { x: 2089, y: 1907, size: 2.9, color: 0x5b3cc4 }, { x: 629, y: 1292, size: 4, color: 0x5b3cc4 },
        ],
    },
    {   // tiny heavy core inside a glowing ring (number 198 of the 250)
        name: "Ember Ring",
        planets: [
            rock(824, 3169, 62), rock(5576, 431, 62), rock(3945, 1619, 39), rock(2924, 1113, 38),
            rock(1228, 1763, 37), rock(5172, 1837, 37), rock(2432, 1075, 36), rock(3565, 2712, 35),
            rock(3461, 1293, 35), rock(939, 380, 35), rock(5461, 3220, 35), rock(2199, 1284, 34),
            rock(4599, 2520, 33), rock(3776, 2344, 32), rock(2349, 1632, 30), iron(3200, 1800, 28, 1.25),
            moon(4036, 1965, 21), moon(2928, 2328, 16), moon(2295, 2020, 15),
        ],
        nebulas: [
            { x: 4327, y: 2380, size: 1.5, color: 0xc98a1b }, { x: 4157, y: 2540, size: 1.9, color: 0xd84315 },
            { x: 3875, y: 2611, size: 2, color: 0xd84315 }, { x: 3509, y: 2583, size: 1.6, color: 0xc98a1b },
            { x: 3107, y: 2461, size: 1.5, color: 0xc98a1b }, { x: 2716, y: 2260, size: 1.6, color: 0xc98a1b },
            { x: 2383, y: 2003, size: 1.9, color: 0xc98a1b }, { x: 2149, y: 1721, size: 2.1, color: 0x9c1c3a },
            { x: 2041, y: 1449, size: 1.9, color: 0x9c1c3a }, { x: 2073, y: 1220, size: 2.3, color: 0xc2185b },
            { x: 2243, y: 1060, size: 2, color: 0x9c1c3a }, { x: 2525, y: 989, size: 1.7, color: 0xc2185b },
            { x: 2891, y: 1017, size: 1.9, color: 0xc2185b }, { x: 3293, y: 1139, size: 1.7, color: 0xc2185b },
            { x: 3684, y: 1340, size: 1.7, color: 0xc2185b }, { x: 4017, y: 1597, size: 1.5, color: 0xd84315 },
            { x: 4251, y: 1879, size: 1.9, color: 0xd84315 }, { x: 4359, y: 2151, size: 1.6, color: 0xd84315 },
            { x: 5151, y: 475, size: 2.3, color: 0xc2185b }, { x: 760, y: 543, size: 2.1, color: 0xc2185b },
            { x: 6304, y: 3303, size: 2.4, color: 0xd84315 }, { x: 755, y: 3545, size: 1.3, color: 0xc98a1b },
            { x: 5525, y: 1981, size: 1.5, color: 0xd84315 }, { x: 568, y: 849, size: 2.8, color: 0x9c1c3a },
            { x: 5137, y: 3459, size: 2.8, color: 0xd84315 }, { x: 745, y: 3587, size: 1.7, color: 0xc98a1b },
            { x: 5404, y: 323, size: 2, color: 0xc2185b }, { x: 64, y: 3579, size: 1.9, color: 0xc98a1b },
            { x: 6341, y: 1869, size: 2, color: 0xd84315 }, { x: 721, y: 1693, size: 1.3, color: 0x9c1c3a },
            { x: 5837, y: 1581, size: 2.3, color: 0xd84315 }, { x: 1048, y: 1188, size: 1.9, color: 0x9c1c3a },
            { x: 2060, y: 1753, size: 4, color: 0x9c1c3a }, { x: 5629, y: 2389, size: 3.2, color: 0xd84315 },
            { x: 5983, y: 2384, size: 3.1, color: 0xd84315 }, { x: 1052, y: 3284, size: 3.2, color: 0xc98a1b },
            { x: 6397, y: 1132, size: 2.4, color: 0xd84315 }, { x: 1764, y: 2629, size: 3.7, color: 0xc98a1b },
            { x: 3363, y: 447, size: 3.2, color: 0xc2185b }, { x: 5215, y: 583, size: 3.3, color: 0xc2185b },
            { x: 119, y: 2757, size: 3.2, color: 0xc98a1b }, { x: 1036, y: 1288, size: 3.9, color: 0x9c1c3a },
        ],
    },
    {   // two arms of planets spiral out of a giant (number 123 of the 250)
        name: "Whirlpool",
        planets: [
            gas(3200, 1800, 122, 0.55), rock(3156, 2205, 65), rock(3801, 1620, 63), rock(4236, 1788, 51),
            rock(2699, 2331, 50), rock(2643, 1575, 47), rock(2665, 1280, 47), rock(1460, 1987, 42),
            rock(2063, 2273, 37), rock(3560, 2905, 34), rock(4481, 2129, 31), rock(1132, 1497, 29),
            rock(4699, 940, 28), rock(3056, 997, 26), rock(3768, 889, 26), rock(4353, 2564, 25),
            moon(2776, 3187, 20), moon(1277, 876, 20), moon(5548, 1313, 19),
        ],
        nebulas: [
            { x: 3892, y: 1588, size: 1.9, color: 0x5b3cc4 }, { x: 3873, y: 1768, size: 1.6, color: 0xc2185b },
            { x: 4273, y: 1709, size: 2.3, color: 0x5b3cc4 }, { x: 4340, y: 2116, size: 1.3, color: 0xc2185b },
            { x: 4496, y: 2489, size: 2, color: 0xc2185b }, { x: 4224, y: 2704, size: 1.5, color: 0xc2185b },
            { x: 3732, y: 3047, size: 2, color: 0xc2185b }, { x: 3329, y: 3056, size: 2.1, color: 0xc2185b },
            { x: 2364, y: 3228, size: 1.7, color: 0xc2185b }, { x: 3199, y: 2273, size: 2.1, color: 0xc2185b },
            { x: 3000, y: 2180, size: 2.3, color: 0xc2185b }, { x: 2533, y: 2396, size: 1.9, color: 0x15a08a },
            { x: 2117, y: 2249, size: 2.4, color: 0x15a08a }, { x: 1613, y: 2224, size: 1.5, color: 0x15a08a },
            { x: 1420, y: 2061, size: 1.6, color: 0x15a08a }, { x: 1256, y: 1349, size: 2.1, color: 0x15a08a },
            { x: 1055, y: 1109, size: 2.1, color: 0x4aa3df }, { x: 1563, y: 669, size: 2, color: 0x15a08a },
            { x: 2687, y: 1711, size: 1.6, color: 0x15a08a }, { x: 2519, y: 1215, size: 2.4, color: 0x4aa3df },
            { x: 2853, y: 1164, size: 1.5, color: 0x4aa3df }, { x: 3136, y: 947, size: 1.6, color: 0x4aa3df },
            { x: 3596, y: 811, size: 2.1, color: 0x5b3cc4 }, { x: 4049, y: 883, size: 2.3, color: 0x4aa3df },
            { x: 4617, y: 997, size: 1.7, color: 0x5b3cc4 }, { x: 5093, y: 997, size: 1.7, color: 0x5b3cc4 },
            { x: 5525, y: 1255, size: 2.3, color: 0x5b3cc4 }, { x: 3200, y: 1800, size: 3.2, color: 0x5b3cc4 },
            { x: 3381, y: 1463, size: 3.1, color: 0x4aa3df }, { x: 3395, y: 93, size: 2.8, color: 0x5b3cc4 },
            { x: 399, y: 44, size: 2.8, color: 0x4aa3df }, { x: 4571, y: 3245, size: 4, color: 0xc2185b },
            { x: 6347, y: 2873, size: 2.8, color: 0x5b3cc4 }, { x: 2471, y: 2487, size: 2.5, color: 0x15a08a },
            { x: 3884, y: 3277, size: 2.8, color: 0xc2185b }, { x: 1317, y: 513, size: 3.3, color: 0x4aa3df },
            { x: 6392, y: 1464, size: 3.3, color: 0x5b3cc4 }, { x: 1627, y: 2277, size: 3.1, color: 0x15a08a },
        ],
    },
    {   // five giants with moons around one normal planet (number 145 of the 250)
        name: "Court of Giants",
        planets: [
            gas(4171, 2480, 151, 0.45), gas(4951, 1701, 145, 0.6), gas(2355, 2519, 141, 0.5), gas(1865, 1367, 120, 0.55),
            gas(3671, 979, 109, 0.5), rock(3200, 1800, 63), moon(2769, 2752, 21), moon(5196, 879, 20),
            moon(4173, 469, 19), moon(3665, 2785, 19), moon(3924, 1395, 18), moon(4649, 2707, 18),
            moon(1820, 2461, 18), moon(1348, 1512, 17), moon(1880, 852, 17), moon(3353, 651, 16),
            moon(4011, 2049, 16), moon(4816, 2171, 15), moon(2177, 1840, 15),
        ],
        nebulas: [
            { x: 3439, y: 629, size: 2.9, color: 0x5b3cc4 }, { x: 3448, y: 895, size: 3.2, color: 0x4aa3df },
            { x: 3548, y: 499, size: 2.4, color: 0x5b3cc4 }, { x: 3457, y: 1203, size: 2, color: 0x4aa3df },
            { x: 3625, y: 613, size: 2, color: 0x5b3cc4 }, { x: 4823, y: 1349, size: 3.1, color: 0x5b3cc4 },
            { x: 5276, y: 1453, size: 2.9, color: 0x5b3cc4 }, { x: 4784, y: 1463, size: 2.5, color: 0x5b3cc4 },
            { x: 4504, y: 1692, size: 2.1, color: 0xc2185b }, { x: 4615, y: 1339, size: 2.9, color: 0x5b3cc4 },
            { x: 3939, y: 2851, size: 2.1, color: 0xc2185b }, { x: 3876, y: 2328, size: 2.7, color: 0xc2185b },
            { x: 4004, y: 2557, size: 2.8, color: 0xc2185b }, { x: 4029, y: 2675, size: 2.7, color: 0xc2185b },
            { x: 4135, y: 2820, size: 1.6, color: 0xc2185b }, { x: 2161, y: 2463, size: 1.6, color: 0x15a08a },
            { x: 2697, y: 2483, size: 2.1, color: 0x15a08a }, { x: 2084, y: 2208, size: 3.1, color: 0x15a08a },
            { x: 2193, y: 2269, size: 2, color: 0x15a08a }, { x: 2229, y: 2861, size: 2.7, color: 0x15a08a },
            { x: 1871, y: 1621, size: 2.5, color: 0x15a08a }, { x: 1717, y: 1408, size: 1.9, color: 0x15a08a },
            { x: 1495, y: 1160, size: 2.5, color: 0x4aa3df }, { x: 1459, y: 1475, size: 2.3, color: 0x4aa3df },
            { x: 2308, y: 1120, size: 2.3, color: 0x4aa3df }, { x: 5443, y: 861, size: 1.5, color: 0x5b3cc4 },
            { x: 1884, y: 2393, size: 1.6, color: 0x15a08a }, { x: 5332, y: 3503, size: 2, color: 0xc2185b },
            { x: 3685, y: 2485, size: 2.4, color: 0xc2185b }, { x: 5337, y: 716, size: 1.9, color: 0x5b3cc4 },
            { x: 3103, y: 805, size: 2, color: 0x5b3cc4 }, { x: 3568, y: 2827, size: 2.3, color: 0xc2185b },
            { x: 4365, y: 2440, size: 1.5, color: 0xc2185b }, { x: 4805, y: 3269, size: 2.3, color: 0xc2185b },
            { x: 3416, y: 485, size: 1.5, color: 0x5b3cc4 }, { x: 5025, y: 1289, size: 3.5, color: 0x5b3cc4 },
            { x: 2589, y: 977, size: 4, color: 0x5b3cc4 }, { x: 2028, y: 436, size: 2.5, color: 0x4aa3df },
            { x: 5209, y: 2519, size: 3.7, color: 0xc2185b }, { x: 6077, y: 1077, size: 2.7, color: 0xc2185b },
            { x: 3767, y: 3505, size: 2.9, color: 0xc2185b }, { x: 5432, y: 1407, size: 2.8, color: 0x5b3cc4 },
            { x: 3100, y: 3345, size: 2.7, color: 0xc2185b }, { x: 2028, y: 1921, size: 3.6, color: 0x15a08a },
            { x: 1392, y: 3073, size: 3.5, color: 0x15a08a },
        ],
    },
    {   // a sun surrounded by planets that each have moons (number 17 of the 250)
        name: "Crown of Moons",
        planets: [
            sun(3200, 1800, 125, 0.7), rock(5076, 1941, 63), rock(3975, 1047, 57), rock(1659, 2224, 56),
            rock(3472, 2873, 55), rock(1665, 1093, 51), moon(3593, 639, 21), moon(2879, 1224, 21),
            moon(1531, 2536, 20), moon(4340, 671, 19), moon(3688, 3221, 19), moon(2769, 2223, 19),
            moon(5427, 1965, 18), moon(4701, 2032, 18), moon(3185, 2956, 18), moon(1692, 1757, 17),
            moon(1951, 1256, 17), moon(1379, 908, 17), moon(3889, 1284, 17), moon(3587, 2467, 17),
            moon(3735, 2033, 16),
        ],
        nebulas: [
            { x: 1592, y: 1947, size: 1.6, color: 0xc2185b }, { x: 1707, y: 2239, size: 2, color: 0xc2185b },
            { x: 1751, y: 2229, size: 1.6, color: 0xc2185b }, { x: 1800, y: 1941, size: 1.7, color: 0xc2185b },
            { x: 1873, y: 845, size: 1.5, color: 0xc98a1b }, { x: 1523, y: 872, size: 2.3, color: 0xc98a1b },
            { x: 1379, y: 867, size: 1.7, color: 0xd84315 }, { x: 1360, y: 1177, size: 2.4, color: 0xd84315 },
            { x: 3737, y: 859, size: 1.5, color: 0xc98a1b }, { x: 3927, y: 673, size: 2.5, color: 0xc98a1b },
            { x: 3685, y: 531, size: 2, color: 0xc98a1b }, { x: 3636, y: 1115, size: 1.6, color: 0xd84315 },
            { x: 4867, y: 1643, size: 2.4, color: 0xd84315 }, { x: 5441, y: 1751, size: 2.3, color: 0xd84315 },
            { x: 5323, y: 1880, size: 2.3, color: 0xd84315 }, { x: 5252, y: 2032, size: 1.5, color: 0xc2185b },
            { x: 3564, y: 2620, size: 2.4, color: 0x8a2be2 }, { x: 3744, y: 2565, size: 2.4, color: 0x8a2be2 },
            { x: 3616, y: 2891, size: 2.3, color: 0x8a2be2 }, { x: 3212, y: 2801, size: 2.3, color: 0xc2185b },
            { x: 3896, y: 71, size: 2.3, color: 0xc98a1b }, { x: 3277, y: 2420, size: 2.1, color: 0xc2185b },
            { x: 5768, y: 1488, size: 2.4, color: 0xd84315 }, { x: 1475, y: 1055, size: 2, color: 0xd84315 },
            { x: 683, y: 2793, size: 1.6, color: 0x8a2be2 }, { x: 940, y: 1605, size: 1.3, color: 0xc2185b },
            { x: 273, y: 192, size: 1.7, color: 0xd84315 }, { x: 4040, y: 2383, size: 2.4, color: 0xc2185b },
            { x: 5540, y: 9, size: 3.3, color: 0xc98a1b }, { x: 4193, y: 267, size: 3.5, color: 0xc98a1b },
            { x: 859, y: 2104, size: 3.7, color: 0xc2185b }, { x: 5425, y: 2877, size: 2.9, color: 0x8a2be2 },
            { x: 4215, y: 3280, size: 3.6, color: 0x8a2be2 }, { x: 1883, y: 2563, size: 2.9, color: 0x8a2be2 },
            { x: 2423, y: 3364, size: 3.7, color: 0x8a2be2 }, { x: 4620, y: 2735, size: 4, color: 0x8a2be2 },
            { x: 1957, y: 872, size: 3.9, color: 0xd84315 }, { x: 4441, y: 2412, size: 3.3, color: 0xc2185b },
        ],
    },
    {   // six petals of planets around a sun (number 217 of the 250)
        name: "Blue Lotus",
        planets: [
            sun(3200, 1800, 122, 0.75), rock(612, 1663, 65), rock(5640, 1301, 53), rock(1780, 593, 49),
            rock(5497, 2580, 41), rock(4247, 1657, 38), rock(3533, 3228, 38), rock(1392, 2835, 36),
            rock(2345, 2247, 35), rock(4013, 2284, 33), rock(4087, 336, 30), rock(2768, 1117, 28),
            rock(3167, 2547, 28), rock(2168, 1611, 27), rock(3692, 1137, 26), moon(2797, 693, 20),
            moon(4373, 919, 19), moon(1528, 1303, 18), moon(4353, 2691, 17), moon(1517, 2283, 16),
            moon(5067, 1808, 16), moon(2784, 2899, 15),
        ],
        nebulas: [
            { x: 2523, y: 2209, size: 1.6, color: 0x4aa3df }, { x: 2289, y: 2323, size: 2, color: 0x1e4fd8 },
            { x: 1749, y: 2285, size: 2.5, color: 0x1e4fd8 }, { x: 1643, y: 2397, size: 2.5, color: 0x0f6f8f },
            { x: 1316, y: 2640, size: 2.3, color: 0x0f6f8f }, { x: 2396, y: 1687, size: 1.7, color: 0x4aa3df },
            { x: 2077, y: 1664, size: 2.4, color: 0x1e4fd8 }, { x: 1769, y: 1517, size: 1.6, color: 0x1e4fd8 },
            { x: 1191, y: 1612, size: 1.5, color: 0x0f6f8f }, { x: 825, y: 1565, size: 2.1, color: 0x0f6f8f },
            { x: 2868, y: 1205, size: 2, color: 0x1e4fd8 }, { x: 2701, y: 1151, size: 1.9, color: 0x1e4fd8 },
            { x: 2440, y: 1012, size: 1.9, color: 0x1e4fd8 }, { x: 2425, y: 777, size: 1.7, color: 0x0f6f8f },
            { x: 2168, y: 457, size: 1.5, color: 0x0f6f8f }, { x: 3543, y: 1320, size: 1.5, color: 0x1e4fd8 },
            { x: 3791, y: 1117, size: 1.3, color: 0x1e4fd8 }, { x: 3980, y: 1076, size: 1.9, color: 0x1e4fd8 },
            { x: 4083, y: 736, size: 2.3, color: 0x0f6f8f }, { x: 4183, y: 543, size: 1.7, color: 0x0f6f8f },
            { x: 3953, y: 1708, size: 2.4, color: 0x4aa3df }, { x: 4249, y: 1764, size: 1.7, color: 0x1e4fd8 },
            { x: 4788, y: 1651, size: 2, color: 0x1e4fd8 }, { x: 5251, y: 1680, size: 1.9, color: 0x1e4fd8 },
            { x: 5497, y: 1595, size: 1.6, color: 0x0f6f8f }, { x: 3773, y: 2135, size: 2.1, color: 0x1e4fd8 },
            { x: 4004, y: 2260, size: 2.4, color: 0x1e4fd8 }, { x: 4447, y: 2535, size: 1.7, color: 0x0f6f8f },
            { x: 4648, y: 2641, size: 1.7, color: 0x0f6f8f }, { x: 4968, y: 2561, size: 2.1, color: 0x0f6f8f },
            { x: 3268, y: 2225, size: 1.9, color: 0x4aa3df }, { x: 3073, y: 2488, size: 1.7, color: 0x1e4fd8 },
            { x: 3057, y: 2755, size: 2.1, color: 0x0f6f8f }, { x: 3229, y: 2816, size: 1.7, color: 0x1e4fd8 },
            { x: 3128, y: 3161, size: 1.9, color: 0x0f6f8f }, { x: 3200, y: 1800, size: 2.9, color: 0x4aa3df },
            { x: 3620, y: 3325, size: 3.1, color: 0x8a2be2 }, { x: 5780, y: 877, size: 2.9, color: 0x8a2be2 },
            { x: 3268, y: 8, size: 2.5, color: 0x8a2be2 }, { x: 6043, y: 2779, size: 4, color: 0x8a2be2 },
            { x: 2108, y: 1031, size: 3.6, color: 0x0f6f8f }, { x: 3604, y: 516, size: 3.2, color: 0x0f6f8f },
            { x: 1183, y: 1175, size: 3.2, color: 0x0f6f8f }, { x: 3100, y: 849, size: 3.2, color: 0x1e4fd8 },
            { x: 5465, y: 3097, size: 3.5, color: 0x8a2be2 }, { x: 2520, y: 155, size: 2.9, color: 0x0f6f8f },
        ],
    },
    {   // seven islands of planets with open space between them (number 56 of the 250)
        name: "Archipelago",
        planets: [
            rock(1081, 703, 57), rock(1245, 2947, 57), rock(3091, 1865, 48), rock(5283, 777, 46),
            rock(3445, 659, 41), rock(5541, 644, 39), rock(5435, 2665, 36), rock(1547, 2969, 36),
            rock(5029, 660, 36), rock(3136, 1608, 33), rock(1341, 625, 32), rock(4908, 2861, 31),
            rock(3268, 196, 27), rock(940, 3005, 25), rock(3336, 3104, 24), moon(2936, 3413, 20),
            moon(809, 737, 19), moon(1044, 955, 19), moon(3028, 507, 19), moon(5388, 991, 18),
            moon(3311, 2012, 17), moon(2833, 1952, 17), moon(1164, 2708, 17), moon(3663, 356, 17),
        ],
        nebulas: [
            { x: 3255, y: 1809, size: 2.3, color: 0xc98a1b }, { x: 3331, y: 2081, size: 2, color: 0xc98a1b },
            { x: 3432, y: 1976, size: 1.9, color: 0xc98a1b }, { x: 2855, y: 1911, size: 1.9, color: 0xc98a1b },
            { x: 3056, y: 1737, size: 2.5, color: 0xc98a1b }, { x: 1433, y: 600, size: 1.6, color: 0x5b3cc4 },
            { x: 823, y: 727, size: 2.4, color: 0x1e4fd8 }, { x: 1265, y: 956, size: 1.7, color: 0x5b3cc4 },
            { x: 1393, y: 975, size: 1.6, color: 0x5b3cc4 }, { x: 867, y: 640, size: 1.7, color: 0x1e4fd8 },
            { x: 5204, y: 2883, size: 1.9, color: 0x5b3cc4 }, { x: 5331, y: 2703, size: 1.2, color: 0x1e4fd8 },
            { x: 5167, y: 2804, size: 1.5, color: 0x5b3cc4 }, { x: 4997, y: 2571, size: 2.5, color: 0x5b3cc4 },
            { x: 5243, y: 2892, size: 1.6, color: 0x1e4fd8 }, { x: 1127, y: 2928, size: 1.5, color: 0x1e4fd8 },
            { x: 1047, y: 2929, size: 2, color: 0x5b3cc4 }, { x: 1077, y: 3075, size: 2.1, color: 0x1e4fd8 },
            { x: 999, y: 2764, size: 1.7, color: 0x5b3cc4 }, { x: 1229, y: 2876, size: 2.3, color: 0x1e4fd8 },
            { x: 5103, y: 1007, size: 1.5, color: 0x5b3cc4 }, { x: 5569, y: 1040, size: 2, color: 0x5b3cc4 },
            { x: 4961, y: 907, size: 1.9, color: 0x5b3cc4 }, { x: 5197, y: 855, size: 2, color: 0x5b3cc4 },
            { x: 5319, y: 880, size: 2.4, color: 0x1e4fd8 }, { x: 3021, y: 535, size: 2, color: 0x5b3cc4 },
            { x: 3047, y: 639, size: 2, color: 0x5b3cc4 }, { x: 3608, y: 619, size: 1.5, color: 0x5b3cc4 },
            { x: 3193, y: 393, size: 2, color: 0x5b3cc4 }, { x: 3027, y: 392, size: 2, color: 0x5b3cc4 },
            { x: 3365, y: 3531, size: 1.5, color: 0x1e4fd8 }, { x: 3196, y: 3323, size: 2.1, color: 0x5b3cc4 },
            { x: 3500, y: 3516, size: 1.3, color: 0x1e4fd8 }, { x: 3079, y: 3499, size: 2, color: 0x1e4fd8 },
            { x: 3380, y: 3435, size: 1.3, color: 0x1e4fd8 }, { x: 3681, y: 789, size: 3.2, color: 0xd84315 },
            { x: 4384, y: 3117, size: 2.9, color: 0x5b3cc4 }, { x: 5269, y: 659, size: 3.1, color: 0x1e4fd8 },
            { x: 5667, y: 1304, size: 3.5, color: 0x5b3cc4 }, { x: 3612, y: 497, size: 2.7, color: 0x5b3cc4 },
            { x: 1399, y: 137, size: 2.5, color: 0x1e4fd8 }, { x: 2700, y: 2040, size: 3.7, color: 0xd84315 },
            { x: 4405, y: 3083, size: 3.2, color: 0x5b3cc4 }, { x: 3977, y: 463, size: 3.3, color: 0x1e4fd8 },
            { x: 5476, y: 1449, size: 2.8, color: 0x5b3cc4 },
        ],
    },
    {   // two crossing strands of planets, like DNA (number 131 of the 250)
        name: "Double Helix",
        planets: [
            rock(949, 2823, 57), rock(4808, 2823, 53), rock(307, 2291, 51), rock(5548, 2304, 48),
            rock(3521, 1268, 39), rock(6093, 2291, 39), rock(2236, 2291, 34), rock(4808, 777, 34),
            rock(1592, 2332, 33), rock(2879, 777, 27), rock(4164, 2291, 27), rock(2236, 1309, 26),
            rock(6093, 1309, 26), moon(949, 777, 20), moon(307, 1309, 19), moon(2879, 2823, 19),
            moon(3521, 2332, 18), moon(1592, 1268, 16), moon(4164, 1309, 16), moon(5451, 1268, 16),
        ],
        nebulas: [
            { x: 307, y: 1309, size: 1.9, color: 0x5b3cc4 }, { x: 307, y: 2291, size: 2.1, color: 0x4aa3df },
            { x: 692, y: 876, size: 1.7, color: 0xc2185b }, { x: 692, y: 2724, size: 1.7, color: 0x4aa3df },
            { x: 1079, y: 795, size: 1.7, color: 0xc2185b }, { x: 1079, y: 2805, size: 2.1, color: 0x4aa3df },
            { x: 1464, y: 1097, size: 1.9, color: 0x5b3cc4 }, { x: 1464, y: 2503, size: 1.5, color: 0x5b3cc4 },
            { x: 1849, y: 1669, size: 1.6, color: 0x5b3cc4 }, { x: 1849, y: 1931, size: 1.5, color: 0x4aa3df },
            { x: 2236, y: 2291, size: 1.7, color: 0x4aa3df }, { x: 2236, y: 1309, size: 2, color: 0x5b3cc4 },
            { x: 2621, y: 2724, size: 2.3, color: 0x4aa3df }, { x: 2621, y: 876, size: 2, color: 0x5b3cc4 },
            { x: 3007, y: 2805, size: 2.1, color: 0x15a08a }, { x: 3007, y: 795, size: 2.1, color: 0x5b3cc4 },
            { x: 3393, y: 2503, size: 1.9, color: 0x4aa3df }, { x: 3393, y: 1097, size: 2, color: 0x5b3cc4 },
            { x: 3779, y: 1931, size: 2, color: 0x4aa3df }, { x: 3779, y: 1669, size: 1.6, color: 0x4aa3df },
            { x: 4164, y: 1309, size: 2.4, color: 0x5b3cc4 }, { x: 4164, y: 2291, size: 1.9, color: 0x15a08a },
            { x: 4551, y: 876, size: 1.7, color: 0x5b3cc4 }, { x: 4551, y: 2724, size: 1.6, color: 0x15a08a },
            { x: 4936, y: 795, size: 2.3, color: 0x5b3cc4 }, { x: 4936, y: 2805, size: 2.3, color: 0x15a08a },
            { x: 5321, y: 1097, size: 2.4, color: 0x5b3cc4 }, { x: 5321, y: 2503, size: 2.3, color: 0x15a08a },
            { x: 5708, y: 1669, size: 1.9, color: 0x4aa3df }, { x: 5708, y: 1931, size: 1.7, color: 0x15a08a },
            { x: 6093, y: 2291, size: 1.7, color: 0x4aa3df }, { x: 6093, y: 1309, size: 2.4, color: 0x4aa3df },
            { x: 5009, y: 1237, size: 2.5, color: 0x5b3cc4 }, { x: 2455, y: 2675, size: 2.9, color: 0x4aa3df },
            { x: 4783, y: 139, size: 2.5, color: 0xc2185b }, { x: 4951, y: 1727, size: 2.9, color: 0x4aa3df },
            { x: 3275, y: 2156, size: 2.8, color: 0x4aa3df }, { x: 2091, y: 2649, size: 3.6, color: 0x4aa3df },
            { x: 2537, y: 1312, size: 2.5, color: 0x5b3cc4 }, { x: 1448, y: 3121, size: 3.3, color: 0x15a08a },
            { x: 863, y: 1416, size: 2.8, color: 0x5b3cc4 }, { x: 5396, y: 2455, size: 3.3, color: 0x15a08a },
        ],
    },
    {   // two banks of planets with a channel to race through (number 126 of the 250)
        name: "Lava River",
        planets: [
            rock(868, 1461, 63), rock(6107, 1727, 63), rock(795, 2507, 60), rock(285, 2068, 58),
            rock(2877, 1292, 56), rock(1585, 1707, 51), rock(293, 995, 35), rock(3523, 907, 34),
            rock(4767, 2139, 34), rock(5481, 2556, 33), rock(2231, 1653, 30), iron(3008, 1817, 29, 1.25),
            moon(1607, 2780, 20), moon(2951, 2365, 20), moon(5461, 1483, 20), moon(4169, 805, 19),
            moon(3545, 1980, 17), moon(4815, 1065, 17), moon(6167, 2800, 17), moon(2113, 2727, 16),
            moon(4147, 1879, 16),
        ],
        nebulas: [
            { x: 160, y: 1541, size: 1.3, color: 0xc98a1b }, { x: 480, y: 1669, size: 2.3, color: 0xc98a1b },
            { x: 800, y: 1964, size: 1.7, color: 0xc98a1b }, { x: 1120, y: 2043, size: 1.9, color: 0xc98a1b },
            { x: 1440, y: 2311, size: 1.7, color: 0xc98a1b }, { x: 1760, y: 2291, size: 2.4, color: 0xd84315 },
            { x: 2080, y: 2085, size: 2.1, color: 0xd84315 }, { x: 2400, y: 1924, size: 1.9, color: 0xd84315 },
            { x: 2720, y: 2080, size: 2.3, color: 0xd84315 }, { x: 3040, y: 1912, size: 2.4, color: 0xd84315 },
            { x: 3360, y: 1353, size: 1.9, color: 0xc2185b }, { x: 3680, y: 1267, size: 2.4, color: 0xd84315 },
            { x: 4000, y: 1367, size: 1.9, color: 0xc2185b }, { x: 4320, y: 1535, size: 1.3, color: 0xc2185b },
            { x: 4640, y: 1700, size: 1.7, color: 0xc2185b }, { x: 4960, y: 1535, size: 2.4, color: 0x8a2be2 },
            { x: 5280, y: 2087, size: 1.9, color: 0xc2185b }, { x: 5600, y: 2287, size: 1.5, color: 0x8a2be2 },
            { x: 5920, y: 2305, size: 2.1, color: 0x8a2be2 }, { x: 6240, y: 2159, size: 2.1, color: 0x8a2be2 },
            { x: 3980, y: 3085, size: 1.6, color: 0xc2185b }, { x: 1439, y: 368, size: 2.4, color: 0xd84315 },
            { x: 5349, y: 3281, size: 1.6, color: 0x8a2be2 }, { x: 2715, y: 197, size: 1.9, color: 0xd84315 },
            { x: 2271, y: 3496, size: 1.5, color: 0xc98a1b }, { x: 2573, y: 416, size: 2.5, color: 0xd84315 },
            { x: 1323, y: 3293, size: 2.4, color: 0xc98a1b }, { x: 2265, y: 276, size: 2.4, color: 0xd84315 },
            { x: 4201, y: 3375, size: 2.4, color: 0xc2185b }, { x: 1357, y: 289, size: 1.7, color: 0xd84315 },
            { x: 2515, y: 715, size: 2.5, color: 0xc2185b }, { x: 4395, y: 2789, size: 3.1, color: 0xc2185b },
            { x: 255, y: 1069, size: 3.3, color: 0xc98a1b }, { x: 3367, y: 1343, size: 2.7, color: 0xc2185b },
            { x: 3553, y: 2040, size: 2.7, color: 0xc2185b }, { x: 100, y: 1003, size: 3.1, color: 0xc98a1b },
            { x: 505, y: 1697, size: 2.5, color: 0xc98a1b }, { x: 2564, y: 480, size: 3.6, color: 0xd84315 },
            { x: 5128, y: 3345, size: 2.8, color: 0xc2185b }, { x: 1457, y: 701, size: 4, color: 0xc98a1b },
        ],
    },
    {   // the constellation Cygnus (number 214 of the 250)
        name: "The Swan",
        planets: [
            rock(677, 521, 57), rock(1981, 271, 56), rock(5619, 1835, 55), rock(745, 1772, 53),
            rock(2592, 2656, 35), iron(849, 3069, 29, 1.2), iron(2636, 908, 26, 1.2), iron(2109, 3339, 25, 1.2),
            iron(4565, 580, 25, 1.25), iron(1835, 1759, 23, 1.2), iron(4613, 3016, 22, 1.25), moon(3143, 1768, 21),
            moon(343, 463, 19), moon(4191, 1823, 17), moon(5409, 1977, 16), moon(604, 2013, 15),
        ],
        nebulas: [
            { x: 613, y: 1568, size: 1.3, color: 0x8a2be2 }, { x: 891, y: 1803, size: 1.9, color: 0x8a2be2 },
            { x: 2143, y: 1537, size: 2.1, color: 0x5b3cc4 }, { x: 1911, y: 1959, size: 1.2, color: 0x5b3cc4 },
            { x: 3432, y: 1559, size: 2.1, color: 0x1e4fd8 }, { x: 3317, y: 2009, size: 1.9, color: 0x1e4fd8 },
            { x: 4423, y: 1887, size: 1.2, color: 0x5b3cc4 }, { x: 4176, y: 1861, size: 1.2, color: 0x1e4fd8 },
            { x: 5365, y: 1777, size: 2.1, color: 0x8a2be2 }, { x: 5441, y: 1836, size: 1.7, color: 0x8a2be2 },
            { x: 2365, y: 2923, size: 2.3, color: 0x8a2be2 }, { x: 2537, y: 2799, size: 2.3, color: 0x5b3cc4 },
            { x: 2201, y: 3107, size: 2.3, color: 0x8a2be2 }, { x: 1909, y: 3516, size: 2.4, color: 0xc2185b },
            { x: 2792, y: 1017, size: 1.3, color: 0x5b3cc4 }, { x: 2424, y: 928, size: 1.2, color: 0x5b3cc4 },
            { x: 1712, y: 228, size: 1.5, color: 0xc2185b }, { x: 2140, y: 432, size: 2.3, color: 0xc2185b },
            { x: 4431, y: 3065, size: 2.1, color: 0x8a2be2 }, { x: 4736, y: 2979, size: 2.3, color: 0x8a2be2 },
            { x: 4863, y: 589, size: 1.6, color: 0xc2185b }, { x: 4509, y: 576, size: 2.1, color: 0x8a2be2 },
            { x: 651, y: 3192, size: 2.1, color: 0xc2185b }, { x: 556, y: 2979, size: 2.3, color: 0xc2185b },
            { x: 983, y: 267, size: 1.9, color: 0xc2185b }, { x: 864, y: 621, size: 1.5, color: 0xc2185b },
            { x: 3360, y: 241, size: 2.1, color: 0x8a2be2 }, { x: 4284, y: 1604, size: 1.6, color: 0x5b3cc4 },
            { x: 1585, y: 451, size: 2.1, color: 0xc2185b }, { x: 176, y: 1717, size: 2, color: 0xc2185b },
            { x: 1992, y: 3353, size: 2, color: 0xc2185b }, { x: 5376, y: 3239, size: 1.3, color: 0xc2185b },
            { x: 769, y: 3268, size: 2.1, color: 0xc2185b }, { x: 3651, y: 844, size: 2.5, color: 0x8a2be2 },
            { x: 1481, y: 1548, size: 3.1, color: 0x5b3cc4 }, { x: 2239, y: 1508, size: 2.5, color: 0x5b3cc4 },
            { x: 4829, y: 1373, size: 2.5, color: 0x8a2be2 }, { x: 1168, y: 2807, size: 2.9, color: 0xc2185b },
            { x: 1949, y: 3185, size: 2.8, color: 0x8a2be2 }, { x: 2388, y: 3189, size: 3.7, color: 0xc2185b },
            { x: 6199, y: 792, size: 2.4, color: 0xc2185b }, { x: 4512, y: 1525, size: 3.5, color: 0x5b3cc4 },
            { x: 3992, y: 2199, size: 4, color: 0x5b3cc4 }, { x: 3425, y: 247, size: 2.5, color: 0x8a2be2 },
        ],
    },
    {   // the same map turned half a circle, so both sides are equal (number 84 of the 250)
        name: "Deep Reef",
        planets: [
            gas(1581, 3200, 125, 0.4), gas(4819, 400, 125, 0.4), sun(3200, 1800, 122, 0.75), gas(2512, 1057, 97, 0.6),
            gas(3888, 2543, 97, 0.6), rock(447, 2147, 52), rock(5953, 1453, 52), rock(545, 2403, 39),
            rock(5855, 1197, 39), rock(2205, 3159, 32), rock(4195, 441, 32), rock(577, 1375, 31),
            rock(5823, 2225, 31), iron(1577, 2333, 26, 1.25), iron(4823, 1267, 26, 1.25), rock(1125, 2708, 26),
            rock(5275, 892, 26), rock(2404, 1664, 25), rock(3996, 1936, 25), moon(2048, 3317, 21),
            moon(4352, 283, 21), moon(2515, 297, 19), moon(3885, 3303, 19),
        ],
        nebulas: [
            { x: 667, y: 1828, size: 1.9, color: 0x2e8b57 }, { x: 5733, y: 1772, size: 1.9, color: 0x1e4fd8 },
            { x: 2392, y: 1983, size: 2.7, color: 0x0f6f8f }, { x: 4008, y: 1617, size: 2.7, color: 0x15a08a },
            { x: 1263, y: 2152, size: 2.5, color: 0x2e8b57 }, { x: 5137, y: 1448, size: 2.5, color: 0x15a08a },
            { x: 977, y: 2375, size: 2.1, color: 0x2e8b57 }, { x: 5423, y: 1225, size: 2.1, color: 0x2e8b57 },
            { x: 3359, y: 351, size: 1.5, color: 0x1e4fd8 }, { x: 3041, y: 3249, size: 1.5, color: 0x1e4fd8 },
            { x: 1367, y: 104, size: 2.5, color: 0x1e4fd8 }, { x: 5033, y: 3496, size: 2.5, color: 0x1e4fd8 },
            { x: 1329, y: 3281, size: 2.3, color: 0x1e4fd8 }, { x: 5071, y: 319, size: 2.3, color: 0x1e4fd8 },
            { x: 915, y: 1948, size: 2.3, color: 0x2e8b57 }, { x: 5485, y: 1652, size: 2.3, color: 0x2e8b57 },
            { x: 1747, y: 251, size: 1.6, color: 0x1e4fd8 }, { x: 4653, y: 3349, size: 1.6, color: 0x1e4fd8 },
            { x: 2965, y: 696, size: 1.6, color: 0x2e8b57 }, { x: 3435, y: 2904, size: 1.6, color: 0x2e8b57 },
            { x: 1331, y: 3207, size: 2, color: 0x1e4fd8 }, { x: 5069, y: 393, size: 2, color: 0x1e4fd8 },
            { x: 2809, y: 73, size: 2.3, color: 0x1e4fd8 }, { x: 3591, y: 3527, size: 2.3, color: 0x1e4fd8 },
            { x: 2447, y: 1456, size: 1.3, color: 0x0f6f8f }, { x: 3953, y: 2144, size: 1.3, color: 0x15a08a },
            { x: 1681, y: 2380, size: 1.5, color: 0x15a08a }, { x: 4719, y: 1220, size: 1.5, color: 0x15a08a },
            { x: 988, y: 179, size: 2.3, color: 0x1e4fd8 }, { x: 5412, y: 3421, size: 2.3, color: 0x1e4fd8 },
            { x: 341, y: 1384, size: 2.5, color: 0x1e4fd8 }, { x: 6059, y: 2216, size: 2.5, color: 0x1e4fd8 },
            { x: 89, y: 1791, size: 1.9, color: 0x1e4fd8 }, { x: 6311, y: 1809, size: 1.9, color: 0x1e4fd8 },
            { x: 3331, y: 2523, size: 1.9, color: 0x15a08a }, { x: 3069, y: 1077, size: 1.9, color: 0x15a08a },
            { x: 6248, y: 969, size: 4, color: 0x1e4fd8 }, { x: 13, y: 2381, size: 3.1, color: 0x1e4fd8 },
            { x: 5808, y: 3161, size: 2.5, color: 0x1e4fd8 }, { x: 5457, y: 1703, size: 2.7, color: 0x2e8b57 },
            { x: 5767, y: 2292, size: 2.8, color: 0x1e4fd8 }, { x: 4243, y: 3013, size: 2.4, color: 0x2e8b57 },
            { x: 3224, y: 768, size: 3.7, color: 0x15a08a }, { x: 6017, y: 3291, size: 3.5, color: 0x1e4fd8 },
            { x: 3545, y: 1061, size: 2.5, color: 0x15a08a }, { x: 3307, y: 3307, size: 2.5, color: 0x2e8b57 },
        ],
    },
    {   // also equal on both sides, with giants at the far ends (number 33 of the 250)
        name: "Eye of the Storm",
        planets: [
            gas(364, 2155, 153, 0.5), gas(6036, 1445, 153, 0.5), gas(3200, 1800, 120, 0.6), rock(1572, 2824, 61),
            rock(4828, 776, 61), rock(2176, 3189, 40), rock(4224, 411, 40), iron(1765, 2632, 28, 1.25),
            iron(4635, 968, 28, 1.25), rock(757, 2121, 28), rock(5643, 1479, 28), rock(1352, 573, 27),
            rock(5048, 3027, 27), moon(627, 2452, 21), moon(5773, 1148, 21), moon(697, 956, 19),
            moon(5703, 2644, 19), moon(2184, 2208, 17), moon(4216, 1392, 17),
        ],
        nebulas: [
            { x: 1047, y: 535, size: 2.7, color: 0xc98a1b }, { x: 5353, y: 3065, size: 2.7, color: 0xc98a1b },
            { x: 2931, y: 735, size: 1.5, color: 0xd84315 }, { x: 3469, y: 2865, size: 1.5, color: 0xd84315 },
            { x: 1436, y: 71, size: 1.5, color: 0xc98a1b }, { x: 4964, y: 3529, size: 1.5, color: 0xc98a1b },
            { x: 2925, y: 2048, size: 1.9, color: 0x8a2be2 }, { x: 3475, y: 1552, size: 1.9, color: 0x8a2be2 },
            { x: 2283, y: 255, size: 2, color: 0xc98a1b }, { x: 4117, y: 3345, size: 2, color: 0xc98a1b },
            { x: 396, y: 1799, size: 1.6, color: 0xd84315 }, { x: 6004, y: 1801, size: 1.6, color: 0xc98a1b },
            { x: 1171, y: 1053, size: 1.6, color: 0xd84315 }, { x: 5229, y: 2547, size: 1.6, color: 0xd84315 },
            { x: 2372, y: 3104, size: 1.7, color: 0xd84315 }, { x: 4028, y: 496, size: 1.7, color: 0xd84315 },
            { x: 1357, y: 1608, size: 2.3, color: 0xc2185b }, { x: 5043, y: 1992, size: 2.3, color: 0xd84315 },
            { x: 3123, y: 1819, size: 2.5, color: 0x8a2be2 }, { x: 3277, y: 1781, size: 2.5, color: 0x8a2be2 },
            { x: 1871, y: 609, size: 1.7, color: 0xd84315 }, { x: 4529, y: 2991, size: 1.7, color: 0xd84315 },
            { x: 1465, y: 2940, size: 1.6, color: 0xd84315 }, { x: 4935, y: 660, size: 1.6, color: 0xd84315 },
            { x: 797, y: 2383, size: 2.7, color: 0xd84315 }, { x: 5603, y: 1217, size: 2.7, color: 0xc98a1b },
            { x: 1596, y: 3395, size: 2, color: 0xc98a1b }, { x: 4804, y: 205, size: 2, color: 0xc98a1b },
            { x: 2889, y: 587, size: 2.5, color: 0xc2185b }, { x: 3511, y: 3013, size: 2.5, color: 0xd84315 },
            { x: 580, y: 1975, size: 1.7, color: 0xc98a1b }, { x: 5820, y: 1625, size: 1.7, color: 0xd84315 },
            { x: 1081, y: 1309, size: 2.4, color: 0xd84315 }, { x: 5319, y: 2291, size: 2.4, color: 0xd84315 },
            { x: 3079, y: 1185, size: 2.1, color: 0x8a2be2 }, { x: 3321, y: 2415, size: 2.1, color: 0x8a2be2 },
            { x: 2100, y: 1613, size: 3.5, color: 0x8a2be2 }, { x: 2433, y: 64, size: 2.7, color: 0xc98a1b },
            { x: 1176, y: 3536, size: 2.5, color: 0xc98a1b }, { x: 1328, y: 208, size: 2.5, color: 0xc98a1b },
            { x: 1579, y: 2881, size: 2.7, color: 0xd84315 }, { x: 1096, y: 2251, size: 3.7, color: 0xd84315 },
            { x: 5640, y: 268, size: 3.2, color: 0xc98a1b }, { x: 6123, y: 2367, size: 3.5, color: 0xc98a1b },
            { x: 5075, y: 3431, size: 3.9, color: 0xc98a1b }, { x: 4135, y: 3028, size: 3.6, color: 0xd84315 },
        ],
    },
    {   // light giants on the left, small heavy worlds on the right (number 83 of the 250)
        name: "Light and Heavy",
        planets: [
            gas(1733, 1767, 119, 0.55), gas(659, 3147, 113, 0.5), rock(2789, 2651, 57), rock(1075, 783, 53),
            rock(2884, 417, 50), rock(4589, 3264, 38), rock(4992, 2844, 37), rock(4143, 836, 32),
            iron(4969, 400, 26, 1.25), iron(4583, 1480, 26, 1.25), rock(4519, 2399, 26), iron(5516, 1991, 25, 1.2),
            iron(5493, 1103, 24, 1.25), iron(4691, 1669, 23, 1.3), moon(3547, 523, 19), moon(2507, 2567, 19),
            moon(3893, 1033, 17), moon(3547, 1544, 17), moon(2853, 3077, 17), moon(2853, 2056, 16),
        ],
        nebulas: [
            { x: 4744, y: 3037, size: 2.5, color: 0x0f6f8f }, { x: 2139, y: 2087, size: 1.7, color: 0x1e4fd8 },
            { x: 5572, y: 1576, size: 1.3, color: 0x8a2be2 }, { x: 1303, y: 1591, size: 2.4, color: 0x1e4fd8 },
            { x: 3752, y: 2653, size: 1.6, color: 0x0f6f8f }, { x: 609, y: 847, size: 1.9, color: 0x4aa3df },
            { x: 5093, y: 2980, size: 2.1, color: 0x0f6f8f }, { x: 409, y: 757, size: 1.3, color: 0x4aa3df },
            { x: 3941, y: 2516, size: 2, color: 0x0f6f8f }, { x: 1575, y: 2739, size: 2.3, color: 0x4aa3df },
            { x: 6152, y: 1621, size: 1.6, color: 0x8a2be2 }, { x: 1680, y: 205, size: 1.5, color: 0x1e4fd8 },
            { x: 5660, y: 788, size: 1.6, color: 0x8a2be2 }, { x: 771, y: 3524, size: 2.7, color: 0x4aa3df },
            { x: 5623, y: 1108, size: 1.9, color: 0x8a2be2 }, { x: 1979, y: 1448, size: 2.1, color: 0x1e4fd8 },
            { x: 4396, y: 3435, size: 2.1, color: 0x0f6f8f }, { x: 1621, y: 1677, size: 1.5, color: 0x1e4fd8 },
            { x: 5601, y: 359, size: 1.7, color: 0x8a2be2 }, { x: 1243, y: 1101, size: 1.5, color: 0x4aa3df },
            { x: 5840, y: 2115, size: 2, color: 0x8a2be2 }, { x: 1187, y: 2364, size: 2, color: 0x4aa3df },
            { x: 3704, y: 1871, size: 2.3, color: 0x0f6f8f }, { x: 517, y: 3061, size: 1.6, color: 0x4aa3df },
            { x: 4857, y: 436, size: 1.3, color: 0x8a2be2 }, { x: 1100, y: 905, size: 2, color: 0x4aa3df },
            { x: 5012, y: 2784, size: 1.6, color: 0x0f6f8f }, { x: 2255, y: 2756, size: 2, color: 0x1e4fd8 },
            { x: 6003, y: 1899, size: 2, color: 0x8a2be2 }, { x: 737, y: 963, size: 2.5, color: 0x4aa3df },
            { x: 5417, y: 172, size: 2.5, color: 0x8a2be2 }, { x: 1705, y: 3024, size: 2, color: 0x4aa3df },
            { x: 2635, y: 3299, size: 3.3, color: 0x1e4fd8 }, { x: 315, y: 3599, size: 3.3, color: 0x4aa3df },
            { x: 261, y: 436, size: 2.8, color: 0x4aa3df }, { x: 4659, y: 280, size: 3.9, color: 0x8a2be2 },
            { x: 5276, y: 1795, size: 2.9, color: 0x8a2be2 }, { x: 1265, y: 929, size: 4, color: 0x4aa3df },
            { x: 2408, y: 373, size: 2.5, color: 0x1e4fd8 }, { x: 5831, y: 1573, size: 2.9, color: 0x8a2be2 },
            { x: 5696, y: 1352, size: 3.3, color: 0x8a2be2 }, { x: 2568, y: 1097, size: 2.5, color: 0x1e4fd8 },
        ],
    },
    {   // the same idea, with more room in the middle (number 236 of the 250)
        name: "Rust and Moss",
        planets: [
            gas(1733, 1795, 141, 0.55), gas(2917, 317, 118, 0.6), gas(539, 3079, 109, 0.55), rock(737, 904, 59),
            rock(2692, 2601, 54), rock(4612, 3237, 42), rock(5711, 2835, 38), rock(4824, 1053, 35),
            rock(5151, 353, 32), rock(4155, 2417, 32), iron(5209, 2005, 27, 1.3), rock(3991, 1539, 26),
            iron(4667, 1777, 25, 1.3), iron(4192, 763, 25, 1.25), moon(3547, 1544, 20), moon(3547, 523, 18),
            moon(2853, 2056, 18), moon(2455, 2523, 18), moon(3893, 1033, 17), moon(2853, 3077, 16),
        ],
        nebulas: [
            { x: 4873, y: 2912, size: 2.5, color: 0x2e8b57 }, { x: 2027, y: 388, size: 2.1, color: 0xd84315 },
            { x: 4044, y: 115, size: 2, color: 0x9c1c3a }, { x: 136, y: 2815, size: 1.5, color: 0xc98a1b },
            { x: 5460, y: 2508, size: 2.1, color: 0x2e8b57 }, { x: 1651, y: 3067, size: 2.7, color: 0xc98a1b },
            { x: 5108, y: 3200, size: 1.5, color: 0x2e8b57 }, { x: 373, y: 3127, size: 2.4, color: 0xd84315 },
            { x: 6021, y: 2493, size: 2.1, color: 0x2e8b57 }, { x: 787, y: 3143, size: 2.4, color: 0xc98a1b },
            { x: 3957, y: 1853, size: 1.7, color: 0x2e8b57 }, { x: 579, y: 1433, size: 2, color: 0xd84315 },
            { x: 4681, y: 3219, size: 2.3, color: 0x2e8b57 }, { x: 1587, y: 2891, size: 1.7, color: 0xc98a1b },
            { x: 4152, y: 2441, size: 2.1, color: 0x2e8b57 }, { x: 2355, y: 1533, size: 2.1, color: 0xd84315 },
            { x: 4248, y: 3485, size: 1.9, color: 0xc98a1b }, { x: 1071, y: 1296, size: 1.7, color: 0xd84315 },
            { x: 3827, y: 231, size: 1.5, color: 0x9c1c3a }, { x: 1743, y: 2800, size: 2.4, color: 0xc98a1b },
            { x: 3896, y: 1483, size: 1.3, color: 0x9c1c3a }, { x: 1575, y: 20, size: 1.5, color: 0x9c1c3a },
            { x: 5972, y: 3357, size: 2.7, color: 0xc98a1b }, { x: 1809, y: 1199, size: 2.5, color: 0xd84315 },
            { x: 4104, y: 1908, size: 2.3, color: 0x2e8b57 }, { x: 1655, y: 1033, size: 2.5, color: 0xd84315 },
            { x: 4043, y: 3421, size: 1.6, color: 0xc98a1b }, { x: 980, y: 3313, size: 2.3, color: 0xc98a1b },
            { x: 5627, y: 1060, size: 2.5, color: 0x9c1c3a }, { x: 1535, y: 2612, size: 1.9, color: 0xc98a1b },
            { x: 5353, y: 1004, size: 1.5, color: 0x9c1c3a }, { x: 179, y: 1203, size: 2.1, color: 0xd84315 },
            { x: 3897, y: 2389, size: 3.6, color: 0x2e8b57 }, { x: 6189, y: 3440, size: 3.2, color: 0xc98a1b },
            { x: 4660, y: 2877, size: 3.1, color: 0x2e8b57 }, { x: 575, y: 1753, size: 3.3, color: 0xd84315 },
            { x: 3579, y: 479, size: 2.8, color: 0x9c1c3a }, { x: 3007, y: 3361, size: 2.7, color: 0xc98a1b },
            { x: 1363, y: 2057, size: 3.2, color: 0xd84315 }, { x: 3044, y: 95, size: 2.5, color: 0x9c1c3a },
            { x: 2817, y: 1105, size: 2.5, color: 0x9c1c3a }, { x: 5620, y: 2555, size: 3.5, color: 0xc98a1b },
        ],
    },
];

export function randomLargeMap(): LargeMap {
    return LARGE_MAPS[Math.floor(Math.random() * LARGE_MAPS.length)];
}

// Move everything in a map to fit another world size. Planets keep their size and gravity, only the space
// between them changes. 4800 x 2700 is busier and 8000 x 4500 is emptier. Below 4800 x 2700 planets get too close together.
export function scaleMap(map: LargeMap, width: number, height: number): LargeMap {
    const sx = width / LARGE_WORLD.width;
    const sy = height / LARGE_WORLD.height;
    return {
        name: map.name,
        planets: placeAt(map.planets.map(p => {
            const moved = { ...p, posX: p.posX * sx, posY: p.posY * sy };
            // orbits around the sun grow with the map, but a moon stays close to its planet
            const o = p.orbit;
            if (o === undefined || map.planets[o.around].orbit !== undefined) return moved;
            return { ...moved, orbit: { ...o, radiusX: o.radiusX * sx, radiusY: o.radiusY * sy, period: o.period * sx } };   // longer path, longer trip: same speed
        }), 0),
        nebulas: map.nebulas.map(n => ({ ...n, x: n.x * sx, y: n.y * sy, size: n.size * sx })),
    };
}

// ---------- start spots (also where the stations go) ----------
// Everyone starts on a big oval around the middle. The spots are the same DISTANCE apart along the oval.
// (room.ts spaces them by ANGLE. On a wide oval that crowds the players on the left and right together.)
const OVAL = 0.35;             // oval radius, as a part of the world size
const START_CLEARANCE = 140;   // px from a start spot to a planet's surface, so there is room for a station
const START_PULL = 90;         // most gravity allowed at a start spot, px/s² (the main engine gives 200)
const SMALL_STEP = 0.008;      // how far one try slides along the oval (1 = all the way round)

// the angle of the point that is `part` of the way round the oval (0..1), measured along the line itself
function ovalAngle(part: number, radiusX: number, radiusY: number): number {
    const steps = 2000;
    const stepAngle = (Math.PI * 2) / steps;
    const lengths: number[] = [];   // length of every small piece of the oval
    let total = 0;
    for (let i = 0; i < steps; i++) {
        const a = (i + 0.5) * stepAngle;
        const length = Math.hypot(Math.sin(a) * radiusX, Math.cos(a) * radiusY);
        lengths.push(length);
        total += length;
    }
    let left = total * (part - Math.floor(part));   // walk this far
    for (let i = 0; i < steps; i++) {
        if (left <= lengths[i]) return (i + left / lengths[i]) * stepAngle;
        left -= lengths[i];
    }
    return 0;
}

// how hard all the planets together pull at a point
function pullAt(pos: Position, planets: Planet[]): number {
    let x = 0;
    let y = 0;
    for (const p of planets) {
        const dx = p.posX - pos.x;
        const dy = p.posY - pos.y;
        const dist = Math.hypot(dx, dy);
        x += (dx / dist) * p.mass / (dist * dist);
        y += (dy / dist) * p.mass / (dist * dist);
    }
    return Math.hypot(x, y);
}

// one start spot for each player. Slot 0 is just right of the top, then clockwise.
// In Teams the first half (blue) gets the right side and the second half (red) gets the left side.
export function startSpots(map: GameMap, total: number, world = LARGE_WORLD): Position[] {
    const radiusX = world.width * OVAL;
    const radiusY = world.height * OVAL;
    const spots: Position[] = [];
    for (let slot = 0; slot < total; slot++) {
        let best: Position = { x: 0, y: 0 };
        let bestScore = Infinity;
        // try the exact spot first, then a bit to one side, a bit to the other side, and so on
        for (let attempt = 0; attempt < 9; attempt++) {
            const slide = Math.ceil(attempt / 2) * SMALL_STEP * (attempt % 2 === 1 ? 1 : -1);
            const a = ovalAngle(0.75 + (slot + 0.5) / total + slide, radiusX, radiusY);   // 0.75 = the top
            const pos = { x: world.width / 2 + Math.cos(a) * radiusX, y: world.height / 2 + Math.sin(a) * radiusY };
            const crowded = map.planets.some(p => Math.hypot(p.posX - pos.x, p.posY - pos.y) < p.radius + START_CLEARANCE);
            const score = pullAt(pos, map.planets) + (crowded ? 1000 : 0);
            if (score < bestScore) {
                best = pos;
                bestScore = score;
            }
            if (score < START_PULL) break;   // good enough
        }
        spots.push(best);
    }
    return spots;
}

// ships should start facing the middle of the map: use this as ship.angle
export function startAngle(spot: Position, world = LARGE_WORLD): number {
    return Math.atan2(world.height / 2 - spot.y, world.width / 2 - spot.x);
}
