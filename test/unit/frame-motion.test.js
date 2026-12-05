import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observeFrameMotion} from '../../src/assets/js/frame-motion.js';
const css = readFileSync(new URL('../../src/assets/scss/components/_photo-frame.scss', import.meta.url),'utf8');
const card = () => {
  const classes = new Set();
  return { classes, classList: {add: x => classes.add(x), toggle: (x,b) => b ? classes.add(x) : classes.delete(x)} };
};
class FakeObserver {
  constructor(callback) { this.callback = callback; this.targets = []; }
  observe(target) { this.targets.push(target); }
  emit(target, visible, ratio = visible ? 0.5 : 0) { this.callback([{target,isIntersecting:visible,intersectionRatio:ratio}]); }
}
test('only visible lineup cards activate; pause and resume retain activation', () => {
  const a = card(), b = card();
  const observer = observeFrameMotion({querySelectorAll(selector) {
    assert.equal(selector,'.lineup--cards .pp-photo-frame'); return [a,b];
  }},{Observer:FakeObserver,supportsTypedProperties:true});
  assert.deepEqual(observer.targets,[a,b]);
  observer.emit(a,true); observer.emit(b,false);
  assert.ok(a.classes.has('pp-photo-frame--animated'));
  assert.ok(a.classes.has('pp-photo-frame--visible'));
  assert.equal(b.classes.size,0);
  observer.emit(a,false);
  assert.ok(a.classes.has('pp-photo-frame--animated'));
  assert.ok(!a.classes.has('pp-photo-frame--visible'));
  observer.emit(a,true);
  assert.ok(a.classes.has('pp-photo-frame--visible'));
  observer.emit(b,true,0);
  assert.equal(b.classes.size,0);
});
test('no animation enhancement without support or cards', () => {
  const noQuery = {querySelectorAll(){throw Error('unexpected query');}};
  assert.equal(observeFrameMotion(noQuery,{Observer:FakeObserver,supportsTypedProperties:false}),null);
  assert.equal(observeFrameMotion(noQuery,{Observer:null,supportsTypedProperties:true}),null);
  assert.equal(observeFrameMotion({querySelectorAll:()=>[]},{Observer:FakeObserver,supportsTypedProperties:true}),null);
});
test('typed angle, seamless rotation, duration and reduced-motion guard', () => {
  assert.match(css,/@property --pp-frame-gradient-turn\s*\{\s*syntax: "<angle>";/);
  assert.match(css,/--pp-frame-animation-duration: 48s/);
  assert.match(css,/from \{ --pp-frame-gradient-turn: 0deg; \}\s*to \{ --pp-frame-gradient-turn: 360deg; \}/);
  assert.match(css,/@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(css,/animation-play-state: paused/);
  assert.match(css,/animation-play-state: running/);
  assert.equal([...css.matchAll(/linear-gradient\(calc\((?:90|180)deg \+ var\(--pp-frame-gradient-turn\)\)/g)].length,10);
  assert.match(css,/--pp-frame-separator: linear-gradient\(to right in srgb/);
  assert.match(css,/--pp-frame-bracket-fade: linear-gradient\(to bottom in srgb/);
});
