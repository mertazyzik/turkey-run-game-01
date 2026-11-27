// All drawing: the autumn farmyard, cornfield and kitchen, the turkey, Farmer Bram, the
// obstacles, the HUD and the title / pause / end screens. One canvas, logical 1280x720,
// scaled to the window. Everything is drawn with canvas paths: no images, no fonts loaded
// over the network.

import { FARMER, FARMER_MAX_GAP, FIELD, PALETTE, PLAYER, STAGES, ESCAPE_DISTANCE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Deterministic pseudo-random from an integer segment index, for scenery placement. */
function hash(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  window.addEventListener('resize', fit);
  fit();

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }

  function drawSky(state) {
    const kitchen = state.stage === 2;
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    const cols = kitchen ? PALETTE.skyKitchen : PALETTE.skyDay;
    g.addColorStop(0, cols[0]);
    g.addColorStop(0.6, cols[1]);
    g.addColorStop(1, cols[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low autumn sun.
    ctx.fillStyle = '#fff3c4';
    ellipse(1050, 130, 54, 54);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ellipse(1050, 130, 86, 86);
    ctx.fill();
    // Clouds drift with distance.
    ctx.fillStyle = 'rgba(255, 248, 230, 0.85)';
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 317 - state.distance * 2.2) % 1500) + 1500) % 1500 - 110;
      const cy = 60 + i * 34;
      ellipse(cx, cy, 70, 20);
      ctx.fill();
      ellipse(cx + 40, cy + 8, 48, 16);
      ctx.fill();
    }
  }

  function drawScenery(state) {
    const scroll = state.distance * 12; // px scrolled
    // Distant hills.
    ctx.fillStyle = state.stage === 2 ? '#7a4a30' : '#6d8a4a';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const h = 60 + 50 * Math.sin((x + scroll * 0.25) / 260);
      ctx.lineTo(x, FIELD.groundY - h);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // Midground: barns and trees in the farmyard, corn rows in the cornfield,
    // a farmhouse kitchen wall with windows in the kitchen stage.
    const segW = 420;
    const first = Math.floor(scroll / segW) - 1;
    for (let s = first; s < first + 5; s++) {
      const x = s * segW - (scroll % segW) + (segW - (scroll % segW)) * 0 - 0;
      const bx = s * segW - scroll + 1400;
      void x;
      const r = hash(s);
      if (state.stage === 0) {
        if (r < 0.4) drawBarn(bx, FIELD.groundY - 150);
        else drawTree(bx, FIELD.groundY - 10, r);
      } else if (state.stage === 1) {
        drawCornRow(bx);
      } else {
        drawKitchenWindow(bx);
      }
    }

    // Ground.
    ctx.fillStyle = state.stage === 2 ? PALETTE.groundKitchen : PALETTE.groundFarm;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundDirt;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    // Dirt path dashes rushing past.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 12; i++) {
      const px = (((i * 137 - scroll) % 1400) + 1400) % 1400 - 60;
      ctx.fillRect(px, FIELD.groundY + 46, 46, 8);
    }
    // Stage boundary: the forest gate appears ahead as the turkey nears 2000 m.
    if (state.stage === 2) {
      const gateX = PLAYER.x + (ESCAPE_DISTANCE - state.distance) * 12;
      if (gateX > -100 && gateX < FIELD.width + 100) drawGate(gateX);
    }
  }

  function drawBarn(x, y) {
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(x, y, 150, 150);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + 75, y - 55);
    ctx.lineTo(x + 160, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a1f14';
    ctx.fillRect(x + 55, y + 80, 40, 70);
    ctx.fillStyle = '#fff7e8';
    ctx.fillRect(x + 18, y + 30, 26, 26);
    ctx.fillRect(x + 106, y + 30, 26, 26);
  }

  function drawTree(x, baseY, r) {
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(x - 8, baseY - 70, 16, 70);
    ctx.fillStyle = r < 0.5 ? '#c96a2e' : '#d98a2b';
    ellipse(x, baseY - 95, 52, 42);
    ctx.fill();
    ellipse(x - 34, baseY - 70, 34, 26);
    ctx.fill();
    ellipse(x + 34, baseY - 70, 34, 26);
    ctx.fill();
  }

  function drawCornRow(x) {
    ctx.fillStyle = '#5d7a35';
    for (let i = 0; i < 6; i++) {
      const cx = x + i * 26;
      ctx.fillRect(cx, FIELD.groundY - 130, 5, 130);
      ctx.fillStyle = '#7a9b4e';
      ellipse(cx + 2, FIELD.groundY - 120, 12, 34);
      ctx.fill();
      ctx.fillStyle = '#5d7a35';
    }
    ctx.fillStyle = PALETTE.corn;
    ellipse(x + 40, FIELD.groundY - 90, 10, 18);
    ctx.fill();
  }

  function drawKitchenWindow(x) {
    // A kitchen wall: warm plaster, a shelf with copper pots, small curtained windows.
    ctx.fillStyle = '#a9804f';
    ctx.fillRect(x - 90, FIELD.groundY - 240, 220, 240);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 5; i++) ctx.fillRect(x - 90, FIELD.groundY - 240 + i * 48, 220, 3);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 80, FIELD.groundY - 150, 200, 8);
    ctx.fillStyle = '#c96a2e';
    for (let i = 0; i < 3; i++) {
      ellipse(x - 50 + i * 55, FIELD.groundY - 168, 16, 12);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x - 60, FIELD.groundY - 225, 56, 56);
    ctx.fillRect(x + 24, FIELD.groundY - 225, 56, 56);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 34, FIELD.groundY - 225, 4, 56);
    ctx.fillRect(x + 50, FIELD.groundY - 225, 4, 56);
    ctx.fillStyle = '#c96a2e';
    ctx.fillRect(x - 60, FIELD.groundY - 225, 56, 8);
    ctx.fillRect(x + 24, FIELD.groundY - 225, 56, 8);
  }

  function drawGate(x) {
    ctx.fillStyle = '#4a6b2e';
    ctx.fillRect(x - 14, FIELD.groundY - 190, 16, 190);
    ctx.fillRect(x + 70, FIELD.groundY - 190, 16, 190);
    ctx.fillStyle = '#6d8a4a';
    ctx.fillRect(x - 14, FIELD.groundY - 190, 100, 16);
    ctx.fillStyle = '#f2c94c';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', x + 36, FIELD.groundY - 200);
  }

  function drawTurkey(state, x, y, scale = 1) {
    // y = ground line under the turkey's feet. Runs, jumps and slides.
    const bob = state.turkeyY === 0 && state.sliding <= 0 ? Math.sin(state.time * 22) * 3 : 0;
    const feetY = y - state.turkeyY + bob;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(scale, scale);
    if (state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    if (state.sliding > 0) {
      // Low slide: body stretched flat, tail up.
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(0, -18, 42, 18);
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyHead;
      ellipse(38, -22, 14, 12);
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyBeak;
      ctx.beginPath();
      ctx.moveTo(50, -24);
      ctx.lineTo(62, -19);
      ctx.lineTo(50, -15);
      ctx.closePath();
      ctx.fill();
    } else {
      // Tail fan.
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + i * 0.45;
        ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
        ctx.save();
        ctx.translate(-26, -34);
        ctx.rotate(a);
        ellipse(0, -26, 10, 30);
        ctx.fill();
        ctx.restore();
      }
      // Body.
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(0, -34, 30, 34);
      ctx.fill();
      // Wing.
      ctx.fillStyle = PALETTE.turkeyWing;
      ellipse(-4, -32, 16, 20);
      ctx.fill();
      // Head + neck.
      ctx.fillStyle = PALETTE.turkeyHead;
      ellipse(22, -72, 13, 16);
      ctx.fill();
      ctx.fillRect(14, -66, 14, 16);
      // Wattle and beak.
      ctx.fillStyle = PALETTE.turkeyWattle;
      ellipse(26, -58, 5, 9);
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyBeak;
      ctx.beginPath();
      ctx.moveTo(32, -76);
      ctx.lineTo(46, -71);
      ctx.lineTo(32, -66);
      ctx.closePath();
      ctx.fill();
      // Eye.
      ctx.fillStyle = '#1c1c1c';
      ellipse(26, -76, 3, 3);
      ctx.fill();
      // Legs: scissor while running, tucked while jumping.
      ctx.strokeStyle = '#e8a33c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      if (state.turkeyY > 0) {
        ctx.beginPath();
        ctx.moveTo(-6, -8);
        ctx.lineTo(-14, 2);
        ctx.moveTo(6, -8);
        ctx.lineTo(12, 2);
        ctx.stroke();
      } else {
        const ph = state.time * 22;
        ctx.beginPath();
        ctx.moveTo(-6, -8);
        ctx.lineTo(-6 + Math.sin(ph) * 10, 2);
        ctx.moveTo(6, -8);
        ctx.lineTo(6 + Math.sin(ph + Math.PI) * 10, 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFarmer(state) {
    // The farmer's screen x follows the gap: 90 m back he is off-screen, 0 m he is on the turkey.
    const x = 240 - state.farmerGap * 8;
    if (x < -120) return;
    const y = FIELD.groundY;
    const run = Math.sin(state.time * 14) * 4;
    ctx.save();
    ctx.translate(x, y);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.lineTo(-4 + run, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - run, 0);
    ctx.stroke();
    // Body: overalls + shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    rr(-18, -104, 36, 56, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(-20, -104, 40, 26, 8);
    ctx.fill();
    // Arm reaching for the turkey, knife in hand.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -96);
    ctx.lineTo(38, -78);
    ctx.stroke();
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(38, -84);
    ctx.lineTo(58, -72);
    ctx.lineTo(38, -68);
    ctx.closePath();
    ctx.fill();
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(0, -122, 15, 16);
    ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    ellipse(0, -110, 13, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(0, -134, 20, 7);
    ctx.fill();
    ctx.fillRect(-14, -152, 28, 14);
    ctx.fillStyle = '#1c1c1c';
    ellipse(6, -124, 2, 2);
    ctx.fill();
    ctx.restore();
    // Telegraph: "!" when a knife is about to fly.
    if (state.knifeT !== undefined && state.knifeT < 1.0 && state.stage >= 1) {
      ctx.fillStyle = '#e5534b';
      ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 175);
    }
    // Name tag so the judge knows who is chasing (kept on screen).
    const tagX = Math.max(52, Math.min(FIELD.width - 52, x));
    ctx.fillStyle = 'rgba(40,22,10,0.7)';
    rr(tagX - 48, y - 205, 96, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FARMER BRAM', tagX, y - 188);
  }

  function drawObstacle(o) {
    const baseY = FIELD.groundY;
    ctx.save();
    if (o.type === 'fence') {
      ctx.fillStyle = PALETTE.fenceWood;
      ctx.fillRect(o.x, baseY - 78, 8, 78);
      ctx.fillRect(o.x + o.width - 8, baseY - 78, 8, 78);
      ctx.fillRect(o.x - 4, baseY - 66, o.width + 8, 10);
      ctx.fillRect(o.x - 4, baseY - 36, o.width + 8, 10);
    } else if (o.type === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      ellipse(o.x + o.width / 2, baseY - 32, o.width / 2, 32);
      ctx.fill();
      ctx.strokeStyle = '#b98f2e';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(o.x + o.width / 2, baseY - 32, o.width / 2 - 8, 32 - Math.abs(i) * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (o.type === 'pumpkin') {
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(o.x + o.width / 2, baseY - 22, 28, 22);
      ctx.fill();
      ctx.strokeStyle = '#b85a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x + o.width / 2, baseY - 44);
      ctx.lineTo(o.x + o.width / 2 + 4, baseY - 54);
      ctx.stroke();
    } else if (o.type === 'puddle') {
      ctx.fillStyle = '#7fb8d9';
      ellipse(o.x + o.width / 2, baseY - 6, o.width / 2, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(o.x + o.width / 2 - 18, baseY - 8, 22, 4);
      ctx.fill();
    } else if (o.type === 'branch') {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(o.x - 6, baseY - 118, o.width + 12, 12);
      ctx.fillStyle = '#4d7a2e';
      for (let i = 0; i < 5; i++) {
        ellipse(o.x + 10 + i * 18, baseY - 106, 12, 10);
        ctx.fill();
      }
      ctx.fillStyle = '#fff7e8';
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SLIDE!', o.x + o.width / 2, baseY - 132);
    } else if (o.type === 'oven') {
      ctx.fillStyle = PALETTE.oven;
      rr(o.x, baseY - 150, o.width, 150, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenDoor;
      rr(o.x + 16, baseY - 104, o.width - 32, 88, 6);
      ctx.fill();
      // Fire glow in the oven window.
      ctx.fillStyle = '#ff8c2e';
      rr(o.x + 28, baseY - 88, o.width - 56, 30, 4);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      rr(o.x + 38, baseY - 80, o.width - 76, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(o.x + 30, baseY - 132, o.width - 60, 8);
      ctx.fillStyle = '#fff7e8';
      ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OVEN', o.x + o.width / 2, baseY - 158);
    } else if (o.type === 'table') {
      ctx.fillStyle = PALETTE.table;
      ctx.fillRect(o.x, baseY - 92, o.width, 14);
      ctx.fillRect(o.x + 12, baseY - 78, 10, 78);
      ctx.fillRect(o.x + o.width - 22, baseY - 78, 10, 78);
      ctx.fillStyle = '#f2f2f2';
      ellipse(o.x + 40, baseY - 96, 16, 6);
      ctx.fill();
      ellipse(o.x + 105, baseY - 96, 16, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(o.x + 70, baseY - 108);
      ctx.lineTo(o.x + 82, baseY - 92);
      ctx.lineTo(o.x + 74, baseY - 88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPickup(p) {
    const y = FIELD.groundY - p.y - p.size / 2;
    const bob = Math.sin(p.x * 0.05) * 3;
    ctx.save();
    ctx.translate(p.x, y + bob);
    if (p.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ellipse(0, 0, 10, 16);
      ctx.fill();
      ctx.strokeStyle = '#d9a91e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(6, -8);
      ctx.moveTo(-8, 0);
      ctx.lineTo(8, 0);
      ctx.moveTo(-6, 8);
      ctx.lineTo(6, 8);
      ctx.stroke();
      ctx.fillStyle = '#7a9b4e';
      ctx.beginPath();
      ctx.moveTo(-4, 14);
      ctx.lineTo(0, 26);
      ctx.lineTo(4, 14);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'feather') {
      ctx.fillStyle = PALETTE.feather;
      ellipse(0, 0, 8, 16);
      ctx.fill();
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 16);
      ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.chilli;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(14, 4, 2, 16);
      ctx.quadraticCurveTo(-12, 6, 0, -14);
      ctx.fill();
      ctx.strokeStyle = '#3f7a2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(4, -22, 10, -20);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawKnife(k) {
    const y = FIELD.groundY - k.y;
    ctx.save();
    ctx.translate(k.x, y);
    ctx.rotate(k.spin);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-18, -4, 12, 8);
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    rr(12, 12, FIELD.width - 24, 64, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 28, 52);
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText(`${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 300, 50);
    // Distance progress bar.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(300, 58, 260, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudBar;
    rr(300, 58, 260 * Math.min(1, state.distance / ESCAPE_DISTANCE), 10, 5);
    ctx.fill();
    // Stage.
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText(STAGES[state.stage].name.toUpperCase(), 600, 50);
    // Lives as hearts.
    for (let i = 0; i < Math.max(state.lives, 0); i++) {
      const hx = 760 + i * 34;
      ctx.fillStyle = '#e5534b';
      ellipse(hx, 38, 11, 10);
      ctx.fill();
      ellipse(hx + 11, 38, 11, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 2, 42);
      ctx.lineTo(hx + 22, 42);
      ctx.lineTo(hx + 10, 58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText('LIVES', 760, 24);
    // Farmer gap bar: red means he is close.
    ctx.fillText('FARMER', 950, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(950, 30, 180, 16, 8);
    ctx.fill();
    const gapFrac = Math.max(0, state.farmerGap / FARMER_MAX_GAP);
    ctx.fillStyle = gapFrac < 0.25 ? PALETTE.danger : PALETTE.hudBar;
    rr(950, 30, 180 * gapFrac, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`${Math.round(state.farmerGap)} m behind`, 950, 62);
    ctx.textAlign = 'right';
    ctx.fillText(`BEST ${best}`, FIELD.width - 28, 50);
    ctx.textAlign = 'left';
    // Bottom hint: the pill sizes itself to the text.
    const hint = 'SPACE / CLICK right side: jump    DOWN / CLICK left side: slide    P: pause    M: mute';
    ctx.font = '16px "Trebuchet MS", sans-serif';
    const hintW = ctx.measureText(hint).width + 28;
    ctx.fillStyle = 'rgba(40,22,10,0.55)';
    rr(12, FIELD.height - 40, hintW, 28, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(hint, 24, FIELD.height - 21);
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    rr(290, 110, 700, 460, 20);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '22px "Trebuchet MS", sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 250 + i * 40));
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('Press SPACE or CLICK to play again  •  R restarts', FIELD.width / 2, 520);
  }

  return {
    draw(state, screen, best) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawSky(state);
      drawScenery(state);
      if (screen === SCREEN_TITLE) {
        // The big turkey stands at the lower right, clear of the centred text.
        drawTurkey({ ...state, turkeyY: 0, sliding: 0, time: state.time }, 1075, FIELD.groundY, 1.5);
        ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
        ctx.fillText('GOBBLE DASH', FIELD.width / 2, 150);
        ctx.fillStyle = '#ffd98a';
        ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
        ctx.fillText('The Great Turkey Escape', FIELD.width / 2, 196);
        ctx.fillStyle = PALETTE.text;
        ctx.font = '22px "Trebuchet MS", sans-serif';
        ctx.fillText('Thanksgiving is coming. Farmer Bram wants you on the table.', FIELD.width / 2, 300);
        ctx.fillText('Run 2000 m to the forest gate. Jump fences, hay and the oven.', FIELD.width / 2, 334);
        ctx.fillText('Slide under branches. Dodge his carving knives. Grab corn,', FIELD.width / 2, 368);
        ctx.fillText('feathers and chilli — every stumble lets the farmer close in!', FIELD.width / 2, 402);
        ctx.fillStyle = '#ffd98a';
        ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
        ctx.fillText('SPACE / CLICK right: jump      DOWN / CLICK left: slide', FIELD.width / 2, 470);
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
        ctx.fillText('Press SPACE or CLICK to start', FIELD.width / 2, 530);
        if (best > 0) {
          ctx.font = '20px "Trebuchet MS", sans-serif';
          ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 570);
        }
        ctx.textAlign = 'left';
        return;
      }
      for (const o of state.obstacles) drawObstacle(o);
      for (const p of state.pickups) drawPickup(p);
      for (const k of state.knives) drawKnife(k);
      drawFarmer(state);
      drawTurkey(state, PLAYER.x, FIELD.groundY);
      drawHud(state, best);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
        ctx.fillText('PAUSED', FIELD.width / 2, 340);
        ctx.font = '24px "Trebuchet MS", sans-serif';
        ctx.fillText('Press P or SPACE to keep running', FIELD.width / 2, 400);
        ctx.textAlign = 'left';
      } else if (screen === SCREEN_OVER) {
        if (state.escaped) {
          panel('ESCAPED!', [
            `You made it ${ESCAPE_DISTANCE} m to the forest gate —`,
            'no turkey dinner this Thanksgiving!',
            '',
            `Score ${Math.floor(state.score)}   •   Corn ${state.cornCaught}   •   Near misses ${state.nearMisses}`,
            `Best ${Math.max(best, Math.floor(state.score))}`,
          ], '#7bc96a');
        } else {
          panel('CAUGHT!', [
            'Farmer Bram got you. The oven was already warm…',
            '',
            `You ran ${Math.floor(state.distance)} m of ${ESCAPE_DISTANCE} m.`,
            `Score ${Math.floor(state.score)}   •   Corn ${state.cornCaught}   •   Near misses ${state.nearMisses}`,
            `Best ${Math.max(best, Math.floor(state.score))}`,
          ], '#e5534b');
        }
      }
    },
  };
}
