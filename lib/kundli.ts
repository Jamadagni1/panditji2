// Ashtakoot (36-point) Guna Milan. Pure functions, no dependencies.
// Moon: Meeus ch.47 lunar theory truncated to its largest longitude terms (about 0.05 deg),
// converted to sidereal with the Lahiri ayanamsa. Birth time is read as IST unless the
// birth place says otherwise; birth place is not used in the calculation.
// Tables follow Muhurta Chintamani (bride in rows, groom in columns) as used in
// thetelugucalendar.com's published Guna Milan method.

export const GUNA_MAX = 36;

const IST_OFFSET_MIN = 330;
const DAY_MS = 86400000;
const UNIX_EPOCH_JD = 2440587.5;
const J2000_JD = 2451545;
const NAKSHATRA_SPAN = 360 / 27;
const BOUNDARY_WARN_DEG = 0.5;

export const RASHI_NAMES = [
    "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
    "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"
] as const;

export const NAKSHATRA_NAMES = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya",
    "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha",
    "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta",
    "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"
] as const;

// Varna rank: Brahmin 4, Kshatriya 3, Vaishya 2, Shudra 1 (indexed by rashi).
const VARNA_RANK = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4];

// Vashya class by rashi: 0 Dvipada, 1 Chatushpada, 2 Jalachara, 3 Keeta.
const VASHYA_CLASS = [1, 1, 0, 2, 1, 0, 0, 3, 1, 2, 2, 2];
// Vashya points [bride class][groom class].
const VASHYA_POINTS = [
    [2, 0.5, 0.5, 1],
    [0.5, 2, 2, 2],
    [0.5, 2, 2, 2],
    [1, 2, 2, 2]
];

// Yoni by nakshatra, index into the 14 animals:
// 0 Horse, 1 Elephant, 2 Sheep, 3 Serpent, 4 Dog, 5 Cat, 6 Rat, 7 Cow,
// 8 Buffalo, 9 Tiger, 10 Deer, 11 Monkey, 12 Mongoose, 13 Lion.
const YONI_OF_NAKSHATRA = [
    0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1
];
// Yoni points [bride yoni][groom yoni].
const YONI_POINTS = [
    [4, 2, 3, 2, 2, 3, 3, 3, 0, 1, 3, 2, 2, 1],
    [2, 4, 3, 2, 2, 3, 3, 3, 3, 2, 2, 2, 2, 0],
    [3, 3, 4, 3, 2, 3, 1, 3, 3, 1, 3, 0, 3, 1],
    [2, 2, 3, 4, 2, 2, 1, 1, 2, 2, 2, 2, 0, 2],
    [2, 2, 2, 2, 4, 1, 1, 2, 2, 1, 0, 2, 2, 1],
    [2, 2, 3, 2, 1, 4, 0, 2, 2, 1, 2, 2, 2, 2],
    [2, 2, 2, 1, 1, 0, 4, 2, 2, 2, 2, 2, 2, 1],
    [3, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 3, 1],
    [0, 3, 3, 2, 2, 2, 2, 3, 4, 1, 2, 2, 2, 3],
    [1, 2, 1, 2, 1, 1, 2, 0, 1, 4, 2, 1, 2, 2],
    [3, 2, 3, 2, 0, 2, 2, 3, 2, 1, 4, 2, 2, 2],
    [2, 3, 0, 2, 2, 2, 2, 2, 2, 1, 2, 4, 2, 3],
    [2, 2, 3, 0, 2, 2, 2, 3, 2, 2, 2, 2, 4, 2],
    [1, 0, 1, 2, 1, 2, 1, 1, 3, 2, 2, 2, 2, 4]
];

// Gana by nakshatra: 0 Deva, 1 Manushya, 2 Rakshasa.
const GANA_OF_NAKSHATRA = [
    0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0
];
// Gana points [bride gana][groom gana].
const GANA_POINTS = [
    [6, 5, 1],
    [6, 6, 0],
    [0, 0, 6]
];

// Nadi by nakshatra: 0 Adi, 1 Madhya, 2 Antya.
const NADI_OF_NAKSHATRA = [
    0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2
];

// Rashi lord by rashi, index into planets: 0 Sun, 1 Moon, 2 Mars, 3 Mercury, 4 Jupiter, 5 Venus, 6 Saturn.
const RASHI_LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];
// Graha Maitri points [bride lord][groom lord], planets in the order above.
const GRAHA_POINTS = [
    [5, 5, 5, 4, 5, 0, 0],
    [5, 5, 4, 1, 4, 0.5, 0.5],
    [5, 4, 5, 0.5, 5, 3, 0.5],
    [4, 1, 0.5, 5, 0.5, 5, 4],
    [5, 4, 5, 0.5, 5, 0.5, 3],
    [0, 0.5, 3, 5, 0.5, 5, 5],
    [0, 0.5, 0.5, 4, 3, 5, 5]
];

// Lunar longitude terms from Meeus ch.47: [D, M, M', F, coefficient in 1e-6 degrees].
const MOON_TERMS: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
    [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
    [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
    [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
    [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3665], [2, 0, -3, 0, -2689]
];

const DEG = Math.PI / 180;
const norm360 = (deg: number) => ((deg % 360) + 360) % 360;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

export type KootaKey = "varna" | "vashya" | "tara" | "yoni" | "graha" | "gana" | "bhakoot" | "nadi";

export type KootaScore = { key: KootaKey; max: number; score: number };

export type MoonPosition = {
    longitude: number;
    rashi: number;
    nakshatra: number;
    pada: number;
};

export type GunaMilan = {
    total: number;
    max: typeof GUNA_MAX;
    kootas: KootaScore[];
    boy: MoonPosition;
    girl: MoonPosition;
    timeApproximate: boolean;
    nearBoundary: boolean;
    nadiDosha: boolean;
    bhakootDosha: boolean;
};

/** Converts a birth date (YYYY-MM-DD, IST) and optional time (HH:MM) to a UTC epoch in ms. Null when invalid. */
export function birthToUtcMs(date: string, time: string): { utcMs: number; timeKnown: boolean } | null {
    const d = DATE_RE.exec(date);
    if (!d) return null;
    const year = Number(d[1]);
    const month = Number(d[2]);
    const day = Number(d[3]);
    if (year < 1900 || year > 2100) return null;
    let hour = 12;
    let minute = 0;
    const timeKnown = time !== "";
    if (timeKnown) {
        const t = TIME_RE.exec(time);
        if (!t) return null;
        hour = Number(t[1]);
        minute = Number(t[2]);
        if (hour > 23 || minute > 59) return null;
    }
    const localMs = Date.UTC(year, month - 1, day, hour, minute);
    const check = new Date(localMs);
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
    return { utcMs: localMs - IST_OFFSET_MIN * 60000, timeKnown };
}

/** Sidereal (Lahiri) longitude of the Moon in degrees [0, 360). */
export function moonSiderealLongitude(utcMs: number): number {
    const jd = utcMs / DAY_MS + UNIX_EPOCH_JD;
    const T = (jd - J2000_JD) / 36525;
    const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
    const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
    const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
    const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
    const F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
    let correction = 0;
    for (const [d, m, mp, f, c] of MOON_TERMS) {
        correction += c * Math.sin((d * D + m * M + mp * Mp + f * F) * DEG);
    }
    const tropical = Lp + correction / 1e6;
    const ayanamsa = 23.85317 + 0.0139699 * ((jd - J2000_JD) / 365.25);
    return norm360(tropical - ayanamsa);
}

export function moonPosition(longitude: number): MoonPosition {
    const quarter = Math.floor(longitude * 0.3); // 1/3.333 deg steps, 0..107
    return {
        longitude,
        rashi: Math.floor(longitude / 30),
        nakshatra: Math.floor(quarter / 4),
        pada: (quarter % 4) + 1
    };
}

const goodTara = (fromNakshatra: number, toNakshatra: number): boolean => {
    const count = ((toNakshatra - fromNakshatra + 27) % 27) + 1;
    const remainder = count % 9;
    return remainder !== 3 && remainder !== 5 && remainder !== 7;
};

// Dosha pairs by rashi distance d = (girl - boy) mod 12: counts (2,12), (5,9), (6,8).
const BHAKOOT_DOSHA_DISTANCES = [1, 4, 5, 7, 8, 11];

/** Scores the eight kootas for a boy and a girl. Totals 36 at most. */
export function ashtakoot(boy: MoonPosition, girl: MoonPosition): KootaScore[] {
    const varna = VARNA_RANK[boy.rashi] >= VARNA_RANK[girl.rashi] ? 1 : 0;
    const vashya = VASHYA_POINTS[VASHYA_CLASS[girl.rashi]][VASHYA_CLASS[boy.rashi]];
    const tara = (goodTara(boy.nakshatra, girl.nakshatra) ? 1.5 : 0) + (goodTara(girl.nakshatra, boy.nakshatra) ? 1.5 : 0);
    const yoni = YONI_POINTS[YONI_OF_NAKSHATRA[girl.nakshatra]][YONI_OF_NAKSHATRA[boy.nakshatra]];
    const graha = GRAHA_POINTS[RASHI_LORD[girl.rashi]][RASHI_LORD[boy.rashi]];
    const gana = GANA_POINTS[GANA_OF_NAKSHATRA[girl.nakshatra]][GANA_OF_NAKSHATRA[boy.nakshatra]];
    const distance = (((girl.rashi - boy.rashi) % 12) + 12) % 12;
    const bhakoot = BHAKOOT_DOSHA_DISTANCES.includes(distance) ? 0 : 7;
    const nadi = NADI_OF_NAKSHATRA[boy.nakshatra] === NADI_OF_NAKSHATRA[girl.nakshatra] ? 0 : 8;
    return [
        { key: "varna", max: 1, score: varna },
        { key: "vashya", max: 2, score: vashya },
        { key: "tara", max: 3, score: tara },
        { key: "yoni", max: 4, score: yoni },
        { key: "graha", max: 5, score: graha },
        { key: "gana", max: 6, score: gana },
        { key: "bhakoot", max: 7, score: bhakoot },
        { key: "nadi", max: 8, score: nadi }
    ];
}

/** Full Guna Milan from two birth details. Null when a date or time is invalid. */
export function ashtakootMatch(
    boy: { date: string; time: string },
    girl: { date: string; time: string }
): GunaMilan | null {
    const boyBirth = birthToUtcMs(boy.date, boy.time);
    const girlBirth = birthToUtcMs(girl.date, girl.time);
    if (!boyBirth || !girlBirth) return null;
    const boyMoon = moonPosition(moonSiderealLongitude(boyBirth.utcMs));
    const girlMoon = moonPosition(moonSiderealLongitude(girlBirth.utcMs));
    const kootas = ashtakoot(boyMoon, girlMoon);
    const total = kootas.reduce((sum, koota) => sum + koota.score, 0);
    const nearBoundary = [boyMoon, girlMoon].some((moon) => {
        const offset = moon.longitude % NAKSHATRA_SPAN;
        return Math.min(offset, NAKSHATRA_SPAN - offset) < BOUNDARY_WARN_DEG;
    });
    return {
        total,
        max: GUNA_MAX,
        kootas,
        boy: boyMoon,
        girl: girlMoon,
        timeApproximate: !boyBirth.timeKnown || !girlBirth.timeKnown,
        nearBoundary,
        nadiDosha: kootas.find((k) => k.key === "nadi")?.score === 0,
        bhakootDosha: kootas.find((k) => k.key === "bhakoot")?.score === 0
    };
}
