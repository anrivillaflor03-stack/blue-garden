import { AmbientCanvas } from './particles.js';
import { notes, letterText } from './data.js';

const FLOWER_COLORS = [
  { main: '#A9D8FF', front: '#D9EEFF', back: '#75B9F2' }, // sky blue
  { main: '#78B7F2', front: '#B9DCFF', back: '#4B91D2' }, // cornflower blue
  { main: '#D5E9FF', front: '#F0F7FF', back: '#A9CFF5' }, // icy blue
  { main: '#638FCB', front: '#9DBCE8', back: '#416DAE' }, // deep blue
  { main: '#B8C9F5', front: '#E1E8FF', back: '#91A8E8' }  // periwinkle
];
const FLOWER_TYPES = ['hydrangea', 'forget-me-not', 'cornflower', 'delphinium'];

function flowerSvg(type) {
  const stem = `<path d="M50 72 Q48 112 50 150" stroke="#668F72" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M49 132 C30 112 20 94 17 76 C35 91 44 111 49 132" fill="#6E9A78"/><path d="M51 118 C68 98 80 80 83 60 C65 77 56 98 51 118" fill="#83AA83"/>`;
  const petal = (cx, cy, rx, ry, rot, color) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="${color}"/>`;
  if (type === 'hydrangea') {
    let blooms = '';
    for (const [x,y] of [[34,37],[50,27],[66,38],[42,51],[59,53],[50,42]]) {
      for (let i=0;i<5;i++) blooms += petal(x+Math.cos(i*Math.PI*2/5)*5,y+Math.sin(i*Math.PI*2/5)*5,5,6,i*72,'var(--tulip-front)');
      blooms += `<circle cx="${x}" cy="${y}" r="2.5" fill="var(--tulip-back)"/>`;
    }
    return `<svg viewBox="0 0 100 150" class="tulip-svg">${stem}${blooms}</svg>`;
  }
  if (type === 'forget-me-not') {
    let blooms='';
    for (const [x,y,r] of [[50,34,1],[32,48,.72],[68,49,.72],[48,60,.65]]) {
      for(let i=0;i<5;i++) blooms += petal(x+Math.cos(i*Math.PI*2/5)*8*r,y+Math.sin(i*Math.PI*2/5)*8*r,5*r,7*r,i*72,'var(--tulip-front)');
      blooms += `<circle cx="${x}" cy="${y}" r="3" fill="#F7E7A2"/>`;
    }
    return `<svg viewBox="0 0 100 150" class="tulip-svg">${stem}${blooms}</svg>`;
  }
  if (type === 'cornflower') {
    let blooms='';
    for(let i=0;i<14;i++) blooms += petal(50+Math.cos(i*Math.PI*2/14)*12,43+Math.sin(i*Math.PI*2/14)*12,4,13,i*360/14,'var(--tulip-front)');
    blooms += `<circle cx="50" cy="43" r="9" fill="var(--tulip-back)"/><circle cx="50" cy="43" r="4" fill="#E9DFA8"/>`;
    return `<svg viewBox="0 0 100 150" class="tulip-svg">${stem}${blooms}</svg>`;
  }
  let blooms='';
  for(const [x,y] of [[50,20],[43,38],[56,54],[48,69]]) {
    for(let i=0;i<6;i++) blooms += petal(x+Math.cos(i*Math.PI/3)*5,y+Math.sin(i*Math.PI/3)*4,4,8,i*60,'var(--tulip-front)');
    blooms += `<circle cx="${x}" cy="${y}" r="3" fill="var(--tulip-back)"/>`;
  }
  return `<svg viewBox="0 0 100 150" class="tulip-svg">${stem}${blooms}</svg>`;
}

const BUTTERFLY_COLORS = ['#A9D8FF', '#78B7F2', '#D5E9FF', '#638FCB', '#FFFFFF'];

document.addEventListener('DOMContentLoaded', () => {
  const giftBox = document.getElementById('gift-box');
  const sceneGiftbox = document.getElementById('scene-giftbox');
  const sceneGarden = document.getElementById('scene-garden');
  const ambientCanvas = new AmbientCanvas('ambient-canvas');
  const audio = document.getElementById('bg-music');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  giftBox.addEventListener('click', () => {
    if (giftBox.classList.contains('opening')) return;
    giftBox.classList.add('opening');

    // Start music quietly and fade the volume in gently over ~7 seconds
    audio.volume = 0;
    audio.play().then(() => {
      fadeAudioVolume(audio, 0.45, 7000);
    }).catch(() => {
      // Audio playback failed (e.g., no file yet or browser policy), ignore silently
    });

    // Trigger sparkles
    const rect = giftBox.getBoundingClientRect();
    setTimeout(() => {
      ambientCanvas.spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2 - 20);
    }, 500);

    // Transition scenes
    setTimeout(() => {
      sceneGiftbox.style.opacity = '0';
      setTimeout(() => {
        sceneGiftbox.style.display = 'none';
        sceneGarden.classList.add('active');
        initGardenLogic(ambientCanvas, prefersReducedMotion);
      }, 1500);
    }, 2500);
  });
});

function fadeAudioVolume(audio, target, durationMs) {
  const start = performance.now();
  const from = audio.volume;
  function step(now) {
    const t = Math.min(1, (now - start) / durationMs);
    audio.volume = from + (target - from) * t;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function initGardenLogic(canvasSystem, prefersReducedMotion) {
  canvasSystem.startGarden(prefersReducedMotion);
  createTulips();
  if (!prefersReducedMotion) createButterflies();

  // Continuous, never-ending petal fall
  setInterval(() => {
    if (!prefersReducedMotion) canvasSystem.spawnPetal();
    if (!prefersReducedMotion && Math.random() > 0.5) canvasSystem.spawnPetal();
  }, 180);

  const envelope = document.getElementById('envelope');
  const endBtn = document.getElementById('end-journey-btn');

  // Fireflies gently twinkle in early — the garden stays lavender/pastel throughout
  if (!prefersReducedMotion) {
    setTimeout(() => {
      canvasSystem.showFireflies = true;
      let fade = setInterval(() => {
        canvasSystem.fireflyAlpha += 0.04;
        if (canvasSystem.fireflyAlpha >= 1) {
          canvasSystem.fireflyAlpha = 1;
          clearInterval(fade);
        }
      }, 200);
    }, 5000);
  }

  // Reveal interactive envelope
  setTimeout(() => {
    envelope.classList.add('active');
  }, 6000);

  // Reveal end button once the garden has had time to fill in
  setTimeout(() => {
    endBtn.classList.add('visible');
  }, 16000);

  setupUIHandlers();
}

function createTulips() {
  const ground = document.getElementById('garden-ground');
  const NUM_TULIPS = 170; // dense DOM layer on top of the canvas-rendered far field

  const clickableIndices = new Set();
  while (clickableIndices.size < notes.length) {
    clickableIndices.add(Math.floor(Math.random() * NUM_TULIPS));
  }

  // Center reference point: the single tulip nearest here blooms first,
  // and every other tulip blooms in a radial wave outward from it — a
  // few at first, then more, then many more as the wave reaches the edges.
  const CENTER_X = 50;
  const CENTER_Y = 50;
  let centerIdx = 0;
  let centerDist = Infinity;

  const placements = [];
  for (let i = 0; i < NUM_TULIPS; i++) {
    const x = Math.random() * 100;
    const yOffset = Math.random() * 100; // 0 (bottom/near) to 100 (top of ground/far)
    const dist = Math.hypot(x - CENTER_X, yOffset - CENTER_Y);
    if (dist < centerDist) {
      centerDist = dist;
      centerIdx = i;
    }
    placements.push({ x, yOffset, dist });
  }

  let noteIdx = 0;
  for (let i = 0; i < NUM_TULIPS; i++) {
    const { x, yOffset, dist } = placements[i];
    const scale = 0.35 + (1 - yOffset / 100) * 0.95;
    const color = FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)];
    const flowerType = FLOWER_TYPES[Math.floor(Math.random() * FLOWER_TYPES.length)];
    const isClickable = clickableIndices.has(i);
    const baseRot = (Math.random() * 10 - 5).toFixed(1);

    let layerClass = 'layer-mid';
    if (yOffset > 66) layerClass = 'layer-back';
    else if (yOffset < 33) layerClass = 'layer-front';

    const el = document.createElement('div');
    el.className = `tulip ${layerClass}` + (isClickable ? ' clickable' : '');
    el.style.left = `${x}%`;
    el.style.bottom = `${yOffset}%`;
    el.style.zIndex = Math.floor(100 - yOffset);

    el.style.setProperty('--tulip-main', color.main);
    el.style.setProperty('--tulip-front', color.front);
    el.style.setProperty('--tulip-back', color.back);
    el.style.setProperty('--target-scale', scale);
    el.style.setProperty('--base-rot', `${baseRot}deg`);

    const swayDelay = Math.random() * -4;
    el.dataset.flower = flowerType;
    el.innerHTML = `<div class="tulip-svg-wrap" style="animation-delay: ${swayDelay}s">${flowerSvg(flowerType)}</div>`;

    if (isClickable) {
      const idx = noteIdx++;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        window.showNotePopup(idx);
      });
    }

    ground.appendChild(el);

    // Radial bloom wave: the center tulip opens first (few), then the
    // wave spreads outward — naturally becoming "more, then many more"
    // since the number of tulips at each radius grows with distance.
    const delay = i === centerIdx ? 250 : 400 + dist * 95 + Math.random() * 350;
    setTimeout(() => {
      el.classList.add('bloom');
    }, delay);
  }
}

function createButterflies() {
  const container = document.getElementById('scene-garden');
  const COUNT = 7;
  for (let i = 0; i < COUNT; i++) {
    const wrap = document.createElement('div');
    wrap.className = 'butterfly-wrap';
    wrap.style.top = `${8 + Math.random() * 45}%`;
    const dur = 26 + Math.random() * 20; // slow, occasional crossings
    const delay = Math.random() * 25;
    wrap.style.animation = `flyAcross ${dur}s cubic-bezier(0.4, 0, 0.6, 1) ${delay}s infinite`;
    const color = BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length];
    wrap.innerHTML = `
      <svg viewBox="0 0 50 50" class="butterfly-svg" style="animation-delay: ${Math.random()}s; fill: ${color}">
        <path d="M25,25 C10,10 0,20 15,35 C0,30 5,45 20,40 C22,35 25,25 25,25 C25,25 28,35 30,40 C45,45 50,30 35,35 C50,20 40,10 25,25 Z"/>
      </svg>
    `;
    container.appendChild(wrap);
  }
}

function spawnFinalBloomTulip() {
  const ground = document.getElementById('garden-ground');
  const color = FLOWER_COLORS[2]; // soft icy blue

  const el = document.createElement('div');
  el.className = 'tulip layer-front final-bloom';
  el.style.left = '50%';
  el.style.bottom = '6%';
  el.style.zIndex = '999';

  el.style.setProperty('--tulip-main', color.main);
  el.style.setProperty('--tulip-front', color.front);
  el.style.setProperty('--tulip-back', color.back);
  el.style.setProperty('--target-scale', '0.75');
  el.style.setProperty('--base-rot', '0deg');

  el.innerHTML = `<div class="tulip-svg-wrap">${flowerSvg('delphinium')}</div>`;

  ground.appendChild(el);
  requestAnimationFrame(() => {
    setTimeout(() => el.classList.add('bloom'), 50);
  });
}

function setupUIHandlers() {
  const backdrop = document.getElementById('backdrop');
  const notePopup = document.getElementById('note-popup');
  const noteText = document.getElementById('note-text');

  const envelope = document.getElementById('envelope');
  const letterOverlay = document.getElementById('letter-overlay');
  const closeLetter = document.getElementById('close-letter');
  const letterContent = document.getElementById('letter-text');

  const endBtn = document.getElementById('end-journey-btn');
  const t1 = document.getElementById('end-text-1');
  const t2 = document.getElementById('end-text-2');
  const t3 = document.getElementById('end-text-3');

  // Format letter text
  letterContent.innerHTML = letterText.replace(/\n/g, '<br/>');

  window.showNotePopup = (idx) => {
    noteText.innerText = notes[idx];
    backdrop.classList.add('active');
    notePopup.classList.add('active');
  };

  const closePopups = () => {
    backdrop.classList.remove('active');
    notePopup.classList.remove('active');
  };

  backdrop.addEventListener('click', closePopups);
  notePopup.addEventListener('click', closePopups);

  envelope.addEventListener('click', () => {
    letterOverlay.classList.add('active');
  });

  closeLetter.addEventListener('click', (e) => {
    e.stopPropagation();
    letterOverlay.classList.remove('active');
  });

  endBtn.addEventListener('click', () => {
    if (endBtn.classList.contains('hidden')) return;
    endBtn.classList.add('hidden');

    // Gentle cinematic sequence — the garden keeps living behind these
    // messages: flowers sway, petals fall, butterflies fly, music plays on.
    setTimeout(() => t1.classList.add('active'), 500);
    setTimeout(() => t1.classList.remove('active'), 4500);

    setTimeout(() => t2.classList.add('active'), 5500);
    setTimeout(() => t2.classList.remove('active'), 9500);

    // Final message fades in and stays forever
    setTimeout(() => t3.classList.add('active'), 10500);

    // One last small white tulip blooms in the foreground after the
    // final message settles in — love keeps growing even after the words end.
    setTimeout(() => spawnFinalBloomTulip(), 13500);
  });
}
