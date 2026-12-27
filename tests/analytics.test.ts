import assert from "node:assert/strict";
import { test } from "node:test";
import { track } from "../lib/analytics";

type Call = unknown[];

/** Installs a fake window.gtag that records calls, runs the case, then removes the fake window. */
function withGtag(run: (calls: Call[]) => void) {
    const calls: Call[] = [];
    Object.assign(globalThis, { window: { gtag: (...args: unknown[]) => calls.push(args) } });
    try {
        run(calls);
    } finally {
        Reflect.deleteProperty(globalThis, "window");
    }
}

test("track sends a GA4 event with its params", () => {
    withGtag((calls) => {
        track("book_click", { location: "mobile_bar" });
        assert.deepEqual(calls, [["event", "book_click", { location: "mobile_bar" }]]);
    });
});

test("track drops invalid event names and param keys", () => {
    withGtag((calls) => {
        track("Bad Name!");
        track("call_click", { "bad key": "x", step: "2" });
        assert.deepEqual(calls, [["event", "call_click", { step: "2" }]]);
    });
});

test("track trims long param values", () => {
    withGtag((calls) => {
        track("form_step", { label: "a".repeat(500) });
        const [, , params] = calls[0] as [string, string, Record<string, string>];
        assert.equal(params.label.length, 100);
    });
});

test("track does nothing when gtag is missing or there is no window", () => {
    Object.assign(globalThis, { window: {} });
    try {
        assert.doesNotThrow(() => track("call_click"));
    } finally {
        Reflect.deleteProperty(globalThis, "window");
    }
    assert.doesNotThrow(() => track("call_click"));
});
