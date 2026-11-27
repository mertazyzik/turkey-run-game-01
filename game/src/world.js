// The simulation: a turkey sprints right while the world scrolls left. The turkey's screen
// position is fixed; obstacles, knives and pickups move. Farmer Bram chases from behind:
// every stumble lets him close in, clean running reopens the gap. Reach 2000 m alive and
// the turkey slips through the forest gate: escaped. Lose all 3 lives, or let the farmer
// reach the turkey, and it is caught.
//
// One metre is PX_PER_METRE pixels of scrolling. The world advances in fixed 1/60 s steps;
// rendering reads `state` only, so the same seed always plays the same run.

import {
  ESCAPE_DISTANCE, FARMER, FARMER_MAX_GAP, FARMER_START_GAP, FIELD, LIVES, OBSTACLES,
  PICKUPS, PLAYER, SCORE, SPAWN, STAGES,
} from './config.js';

/** Minimum pixels between two spawned obstacles, so one jump never lands on the next. */
export const MIN_GAP = 560;

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;
export const EVENT_CORN = 8;
export const EVENT_NEAR_MISS = 16;
export const EVENT_STAGE = 32;
export const EVENT_KNIFE = 64;
export const EVENT_FEATHER = 128;
export const EVENT_CHILLI = 256;
export const EVENT_FARMER_CLOSE = 512;

export const PX_PER_METRE = 12;

function stageAt(distance) {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      distance: 0,
      score: 0,
      lives: LIVES,
      farmerGap: FARMER_START_GAP,
      speed: PLAYER.baseSpeed,
      turkeyY: 0, // feet above the ground, px
      turkeyVy: 0,
      sliding: 0,
      invulnerable: 0,
      stage: 0,
      obstacles: [],
      knives: [],
      pickups: [],
      over: false,
      escaped: false,
      time: 0,
      stumbles: 0,
      cornCaught: 0,
      nearMisses: 0,
      stageBonus: 0,
    };
  }

  function spawnObstacle() {
    const stage = STAGES[state.stage];
    const type = random.pick(stage.obstacles);
    const def = OBSTACLES[type];
    state.obstacles.push({
      type,
      x: FIELD.width + 80,
      width: def.width,
      height: def.height,
      kind: def.kind,
      top: def.top ?? 0,
      passed: false,
      nearMissed: false,
    });
  }

  function spawnPickupRow() {
    const roll = random.next();
    if (roll < 0.62) {
      // A row of three corn cobs: on the ground, or arced up for a jump.
      const high = random.chance(0.45);
      for (let i = 0; i < 3; i++) {
        state.pickups.push({
          kind: 'corn',
          x: FIELD.width + 80 + i * 56,
          y: high ? 120 + Math.sin((i / 2) * Math.PI) * 40 : 0,
          size: PICKUPS.corn.size,
        });
      }
    } else if (roll < 0.8) {
      state.pickups.push({ kind: 'chilli', x: FIELD.width + 80, y: 0, size: PICKUPS.chilli.size });
    } else {
      state.pickups.push({ kind: 'feather', x: FIELD.width + 80, y: 130, size: PICKUPS.feather.size });
    }
  }

  function throwKnife() {
    // The farmer hurls a carving knife at the turkey: a low one is jumped, a head-high
    // one is slid under (or cleared with a big jump). Knives fly flat and fast.
    const high = random.chance(0.5);
    state.knives.push({
      x: 90,
      y: high ? 70 : 30,
      vx: 380 + random.range(0, 60),
      spin: 0,
      high,
    });
    return EVENT_KNIFE;
  }

  function turkeyBox() {
    const height = state.sliding > 0 ? 40 : PLAYER.height;
    return {
      left: PLAYER.x - PLAYER.width / 2 + 6,
      right: PLAYER.x + PLAYER.width / 2 - 6,
      bottom: FIELD.groundY - state.turkeyY,
      top: FIELD.groundY - state.turkeyY - height,
    };
  }

  function hurt(events) {
    if (state.invulnerable > 0) return events;
    state.lives -= 1;
    state.stumbles += 1;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER.stumbleGain);
    state.invulnerable = PLAYER.invulnerable;
    events |= EVENT_HIT;
    if (state.farmerGap <= 12) events |= EVENT_FARMER_CLOSE;
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.over = true;
      state.escaped = false;
      events |= EVENT_OVER;
    }
    return events;
  }

  return {
    state,

    reset() {
      Object.assign(state, freshState());
    },

    /** Advance one fixed step. `input` is { jumpPressed, slideHeld }. `demo` scrolls the
     *  scenery with no obstacles, for the title screen. Returns an event bitmask. */
    step(dt, input, demo = false) {
      let events = 0;
      state.time += dt;

      if (demo) {
        state.distance += (PLAYER.baseSpeed * 0.5 * dt) / PX_PER_METRE;
        state.stage = stageAt(state.distance % ESCAPE_DISTANCE);
        return 0;
      }
      if (state.over) return 0;

      // Speed grows with distance; the score ticks up with every metre.
      state.speed = Math.min(
        PLAYER.maxSpeed,
        PLAYER.baseSpeed + state.distance * PLAYER.speedPerMetre,
      );
      const dx = state.speed * dt;
      state.distance += dx / PX_PER_METRE;
      state.score += (dx / PX_PER_METRE) * SCORE.perMetre;

      const stage = stageAt(state.distance);
      if (stage !== state.stage) {
        state.stage = stage;
        state.score += SCORE.stageBonus;
        state.stageBonus += SCORE.stageBonus;
        events |= EVENT_STAGE;
      }
      if (state.distance >= ESCAPE_DISTANCE) {
        state.over = true;
        state.escaped = true;
        state.score += 500;
        return events | EVENT_WIN | EVENT_OVER;
      }

      // The farmer: clean running reopens the gap, slowly.
      state.farmerGap = Math.min(FARMER_MAX_GAP, state.farmerGap + FARMER.recoverPerSecond * dt);

      // Turkey vertical motion. A jump pressed just before landing is buffered (0.15 s)
      // and fires on touchdown, so a slightly early press is never lost.
      if (input.jumpPressed) state.jumpBuffer = 0.15;
      if (state.jumpBuffer > 0) state.jumpBuffer -= dt;
      if (state.jumpBuffer > 0 && state.turkeyY === 0 && state.sliding <= 0) {
        state.turkeyVy = PLAYER.jumpVelocity;
        state.jumpBuffer = 0;
      }
      if (state.turkeyY > 0 || state.turkeyVy !== 0) {
        state.turkeyVy -= PLAYER.gravity * dt;
        state.turkeyY += state.turkeyVy * dt;
        if (state.turkeyY <= 0) {
          state.turkeyY = 0;
          state.turkeyVy = 0;
        }
      }
      if (input.slideHeld && state.turkeyY === 0) {
        if (state.sliding <= 0) state.sliding = PLAYER.slideTime;
      }
      if (state.sliding > 0) state.sliding -= dt;
      if (state.invulnerable > 0) state.invulnerable -= dt;

      // Spawning. Obstacles never spawn closer than MIN_GAP behind the previous one,
      // so a jump over one never lands the turkey on the next.
      state.spawnT = (state.spawnT ?? SPAWN.start) - dt;
      if (state.spawnT <= 0) {
        const lastX = state.obstacles.reduce((m, o) => Math.max(m, o.x), -Infinity);
        if (lastX < FIELD.width - MIN_GAP) {
          spawnObstacle();
          const t = SPAWN.start - (SPAWN.start - SPAWN.end) * Math.min(1, state.distance / SPAWN.atDistance);
          state.spawnT = t * random.range(0.85, 1.2);
        } else {
          state.spawnT = 0.1;
        }
      }
      state.cornT = (state.cornT ?? 1.2) - dt;
      if (state.cornT <= 0) {
        spawnPickupRow();
        state.cornT = PICKUPS.corn.interval * random.range(0.8, 1.4);
      }
      state.knifeT = (state.knifeT ?? FARMER.throwInterval) - dt;
      // The farmer throws only from the cornfield on, and never while an obstacle is
      // right ahead — a knife plus an obstacle at once would be unfair.
      const clearAhead = !state.obstacles.some((o) => o.x > 200 && o.x < 640);
      if (state.knifeT <= 0 && state.stage >= 1 && clearAhead) {
        events |= throwKnife();
        state.knifeT = FARMER.throwInterval + random.range(0, FARMER.throwIntervalJitter);
      }

      // Move everything left and resolve collisions.
      const box = turkeyBox();
      for (const o of state.obstacles) o.x -= dx;
      for (const k of state.knives) {
        k.x += k.vx * dt;
        k.spin += dt * 12;
      }
      for (const p of state.pickups) p.x -= dx;

      for (const o of state.obstacles) {
        if (o.x + o.width < box.left && !o.passed) {
          o.passed = true;
          // A close call: cleared it while barely off the ground, or slid under a branch.
          if (!o.nearMissed) {
            if (o.kind === 'jump' && state.turkeyY > 0 && state.turkeyY < o.height + 45) {
              o.nearMissed = true;
              state.score += SCORE.nearMiss;
              state.nearMisses += 1;
              events |= EVENT_NEAR_MISS;
            } else if (o.kind === 'slide' && state.sliding > 0) {
              o.nearMissed = true;
              state.score += SCORE.nearMiss;
              state.nearMisses += 1;
              events |= EVENT_NEAR_MISS;
            }
          }
        }
        if (state.invulnerable <= 0 && o.x < box.right && o.x + o.width > box.left) {
          let hit = false;
          if (o.kind === 'jump') {
            // The turkey's feet must clear the obstacle's top.
            if (state.turkeyY < o.height - 6) hit = true;
          } else {
            // A branch hangs low: the turkey's body must overlap its band.
            // Standing runs into it, sliding ducks under it, a full jump clears it.
            const headY = state.turkeyY + (state.sliding > 0 ? 40 : PLAYER.height);
            if (state.turkeyY < o.top - 2 && headY > o.top - o.height + 2) hit = true;
          }
          if (hit) events = hurt(events);
        }
      }
      state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);

      for (const k of state.knives) {
        if (k.x > box.left - 14 && k.x < box.right + 14) {
          const knifeTop = FIELD.groundY - k.y - 8;
          const knifeBottom = FIELD.groundY - k.y + 8;
          if (knifeBottom > box.top && knifeTop < box.bottom && state.invulnerable <= 0) {
            events = hurt(events);
            k.dead = true;
          }
        }
      }
      state.knives = state.knives.filter((k) => !k.dead && k.x < FIELD.width + 60);

      for (const p of state.pickups) {
        if (p.x > box.left - 20 && p.x < box.right + 20) {
          const py = FIELD.groundY - p.y - p.size / 2;
          if (py > box.top - 10 && py < box.bottom + 10) {
            p.dead = true;
            if (p.kind === 'corn') {
              state.score += PICKUPS.corn.points;
              state.cornCaught += 1;
              events |= EVENT_CORN;
            } else if (p.kind === 'feather') {
              state.lives = Math.min(5, state.lives + 1);
              state.score += 25;
              events |= EVENT_FEATHER;
            } else {
              state.farmerGap = Math.min(FARMER_MAX_GAP, state.farmerGap + PICKUPS.chilli.pushBack);
              state.score += 25;
              events |= EVENT_CHILLI;
            }
          }
        }
      }
      state.pickups = state.pickups.filter((p) => !p.dead && p.x > -60);

      return events;
    },
  };
}
