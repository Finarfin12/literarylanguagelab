import assert from "node:assert/strict";
import { setup } from "./helpers/setup.mts";
const { load } = await setup(process.argv[2]);
const { createTipController } = await load("lib/tip.ts");
const hints = await load("lib/onboarding/reader-hints.ts");
let now = 0, next = 0;
const jobs = new Map<number, { at: number; fn: () => void }>();
const states: boolean[] = [];
const c = createTipController({ onChange: (v: boolean) => states.push(v), timers: {
  set: (fn: () => void, ms: number) => { jobs.set(++next, { at: now + ms, fn }); return next; },
  clear: (id: number) => jobs.delete(id),
} });
function tick(ms: number) {
  const end = now + ms;
  while (true) {
    const first = [...jobs].filter(([,j]) => j.at <= end).sort((a,b) => a[1].at - b[1].at)[0];
    if (!first) break;
    now = first[1].at; jobs.delete(first[0]); first[1].fn();
  }
  now = end;
}
c.pointerEnter("mouse"); assert.equal(c.open, true);
c.pointerLeave("mouse"); assert.equal(c.open, false);
c.focus(true); assert.equal(c.open, true); c.blur(); assert.equal(c.open, false);
c.focus(false); assert.equal(c.open, false);
c.pointerEnter("touch"); assert.equal(c.open, false);
c.pointerDown("touch", 0, 0); tick(449); c.pointerUp();
assert.equal(c.open, false); assert.equal(c.consumeClick(), true);
c.pointerDown("touch", 0, 0); tick(450);
assert.equal(c.open, true); c.pointerUp(); assert.equal(c.consumeClick(), false);
tick(1499); assert.equal(c.open, true); tick(1); assert.equal(c.open, false);
c.pointerDown("touch", 0, 0); c.pointerMove(11, 0); tick(450); assert.equal(c.open, false);
c.pointerDown("touch", 0, 0); c.pointerCancel(); tick(450); assert.equal(c.open, false);
c.pointerDown("touch", 0, 0); tick(450); c.dismiss(); assert.equal(c.open, false);
c.pointerDown("touch", 0, 0); c.dispose(); tick(450); assert.equal(c.open, false); assert.equal(jobs.size, 0);
const data = new Map<string,string>();
const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string,v: string) => data.set(k,v), removeItem: (k: string) => data.delete(k) };
assert.equal(hints.shouldShowReaderHints(storage, 375), true);
assert.equal(hints.shouldShowReaderHints(storage, 1280), false);
hints.markReaderHintsSeen(storage); assert.equal(hints.shouldShowReaderHints(storage, 375), false);
hints.resetReaderHints(storage); assert.equal(hints.shouldShowReaderHints(storage, 375), true);
const blocked = { getItem: () => { throw Error("blocked"); } };
assert.equal(hints.readerHintsSeen(blocked), true);
console.log("Tip gestures, suppression, expiry, cancellation, keyboard/hover, disposal and reader-hint persistence passed", states.length);
