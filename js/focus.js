/* AUS Workspace — Focus timer: rocket canvas, timer controls, launch animation, confetti.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ====================================================================
// 🚀 FOCUS TIMER — ROCKET LAUNCH
// ====================================================================

function renderFocus() {
  if (currentView !== 'focus') return;

  const mins = Math.floor(timerState.remaining / 60);
  const secs = timerState.remaining % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const phase = timerState.running && !timerState.paused ? 'Igniting... 🔥' :
                timerState.completed ? 'Liftoff! 🚀' :
                timerState.paused ? 'Paused ⏸️' : 'Ready on pad 🚀';

  const sessions = loadSessions();
  const sessionLog = sessions.length > 0 ? `
    <div class="focus-sessions">
      <div class="focus-sessions-title">🚀 Launched Sessions</div>
      ${sessions.slice().reverse().slice(0, 10).map(s => `
        <div class="focus-session-item">
          🚀 <span>${s.duration} min deep work</span>
          <span class="s-date">${s.date}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  const quoteIndex = Math.floor(Math.random() * MOTIVATIONS.length);

  document.getElementById('mainContent').innerHTML = `
    <div class="focus-view">
      <div class="focus-header">
        <div class="focus-title">🚀 Focus Timer</div>
        <div class="focus-subtitle">${timerState.completed ? '✨ Mission complete! ✨' : 'Fuel a session, launch the rocket'}</div>
      </div>

      <div class="focus-canvas-wrap ${timerState.completed ? 'focus-complete' : ''}">
        <canvas class="focus-canvas" id="focusCanvas" width="320" height="320"></canvas>
        <div class="focus-timer-display">
          <div class="focus-time">${timeStr}</div>
          <div class="focus-phase">${phase}</div>
        </div>
      </div>

      <div class="focus-motivation" id="focusMotivation">
        ${timerState.completed ? '🚀 Liftoff! Mission accomplished, ' + (AUTH.username || '') + '! 🎉' : MOTIVATIONS[quoteIndex]}
      </div>

      <div class="focus-controls">
        ${!timerState.running && !timerState.completed ? [15, 25, 45].map(d => `
          <button class="focus-duration-btn${timerState.selectedDuration === d * 60 && !timerState.showingCustom ? ' active' : ''}" onclick="selectDuration(${d * 60})">
            ${d === 15 ? '🚀' : d === 25 ? '⚡' : '🔥'} ${d} min
          </button>
        `).join('') : ''}
        ${!timerState.running && !timerState.completed ? `
          <span class="focus-custom-wrap" id="focusCustomWrap">
            ${timerState.showingCustom ? `
              <input class="focus-custom-input" id="focusCustomInput" type="number" min="1" max="180" value="${Math.floor(timerState.customMinutes || 10)}" placeholder="min" onkeydown="if(event.key==='Enter')applyCustomDuration()">
              <button class="focus-duration-btn active" onclick="applyCustomDuration()" title="Apply">✓</button>
            ` : `
              <button class="focus-duration-btn${timerState.customActive ? ' active' : ''}" onclick="showCustomDuration()">⏱️ Custom</button>
            `}
          </span>
        ` : ''}
      </div>

      <div class="focus-controls">
        ${timerState.completed ? `
          <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Start new session">
            <i class="fa-solid fa-rotate"></i>
          </button>
        ` : timerState.running && timerState.paused ? `
          <button class="focus-action-btn focus-start-btn" onclick="resumeTimer()" title="Resume"><i class="fa-solid fa-play"></i></button>
          <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
        ` : timerState.running ? `
          <button class="focus-action-btn focus-pause-btn" onclick="pauseTimer()" title="Pause"><i class="fa-solid fa-pause"></i></button>
          <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
        ` : `
          <button class="focus-action-btn focus-start-btn" onclick="startTimer()" title="Start Focus">
            <i class="fa-solid fa-play"></i>
          </button>
        `}
      </div>

      ${sessionLog}
    </div>
  `;

  drawRocket(timerState.growth);
}

// ===== ROCKET CANVAS DRAWING =====
const ROCKET_STARS = [
  [30,40],[60,90],[90,30],[130,70],[180,25],[210,80],[250,45],[280,95],
  [40,130],[120,110],[200,120],[260,130],[70,160],[150,150],[230,160]
];

function drawRocket(growth) {
  const canvas = document.getElementById('focusCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;

  ctx.clearRect(0, 0, w, h);

  // Deep space background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07070d');
  bg.addColorStop(1, '#0d1117');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Stars (deterministic)
  ROCKET_STARS.forEach(([sx, sy], i) => {
    const tw = 0.5 + ((i * 37) % 10) / 10;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + tw * 0.4})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant planet
  ctx.fillStyle = 'rgba(49,118,244,0.35)';
  ctx.beginPath();
  ctx.arc(268, 40, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(49,118,244,0.18)';
  ctx.beginPath();
  ctx.arc(250, 32, 6, 0, Math.PI * 2);
  ctx.fill();

  // Launchpad
  const padY = h - 34;
  ctx.fillStyle = '#161b22';
  roundRectPath(ctx, cx - 70, padY, 140, 16, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(37,193,155,0.25)';
  ctx.fillRect(cx - 70, padY, 140, 3);
  ctx.strokeStyle = '#2d333b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 50, padY); ctx.lineTo(cx - 50, padY + 12);
  ctx.moveTo(cx + 50, padY); ctx.lineTo(cx + 50, padY + 12);
  ctx.stroke();

  // Fuel gauge
  const barX = 24, barBottomY = h - 24, barH = h - 90, barW = 10;
  ctx.fillStyle = '#161b22';
  roundRectPath(ctx, barX, barBottomY - barH, barW, barH, 5);
  ctx.fill();
  const fuelH = barH * (growth / 100);
  if (fuelH > 1) {
    const fg = ctx.createLinearGradient(0, barBottomY, 0, barBottomY - fuelH);
    fg.addColorStop(0, '#25c19b');
    fg.addColorStop(1, '#8ef5d4');
    ctx.fillStyle = fg;
    roundRectPath(ctx, barX, barBottomY - fuelH, barW, fuelH, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#9a9aa6';
  ctx.font = '11px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(growth) + '%', barX + barW + 16, barBottomY - barH / 2 + 4);

  // Launch progress (rocket rises after completion)
  let launchProgress = 0;
  if (timerState.completed && timerState.launchedAt) {
    launchProgress = Math.min(1, (Date.now() - timerState.launchedAt) / 1300);
  }
  const rise = launchProgress * (h * 0.72);
  const rocketY = padY - rise;

  // Flame under rocket
  if (growth > 2 || launchProgress > 0) {
    const flameSize = Math.max(6, 8 + (growth / 100) * 30);
    const fl = ctx.createLinearGradient(0, rocketY, 0, rocketY + flameSize + 24);
    fl.addColorStop(0, '#8ef5d4');
    fl.addColorStop(0.35, '#25c19b');
    fl.addColorStop(1, 'rgba(37,193,155,0)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.moveTo(cx - 9, rocketY);
    ctx.quadraticCurveTo(cx - 15, rocketY + flameSize * 0.6, cx - 4, rocketY + flameSize);
    ctx.quadraticCurveTo(cx, rocketY + flameSize + 14 + flameSize * 0.3, cx + 4, rocketY + flameSize);
    ctx.quadraticCurveTo(cx + 15, rocketY + flameSize * 0.6, cx + 9, rocketY);
    ctx.closePath();
    ctx.fill();
  }

  // Smoke puffs while launching
  if (launchProgress > 0 && launchProgress < 0.55) {
    ctx.fillStyle = `rgba(156,163,175,${0.4 * (1 - launchProgress)})`;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i - 1.5) * 26, padY + 6 + (i % 2) * 6, 8 + (i * 3) * (1 - launchProgress), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Speed lines while launching
  if (launchProgress > 0) {
    ctx.strokeStyle = `rgba(142,245,212,${0.6 * launchProgress})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const sx = cx - 40 + i * 18;
      ctx.beginPath();
      ctx.moveTo(sx, padY + 8 + (i % 3) * 8);
      ctx.lineTo(sx, padY - 20 - launchProgress * 60);
      ctx.stroke();
    }
  }

  // Rocket
  const rw = 30, rh = 62;
  const bodyTop = rocketY - rh;

  // Fins
  ctx.fillStyle = '#2d333b';
  ctx.beginPath();
  ctx.moveTo(cx - rw/2, rocketY - 16);
  ctx.lineTo(cx - rw/2 - 12, rocketY);
  ctx.lineTo(cx - rw/2 + 4, rocketY - 2);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + rw/2, rocketY - 16);
  ctx.lineTo(cx + rw/2 + 12, rocketY);
  ctx.lineTo(cx + rw/2 - 4, rocketY - 2);
  ctx.closePath(); ctx.fill();

  // Body
  const bodyGrad = ctx.createLinearGradient(cx - rw/2, 0, cx + rw/2, 0);
  bodyGrad.addColorStop(0, '#c9d1d9');
  bodyGrad.addColorStop(0.5, '#f4f4f2');
  bodyGrad.addColorStop(1, '#9aa0a8');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(cx, bodyTop);
  ctx.quadraticCurveTo(cx + rw/2, bodyTop + 10, cx + rw/2, rocketY - 18);
  ctx.lineTo(cx + rw/2, rocketY - 2);
  ctx.lineTo(cx - rw/2, rocketY - 2);
  ctx.lineTo(cx - rw/2, rocketY - 18);
  ctx.quadraticCurveTo(cx - rw/2, bodyTop + 10, cx, bodyTop);
  ctx.closePath(); ctx.fill();

  // Nose cone accent
  ctx.fillStyle = '#25c19b';
  ctx.beginPath();
  ctx.moveTo(cx, bodyTop);
  ctx.quadraticCurveTo(cx + rw/2, bodyTop + 10, cx + rw/2, rocketY - 18);
  ctx.lineTo(cx + rw/2 - 2, rocketY - 20);
  ctx.lineTo(cx - rw/2 + 2, rocketY - 20);
  ctx.lineTo(cx - rw/2, rocketY - 18);
  ctx.quadraticCurveTo(cx - rw/2, bodyTop + 10, cx, bodyTop);
  ctx.closePath(); ctx.fill();

  // Window
  ctx.fillStyle = '#0a0a10';
  ctx.beginPath();
  ctx.arc(cx, rocketY - 24, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8ef5d4';
  ctx.beginPath();
  ctx.arc(cx - 2, rocketY - 26, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Glow ring around window while running
  if (timerState.running && !timerState.paused) {
    ctx.strokeStyle = `rgba(142,245,212,${0.4 + 0.3 * Math.sin(Date.now() / 250)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, rocketY - 24, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ===== TIMER CONTROLS =====
function selectDuration(seconds) {
  timerState.selectedDuration = seconds;
  timerState.duration = seconds;
  timerState.total = seconds;
  timerState.remaining = seconds;
  timerState.growth = 0;
  timerState.completed = false;
  timerState.showingCustom = false;
  timerState.customActive = false;
  stopLaunchAnim();
  renderFocus();
}

function showCustomDuration() {
  timerState.showingCustom = true;
  timerState.customActive = true;
  renderFocus();
  setTimeout(() => {
    const inp = document.getElementById('focusCustomInput');
    if (inp) { inp.focus(); inp.select(); }
  }, 100);
}

function applyCustomDuration() {
  const inp = document.getElementById('focusCustomInput');
  if (!inp) return;
  const mins = parseInt(inp.value);
  if (!mins || mins < 1 || mins > 180) {
    toast('Please enter 1-180 minutes!', 'err');
    return;
  }
  timerState.customMinutes = mins;
  const secs = mins * 60;
  timerState.selectedDuration = secs;
  timerState.duration = secs;
  timerState.total = secs;
  timerState.remaining = secs;
  timerState.growth = 0;
  timerState.completed = false;
  timerState.showingCustom = false;
  timerState.customActive = true;
  stopLaunchAnim();
  renderFocus();
  toast(`⏱️ ${mins} min custom session!`, 'ok');
}

function tickTimer() {
  timerState.remaining--;
  timerState.growth = ((timerState.total - timerState.remaining) / timerState.total) * 100;

  if (timerState.remaining <= 0) {
    clearInterval(timerState.interval);
    timerState.interval = null;
    timerState.remaining = 0;
    timerState.growth = 100;
    timerState.running = false;
    timerState.completed = true;
    completeTimer();
    return;
  }

  updateTimerDisplay();
}

function updateTimerDisplay() {
  const mins = Math.floor(timerState.remaining / 60);
  const secs = timerState.remaining % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const timeEl = document.querySelector('.focus-time');
  if (timeEl) timeEl.textContent = timeStr;

  const phaseEl = document.querySelector('.focus-phase');
  if (phaseEl) {
    phaseEl.textContent = timerState.paused ? 'Paused ⏸️' : 'Igniting... 🔥';
  }

  if (Math.random() < 0.05) {
    const motEl = document.getElementById('focusMotivation');
    if (motEl) motEl.textContent = MOTIVATIONS[Math.floor(Math.random() * MOTIVATIONS.length)];
  }

  drawRocket(timerState.growth);
}

function startTimer() {
  if (timerState.running) return;
  timerState.running = true;
  timerState.paused = false;
  timerState.completed = false;
  timerState.duration = timerState.selectedDuration;
  timerState.total = timerState.selectedDuration;
  timerState.remaining = timerState.selectedDuration;
  timerState.growth = 0;

  const timeEl = document.querySelector('.focus-time');
  const mins = Math.floor(timerState.remaining / 60);
  const secs = timerState.remaining % 60;
  if (timeEl) timeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const phaseEl = document.querySelector('.focus-phase');
  if (phaseEl) phaseEl.textContent = 'Igniting... 🔥';

  updateFocusControls();

  timerState.interval = setInterval(tickTimer, 1000);
}

function updateFocusControls() {
  const allControls = document.querySelectorAll('.focus-controls');
  const lastControls = allControls[allControls.length - 1];
  if (!lastControls) return;

  if (timerState.completed) {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Start new session">
        <i class="fa-solid fa-rotate"></i>
      </button>
    `;
  } else if (timerState.running && timerState.paused) {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-start-btn" onclick="resumeTimer()" title="Resume"><i class="fa-solid fa-play"></i></button>
      <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
    `;
  } else if (timerState.running) {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-pause-btn" onclick="pauseTimer()" title="Pause"><i class="fa-solid fa-pause"></i></button>
      <button class="focus-action-btn focus-reset-btn" onclick="resetTimer()" title="Reset"><i class="fa-solid fa-stop"></i></button>
    `;
  } else {
    lastControls.innerHTML = `
      <button class="focus-action-btn focus-start-btn" onclick="startTimer()" title="Start Focus">
        <i class="fa-solid fa-play"></i>
      </button>
    `;
  }
}

function pauseTimer() {
  timerState.paused = true;
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  updateTimerDisplay();
  updateFocusControls();
}

function resumeTimer() {
  timerState.paused = false;
  updateFocusControls();
  timerState.interval = setInterval(tickTimer, 1000);
}

function resetTimer() {
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  timerState.running = false;
  timerState.paused = false;
  timerState.completed = false;
  timerState.remaining = timerState.selectedDuration;
  timerState.duration = timerState.selectedDuration;
  timerState.total = timerState.selectedDuration;
  timerState.growth = 0;
  timerState.showingCustom = false;
  stopLaunchAnim();
  renderFocus();
}

function completeTimer() {
  const sessions = loadSessions();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  sessions.push({
    id: uid(),
    duration: Math.floor(timerState.duration / 60),
    date: dateStr,
    timestamp: now.toISOString()
  });
  saveSessions(sessions);

  renderFocus();

  toast('🚀 Liftoff! Mission accomplished! 🎉', 'ok');

  launchConfetti();
  startLaunchAnim();

  setTimeout(() => {
    const msg = document.getElementById('focusMotivation');
    if (msg) msg.textContent = '🚀 Liftoff! Mission accomplished, ' + (AUTH.username || '') + '! 🎉';
  }, 100);
}

// ===== LAUNCH ANIMATION =====
function startLaunchAnim() {
  stopLaunchAnim();
  timerState.launchedAt = Date.now();
  const draw = () => {
    drawRocket(100);
    if (Date.now() - timerState.launchedAt < 1350) {
      timerState.launchAnim = requestAnimationFrame(draw);
    }
  };
  draw();
}

function stopLaunchAnim() {
  if (timerState.launchAnim) {
    cancelAnimationFrame(timerState.launchAnim);
    timerState.launchAnim = null;
  }
  timerState.launchedAt = null;
}

// ===== CONFETTI =====
function launchConfetti() {
  const container = document.createElement('div');
  container.className = 'confetti-container';
  document.body.appendChild(container);

  const colors = ['#25C19B', '#8EF5D4', '#FFD166', '#3176F4', '#B388FF', '#4DD0E1', '#69F0AE', '#FF8A80'];

  for (let i = 0; i < 70; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = (5 + Math.random() * 8) + 'px';
    piece.style.height = (5 + Math.random() * 8) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    piece.style.animationDuration = (2 + Math.random() * 2) + 's';
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 4000);
}
