// Staged scenes for screenshots: ?shot=start|play|kitchen|escaped|caught (with &seed=N).
// Each stages a deterministic scene, paints it twice, and sets window.__shotReady.

import { ESCAPE_DISTANCE, FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Run the world forward with a simple bot until a predicate holds (or steps run out). */
function runUntil(world, predicate, maxSteps, bot) {
  for (let i = 0; i < maxSteps; i++) {
    const s = world.state;
    const input = bot ? bot(s) : { jumpPressed: false, slideHeld: false };
    const events = world.step(STEP, input, false);
    if (predicate(s, events)) return true;
    if (s.over) return false;
  }
  return false;
}

/** A decent player: jump when an obstacle is close and low, slide under branches. */
function playBot(s) {
  const ahead = s.obstacles.filter((o) => o.x + o.width > 240).sort((a, b) => a.x - b.x)[0];
  const knife = s.knives.filter((k) => k.x > 60 && k.x < 340).sort((a, b) => a.x - b.x)[0];
  let jumpPressed = false;
  let slideHeld = false;
  if (ahead && ahead.x < 560) {
    if (ahead.kind === 'slide') slideHeld = s.turkeyY === 0 && ahead.x < 560;
    else if (s.turkeyY === 0 && ahead.x < 440) jumpPressed = true;
  }
  if (knife) {
    if (knife.high) slideHeld = s.turkeyY === 0;
    else if (s.turkeyY === 0 && knife.x < 280) jumpPressed = true;
  }
  return { jumpPressed, slideHeld };
}

export function stageShot(name, world) {
  if (name === 'start') {
    world.step(0.5, { jumpPressed: false, slideHeld: false }, true);
    return { screen: SCREEN_TITLE, best: 1250 };
  }
  if (name === 'play') {
    runUntil(world, (s) => s.distance > 240 && s.obstacles.length > 0, 60 * 30, playBot);
    // The farmer close behind makes the cover read as a chase.
    world.state.farmerGap = 18;
    return { screen: SCREEN_PLAY, best: 1250 };
  }
  if (name === 'kitchen') {
    world.state.distance = 1450;
    world.state.stage = 2;
    world.state.score = 1680;
    world.state.farmerGap = 30;
    world.state.lives = 5; // staging only: the shot must survive to the oven
    // Wait until an oven is on screen, mid-frame, with the turkey running normally,
    // so the shot shows the kitchen's danger and the turkey clearly.
    runUntil(world, (s) => s.turkeyY === 0 && s.sliding <= 0
      && s.obstacles.some((o) => o.type === 'oven' && o.x < 900 && o.x > 500), 60 * 20, playBot);
    return { screen: SCREEN_PLAY, best: 1250 };
  }
  if (name === 'escaped') {
    runUntil(world, (s, e) => (e & EVENT_WIN) !== 0, 60 * 180, playBot);
    world.state.escaped = true;
    world.state.over = true;
    return { screen: SCREEN_OVER, best: Math.max(1250, Math.floor(world.state.score)) };
  }
  if (name === 'caught') {
    // A turkey that never moves gets caught quickly.
    runUntil(world, (s, e) => (e & EVENT_OVER) !== 0, 60 * 120, null);
    return { screen: SCREEN_OVER, best: 1250 };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

export { FIELD };
