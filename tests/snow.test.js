// Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const { Snow } = require('../js/snow.js');
const { CONFIG } = require('../js/config.js');
const { LINES } = require('../js/lines.js');

test('a landing flake makes the snow deeper', () => {
  const snow = new Snow(800, 200);
  snow.land(400, 240);
  assert.ok(snow.heightAt(400) > 0);
  assert.strictEqual(snow.heightAt(100), 0);
});

test('snow never piles higher than the maximum', () => {
  const snow = new Snow(800, 200);
  for (let i = 0; i < 1000; i++) snow.land(400, 500);
  assert.ok(snow.heightAt(400) <= 200);
});

test('sweeping removes snow but never digs below the ground', () => {
  const snow = new Snow(800, 200);
  snow.fill(20);
  assert.ok(snow.sweep(400, 5000, CONFIG.hands) > 0);
  assert.strictEqual(snow.heightAt(400), 0);
});

test('the shovel beats bare hands', () => {
  const hands = new Snow(800, 200);
  const shovel = new Snow(800, 200);
  hands.fill(100);
  shovel.fill(100);
  assert.ok(shovel.sweep(400, 50, CONFIG.shovel) > hands.sweep(400, 50, CONFIG.hands));
});

test('settling moves snow around without creating or losing any', () => {
  const snow = new Snow(800, 200);
  snow.heights[50] = 150;
  const before = snow.average();
  snow.settle();
  assert.ok(Math.abs(snow.average() - before) < 1e-9);
});

test('round 2 snows harder than round 1', () => {
  assert.ok(CONFIG.shovel.snowPerSecond > CONFIG.hands.snowPerSecond);
});

test('she has at least two lines for each of her five moods', () => {
  assert.strictEqual(LINES.shouting.length, 5);
  for (const mood of LINES.shouting) assert.ok(mood.length >= 2);
});
