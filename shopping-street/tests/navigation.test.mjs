import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Navigation, advance } from '../src/navigation.ts';
import { SPRITE_KEYS } from '../src/texture-keys.ts';

const map = JSON.parse(await readFile(new URL('../maps/street.json', import.meta.url), 'utf8'));
const nav = new Navigation(map);

function checkPath(from, to) {
  const path = nav.findPath(from, to);
  assert.ok(path.length, `No path to ${JSON.stringify(to)}`);
  let at = from;
  for (const p of path) {
    assert.ok(nav.lineClear(at, p), `Collision on ${JSON.stringify([at, p])}`);
    at = p;
  }
  return path;
}

test('spawn and street bounds are valid', () => {
  assert.ok(nav.isWalkable(map.spawn.x, map.spawn.y));
  assert.equal(nav.isWalkable(0, 0), false);
  assert.equal(nav.isWalkable(240, 100), false);
  assert.equal(nav.isWalkable(60, 400), false);
});

test('every furniture footprint blocks the player', () => {
  for (const o of map.objects.filter(o => o.collision)) {
    const b = o.collision;
    assert.equal(nav.isWalkable(b.x + b.w / 2, b.y + b.h / 2), false, o.id);
  }
});

test('paths from entrance reach the shrine, both sides and the bench', () => {
  for (const to of [
    { x: 240, y: 230 }, { x: 130, y: 330 }, { x: 350, y: 330 },
    { x: 130, y: 550 }, { x: 350, y: 580 }, { x: 240, y: 640 },
    { x: 160, y: 220 }, { x: 320, y: 220 },
  ]) checkPath(map.spawn, to);
});

test('tapping furniture snaps to a safe floor position', () => {
  for (const o of map.objects.filter(o => o.collision)) {
    const b = o.collision, path = checkPath(map.spawn, { x: b.x + b.w / 2, y: b.y + b.h / 2 });
    const end = path.at(-1);
    assert.ok(nav.isWalkable(end.x, end.y));
  }
});

test('movement follows an entire path without passing through furniture', () => {
  const actor = { ...map.spawn }, path = checkPath(actor, { x: 130, y: 330 });
  let steps = 0;
  while (path.length && steps++ < 3000) {
    advance(actor, path, 1 / 60, nav);
    assert.ok(nav.isWalkable(actor.x, actor.y));
  }
  assert.equal(path.length, 0);
  assert.ok(Math.hypot(actor.x - 130, actor.y - 330) < .2);
});

test('changing destination mid-walk remains safe', () => {
  const actor = { ...map.spawn };
  let path = checkPath(actor, { x: 130, y: 330 });
  for (let i = 0; i < 95; i++) advance(actor, path, 1 / 60, nav);
  path = checkPath(actor, { x: 350, y: 580 });
  for (let i = 0; i < 1600 && path.length; i++) {
    advance(actor, path, 1 / 60, nav);
    assert.ok(nav.isWalkable(actor.x, actor.y));
  }
  assert.equal(path.length, 0);
  assert.ok(Math.hypot(actor.x - 350, actor.y - 580) < .2);
});

test('large resume frame cannot teleport a player', () => {
  const actor = { ...map.spawn }, path = checkPath(actor, { x: 350, y: 580 });
  advance(actor, path, 20, nav);
  assert.ok(Math.hypot(actor.x - map.spawn.x, actor.y - map.spawn.y) <= 77 * .05 + .001);
});

test('map references generated procedural texture keys', () => {
  const keys = new Set(SPRITE_KEYS);
  for (const o of map.objects) {
    if (!o.sprite) continue;
    assert.ok(keys.has(o.sprite), `Unknown sprite: ${o.sprite}`);
  }
});

test('every inspect zone has text and sits outside the walkable road', () => {
  const b = map.walkable;
  for (const o of map.objects.filter(o => o.zone)) {
    assert.ok(o.inspect && o.inspect.length > 4, o.id);
    const z = o.zone;
    const overlaps = !(z.x + z.w <= b.left || z.x >= b.right || z.y + z.h <= b.top || z.y >= b.bottom);
    assert.equal(overlaps, false, `${o.id} zone overlaps the road`);
  }
});

test('apps.json lists this app as a vite app', async () => {
  const apps = JSON.parse(await readFile(new URL('../../apps.json', import.meta.url), 'utf8'));
  const entry = apps.apps.find(a => a.id === 'shopping-street');
  assert.ok(entry, 'apps.json entry missing');
  assert.equal(entry.source, 'shopping-street');
  assert.equal(entry.type, 'vite');
});
