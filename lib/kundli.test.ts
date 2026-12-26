import assert from "node:assert/strict";
import { ashtakoot, ashtakootMatch, birthToUtcMs, GUNA_MAX, moonPosition, moonSiderealLongitude } from "./kundli";

const ashwini = moonPosition(0);
assert.equal(ashwini.nakshatra, 0);
assert.equal(ashwini.pada, 1);
assert.equal(ashwini.rashi, 0);

const bharaniStart = moonPosition(13.4);
assert.equal(bharaniStart.nakshatra, 1);
assert.equal(bharaniStart.pada, 1);

const revatiEnd = moonPosition(359.99);
assert.equal(revatiEnd.rashi, 11);
assert.equal(revatiEnd.nakshatra, 26);
assert.equal(revatiEnd.pada, 4);

const samePerson = ashtakoot(ashwini, ashwini).map((k) => [k.key, k.score]);
assert.deepEqual(samePerson, [
    ["varna", 1],
    ["vashya", 2],
    ["tara", 3],
    ["yoni", 4],
    ["graha", 5],
    ["gana", 6],
    ["bhakoot", 7],
    ["nadi", 0]
]);

const maxKootas = ashtakoot(moonPosition(5), moonPosition(200)).reduce((sum, k) => sum + k.max, 0);
assert.equal(maxKootas, GUNA_MAX);

const sampleLongitude = moonSiderealLongitude(Date.UTC(2000, 0, 1, 6, 30));
assert.ok(sampleLongitude >= 0 && sampleLongitude < 360);
const nextDay = moonSiderealLongitude(Date.UTC(2000, 0, 2, 6, 30));
const dailyMotion = (nextDay - sampleLongitude + 360) % 360;
assert.ok(dailyMotion > 10 && dailyMotion < 15, `daily Moon motion out of range: ${dailyMotion}`);

assert.equal(birthToUtcMs("2026-02-30", "10:00"), null);
assert.equal(birthToUtcMs("1990-05-10", "25:00"), null);
assert.equal(birthToUtcMs("1990-05-10", "")?.timeKnown, false);
assert.equal(birthToUtcMs("1990-05-10", "06:30")?.utcMs, Date.UTC(1990, 4, 10, 1, 0));

const match = ashtakootMatch(
    { date: "1990-05-10", time: "06:30" },
    { date: "1993-11-02", time: "18:15" }
);
assert.ok(match);
assert.ok(match.total >= 0 && match.total <= GUNA_MAX);
assert.equal(match.timeApproximate, false);
assert.equal(ashtakootMatch({ date: "1990-05-10", time: "" }, { date: "1993-11-02", time: "" })?.timeApproximate, true);
assert.equal(ashtakootMatch({ date: "bad", time: "" }, { date: "1993-11-02", time: "" }), null);
