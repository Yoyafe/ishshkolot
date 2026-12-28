// Tab navigation
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.remove('active'));
    tabPanels.forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    const targetPanel = document.getElementById(targetId);
    if (targetPanel) {
      targetPanel.classList.add('active');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

// Value Scale Interactive Simulator
const inkRatioInput = document.getElementById('inkRatio');
const inkRatioVal = document.getElementById('inkRatioVal');
const waterRatioVal = document.getElementById('waterRatioVal');
const wetSample = document.getElementById('wetSample');
const drySample = document.getElementById('drySample');
const simHint = document.getElementById('simHint');

function updateSimulator() {
  if (!inkRatioInput) return;
  const ink = parseInt(inkRatioInput.value, 10);
  const water = 100 - ink;
  inkRatioVal.textContent = ink + '%';
  waterRatioVal.textContent = water + '%';

  const wetAlpha = Math.min(1, ink / 100).toFixed(2);
  const dryAlpha = Math.max(0.04, (ink / 100) * 0.78).toFixed(2);

  wetSample.style.background = `rgba(22, 26, 30, ${wetAlpha})`;
  drySample.style.background = `rgba(22, 26, 30, ${dryAlpha})`;

  if (ink <= 18) {
    simHint.textContent = 'טווח: שטיפה בהירה (Light Wash) — שמיים והצללות ראשוניות.';
  } else if (ink <= 60) {
    simHint.textContent = 'טווח: שטיפת ביניים (Mid-Tone) — צללים מוטלים וטקסטורות.';
  } else {
    simHint.textContent = 'טווח: שטיפה כהה / אטומה (Dark) — נקודות מוקד וצללים עמוקים.';
  }
}

if (inkRatioInput) {
  inkRatioInput.addEventListener('input', updateSimulator);
  updateSimulator();
}

// Field Checklist with localStorage
const checkboxes = document.querySelectorAll('#fieldChecklist input[type="checkbox"]');
const checklistStatus = document.getElementById('checklistStatus');
const resetChecklistBtn = document.getElementById('resetChecklist');

function updateChecklistStatus() {
  const total = checkboxes.length;
  const checked = Array.from(checkboxes).filter((c) => c.checked).length;
  if (checklistStatus) {
    checklistStatus.textContent = `${checked} מתוך ${total} פריטים מסומנים`;
  }
}

checkboxes.forEach((chk) => {
  const key = chk.dataset.key;
  if (localStorage.getItem(key) === '1') {
    chk.checked = true;
  }
  chk.addEventListener('change', () => {
    localStorage.setItem(key, chk.checked ? '1' : '0');
    updateChecklistStatus();
  });
});

if (resetChecklistBtn) {
  resetChecklistBtn.addEventListener('click', () => {
    checkboxes.forEach((chk) => {
      chk.checked = false;
      localStorage.removeItem(chk.dataset.key);
    });
    updateChecklistStatus();
  });
}
updateChecklistStatus();

// 15-Minute Exercise Timer
let remainingSeconds = 15 * 60;
let timerInterval = null;

const timerDisplay = document.getElementById('timerDisplay');
const timerPhase = document.getElementById('timerPhase');
const startTimerBtn = document.getElementById('startTimer');
const pauseTimerBtn = document.getElementById('pauseTimer');
const resetTimerBtn = document.getElementById('resetTimer');

function renderTimer() {
  const mins = Math.floor(remainingSeconds / 60).toString().padStart(2, '0');
  const secs = (remainingSeconds % 60).toString().padStart(2, '0');
  if (timerDisplay) timerDisplay.textContent = `${mins}:${secs}`;

  if (!timerPhase) return;
  if (remainingSeconds === 0) {
    timerPhase.textContent = 'הזמן הסתיים! עצור והתבונן במסות האור והצל שיצרת.';
  } else if (remainingSeconds > 10 * 60) {
    timerPhase.textContent = 'שלב 1 (0–5 דקות): שטיפה בהירה ומסות רחבות.';
  } else if (remainingSeconds > 5 * 60) {
    timerPhase.textContent = 'שלב 2 (5–10 דקות): שטיפת ביניים וצללים מוטלים.';
  } else {
    timerPhase.textContent = 'שלב 3 (10–15 דקות): שטיפה כהה ונגיעות מוקד.';
  }
}

if (startTimerBtn) {
  startTimerBtn.addEventListener('click', () => {
    if (timerInterval) return;
    timerInterval = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds--;
        renderTimer();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
      }
    }, 1000);
    renderTimer();
  });
}

if (pauseTimerBtn) {
  pauseTimerBtn.addEventListener('click', () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  });
}

if (resetTimerBtn) {
  resetTimerBtn.addEventListener('click', () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    remainingSeconds = 15 * 60;
    renderTimer();
  });
}
renderTimer();
