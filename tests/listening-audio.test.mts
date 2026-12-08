import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { ListeningAudioState } from "../lib/listening-audio.ts";
const repo = path.resolve(process.argv[2] ?? ".");
const { createListeningAudio } = await import(pathToFileURL(path.join(repo, "lib/listening-audio.ts")).href);
let passed = 0;
async function test(name: string, run: () => void | Promise<void>) { await run(); passed++; console.log(`ok - ${name}`); }
function fixture(browser = true, supported = true) {
  type FakeUtterance = { rate: number; onstart: () => void; onend: () => void; onerror: () => void };
  const states: ListeningAudioState[] = [], spoken: FakeUtterance[] = [], calls: string[] = [];
  let starts = 0;
  class AudioMock extends EventTarget {
    src = "fixture"; playbackRate = 1; currentTime = 8; paused = true;
    reject = false; resolve: (() => void) | undefined;
    play() { calls.push("play"); this.paused = false; return this.reject ? Promise.reject(Error("blocked")) : new Promise<void>(r => { this.resolve = r; }); }
    pause() { calls.push("audio-pause"); this.paused = true; } load() { calls.push("load"); }
  }
  const audio = new AudioMock();
  const speech = { speak(u: SpeechSynthesisUtterance) { spoken.push(u as unknown as FakeUtterance); calls.push("speak"); }, cancel() { calls.push("cancel"); }, pause() { calls.push("pause"); }, resume() { calls.push("resume"); } };
  const player = createListeningAudio({ source: browser ? "browser-tts" : "blob:fixture", text: "Synthetic fixture", audioFactory: () => audio,
    speech: supported ? speech : undefined, utteranceFactory: () => ({} as SpeechSynthesisUtterance), onState: (s: ListeningAudioState) => states.push(s), onStart: () => starts++ });
  return { player, states, spoken, calls, audio, get starts() { return starts; }, get state() { return states.at(-1)!; } };
}
await test("speech play/pause/resume keeps utterance and duplicate play is ignored", () => {
  const f = fixture(); f.player.play(); f.player.play(); assert.equal(f.spoken.length, 1);
  f.spoken[0].onstart(); f.player.pause(); assert.equal(f.state.status, "paused");
  f.player.play(); assert.equal(f.spoken.length, 1); assert.equal(f.state.status, "playing"); assert.equal(f.starts, 1);
  f.player.dispose();
});
await test("speech speed restarts once at requested rate and invalidates stale callbacks", () => {
  const f = fixture(); f.player.play(); const oldEnd = f.spoken[0].onend, oldError = f.spoken[0].onerror;
  f.spoken[0].onstart(); f.player.setRate(0.75); assert.equal(f.spoken.length, 2); assert.equal(f.spoken[1].rate, 0.75);
  oldEnd(); oldError(); assert.notEqual(f.state.status, "error"); assert.notEqual(f.state.status, "idle");
  f.spoken[1].onstart(); f.player.pause(); f.player.setRate(1.25); assert.equal(f.state.status, "idle");
  f.player.play(); assert.equal(f.spoken[2].rate, 1.25); assert.ok(f.calls.includes("cancel")); f.player.dispose();
});
await test("speech repeated replay cancels old speech; dispose blocks late callbacks", () => {
  const f = fixture(); f.player.play(); const late = f.spoken[0].onstart;
  for (let i = 0; i < 5; i++) f.player.replay();
  assert.equal(f.spoken.length, 6); assert.equal(f.calls.filter(x => x === "cancel").length, 5);
  f.player.dispose(); const count = f.states.length; late(); f.player.play(); f.player.replay(); assert.equal(f.states.length, count);
  assert.equal(f.calls.filter(x => x === "cancel").length, 6);
});
await test("unsupported speech and engine error show honest error", () => {
  const f = fixture(true, false); f.player.play(); assert.equal(f.state.status, "error"); assert.equal(f.starts, 0); f.player.dispose();
  const g = fixture(); g.player.play(); g.spoken[0].onerror(); assert.equal(g.state.status, "error"); g.player.dispose();
});
await test("audio play/pause/resume/replay/rate and ended", async () => {
  const f = fixture(false); f.player.play(); f.audio.resolve?.(); await Promise.resolve();
  assert.equal(f.state.status, "playing"); f.player.pause(); assert.equal(f.state.status, "paused");
  f.player.play(); f.audio.resolve?.(); await Promise.resolve(); assert.equal(f.starts, 1); assert.equal(f.audio.currentTime, 8);
  f.player.setRate(0.75); assert.equal(f.audio.playbackRate, 0.75);
  f.player.replay(); assert.equal(f.audio.currentTime, 0); f.audio.resolve?.(); await Promise.resolve(); assert.equal(f.starts, 2);
  f.audio.dispatchEvent(new Event("ended")); assert.equal(f.state.status, "idle"); f.player.dispose();
});
await test("audio rejected play is retryable; pending resolve after dispose is inert", async () => {
  const f = fixture(false); f.audio.reject = true; f.player.play(); await Promise.resolve(); await Promise.resolve(); assert.equal(f.state.status, "error");
  f.audio.reject = false; f.player.play(); f.player.dispose(); const count = f.states.length; f.audio.resolve?.(); await Promise.resolve();
  f.audio.dispatchEvent(new Event("error")); assert.equal(f.states.length, count); assert.equal(f.audio.src, ""); assert.ok(f.calls.includes("load"));
});
await test("pause during pending audio play ignores its late play event and promise", async () => {
  const f = fixture(false); f.player.play(); f.player.pause();
  f.audio.dispatchEvent(new Event("play")); f.audio.resolve?.(); await Promise.resolve();
  assert.equal(f.state.status, "paused"); assert.equal(f.starts, 0); f.player.dispose();
});
await test("native audio controls synchronize play/pause without duplicate start counts", async () => {
  const f = fixture(false); f.audio.play(); f.audio.dispatchEvent(new Event("play"));
  assert.equal(f.state.status, "playing"); assert.equal(f.starts, 1);
  f.audio.pause(); f.audio.dispatchEvent(new Event("pause")); assert.equal(f.state.status, "paused");
  f.audio.play(); f.audio.dispatchEvent(new Event("play")); assert.equal(f.starts, 1);
  f.audio.dispatchEvent(new Event("ended")); f.player.play(); f.audio.dispatchEvent(new Event("play"));
  f.audio.resolve?.(); await Promise.resolve(); assert.equal(f.starts, 2); f.player.dispose();
});
await test("source switch cleans old owner and ignores old callbacks", () => {
  const old = fixture(); old.player.play(); const late = old.spoken[0].onend; old.player.dispose();
  const current = fixture(false); current.player.play(); late(); assert.equal(current.state.status, "loading"); current.player.dispose();
});
console.log(`${passed} audio lifecycle scenarios passed`);
