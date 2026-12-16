// Fails when a dictionary lacks a key that en.json has, or has a list or placeholder that does not match.
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("../lib/i18n/dict/", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, dir), "utf8"));
const en = read("en.json");
const slots = (value) => (JSON.stringify(value).match(/\{\w+\}/g) ?? []).sort().join();
let failed = false;

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "en.json")) {
    const dict = read(file);
    // hi.json holds only named keys: the other keys are themselves the Hindi text.
    const keys = Object.keys(en).filter((k) => file !== "hi.json" || /^[a-z0-9_]+$/.test(k));
    const bad = keys.filter(
        (k) => !(k in dict) || slots(dict[k]) !== slots(en[k]) || (Array.isArray(en[k]) && dict[k].length !== en[k].length)
    );
    if (bad.length) {
        failed = true;
        console.log(`${file}: ${bad.length} missing or mismatched, e.g. ${bad.slice(0, 3).join(" | ")}`);
    }
}
process.exit(failed ? 1 : 0);
