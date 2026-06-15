/**
 * CALC PRO — Calculator Logic
 * Features: Basic arithmetic, %, sign toggle, sqrt, square,
 *           history panel, keyboard support, ripple effects,
 *           smart display sizing, expression tracking.
 */

'use strict';

/* ============================================================
   STATE
   ============================================================ */
const state = {
  currentValue:    '0',      // what's shown on display
  previousValue:   '',       // operand before operator
  operator:        null,     // current pending operator
  expression:      '',       // full expression string (for display)
  justEvaluated:   false,    // true right after pressing =
  hasDecimal:      false,    // decimal point guard
  history:         [],       // array of { expr, result } objects
  historyVisible:  false,
};

/* ============================================================
   DOM REFERENCES
   ============================================================ */
const resultDisplay     = document.getElementById('result-display');
const expressionDisplay = document.getElementById('expression-display');
const historyPanel      = document.getElementById('history-panel');
const historyList       = document.getElementById('history-list');
const clearHistoryBtn   = document.getElementById('clear-history-btn');
const keypad            = document.getElementById('keypad');

/* ============================================================
   DISPLAY HELPERS
   ============================================================ */

/**
 * Dynamically shrink result font if number is too long.
 */
function updateResultDisplay(value) {
  resultDisplay.classList.remove('shrink-1', 'shrink-2', 'shrink-3', 'error');
  resultDisplay.textContent = value;

  const len = value.replace('.', '').replace('-', '').length;
  if      (len > 14) resultDisplay.classList.add('shrink-3');
  else if (len > 10) resultDisplay.classList.add('shrink-2');
  else if (len >  7) resultDisplay.classList.add('shrink-1');
}

/**
 * Format a raw number string for display (add commas, limit decimals).
 */
function formatDisplay(raw) {
  if (raw === 'Error' || raw === 'Infinity' || raw === '-Infinity' || raw === 'NaN') return raw;
  const num = parseFloat(raw);
  if (isNaN(num)) return raw;

  // If integer representation fits, show without forced decimals
  const str = String(num);
  if (str.length > 15) {
    // Use exponential for very long numbers
    return num.toPrecision(10).replace(/\.?0+e/, 'e');
  }
  return str;
}

/**
 * Flash result when = is pressed.
 */
function flashResult() {
  resultDisplay.classList.remove('result-flash');
  void resultDisplay.offsetWidth; // reflow
  resultDisplay.classList.add('result-flash');
}

/**
 * Show an error on the display.
 */
function showError(msg = 'Error') {
  resultDisplay.textContent = msg;
  resultDisplay.classList.add('error');
  state.currentValue  = '0';
  state.previousValue = '';
  state.operator      = null;
  state.expression    = '';
  state.justEvaluated = false;
  state.hasDecimal    = false;
  expressionDisplay.textContent = '';
}

/* ============================================================
   OPERATOR HIGHLIGHT
   ============================================================ */
function highlightOperator(op) {
  document.querySelectorAll('.btn-operator').forEach(btn => {
    btn.classList.remove('active');
    if (op && btn.dataset.value === op) {
      btn.classList.add('active');
    }
  });
}

/* ============================================================
   CORE CALCULATION
   ============================================================ */

/**
 * Map display symbols to JS operators.
 */
const opMap = { '÷': '/', '×': '*', '−': '-', '+': '+' };

/**
 * Perform arithmetic on two numeric strings.
 * Returns result as a string.
 */
function calculate(prev, curr, op) {
  const a = parseFloat(prev);
  const b = parseFloat(curr);
  if (isNaN(a) || isNaN(b)) return 'Error';

  let result;
  switch (op) {
    case '+': result = a + b; break;
    case '−': result = a - b; break;
    case '×': result = a * b; break;
    case '÷':
      if (b === 0) return 'Undefined';  // divide by zero
      result = a / b;
      break;
    default:   return 'Error';
  }

  if (!isFinite(result)) return 'Overflow';

  // Avoid floating point noise: round to 12 significant digits
  const rounded = parseFloat(result.toPrecision(12));
  return String(rounded);
}

/* ============================================================
   ACTION HANDLERS
   ============================================================ */

function handleNumber(value) {
  resultDisplay.classList.remove('error');

  // After evaluation, start fresh
  if (state.justEvaluated) {
    state.currentValue  = value === '0' ? '0' : value;
    state.expression    = '';
    state.justEvaluated = false;
    state.hasDecimal    = false;
    updateResultDisplay(state.currentValue);
    return;
  }

  // Limit input length
  if (state.currentValue.replace('.','').replace('-','').length >= 15) return;

  if (state.currentValue === '0' && value !== '.') {
    state.currentValue = value;
  } else {
    state.currentValue += value;
  }

  updateResultDisplay(state.currentValue);
}

function handleDecimal() {
  if (state.justEvaluated) {
    state.currentValue  = '0.';
    state.justEvaluated = false;
    state.hasDecimal    = true;
    state.expression    = '';
    updateResultDisplay('0.');
    return;
  }

  if (state.hasDecimal) return;
  state.hasDecimal    = true;
  state.currentValue += '.';
  updateResultDisplay(state.currentValue);
}

function handleOperator(op) {
  resultDisplay.classList.remove('error');
  highlightOperator(op);

  // Chain operations: if there's a pending operator and user hasn't just evaluated
  if (state.operator && !state.justEvaluated && state.previousValue !== '') {
    const result = calculate(state.previousValue, state.currentValue, state.operator);
    if (result === 'Error' || result === 'Undefined' || result === 'Overflow') {
      showError(result);
      return;
    }
    state.expression   = formatDisplay(result) + ' ' + op + ' ';
    state.previousValue = result;
    updateResultDisplay(formatDisplay(result));
  } else {
    state.expression   = (state.currentValue) + ' ' + op + ' ';
    state.previousValue = state.currentValue;
  }

  state.operator      = op;
  state.currentValue  = '0';
  state.hasDecimal    = false;
  state.justEvaluated = false;

  expressionDisplay.textContent = state.expression;
}

function handleEquals() {
  if (!state.operator || state.previousValue === '') return;

  const expr = state.expression + state.currentValue;
  expressionDisplay.textContent = expr + ' =';

  const result = calculate(state.previousValue, state.currentValue, state.operator);

  if (result === 'Error' || result === 'Undefined' || result === 'Overflow') {
    showError(result);
    return;
  }

  const formatted = formatDisplay(result);

  // Add to history
  addHistory(expr, formatted);

  // Update state
  state.previousValue = result;
  state.currentValue  = result;
  state.operator      = null;
  state.justEvaluated = true;
  state.hasDecimal    = result.includes('.');
  state.expression    = '';

  highlightOperator(null);
  updateResultDisplay(formatted);
  flashResult();
}

function handleClear() {
  state.currentValue  = '0';
  state.previousValue = '';
  state.operator      = null;
  state.expression    = '';
  state.justEvaluated = false;
  state.hasDecimal    = false;

  highlightOperator(null);
  updateResultDisplay('0');
  expressionDisplay.textContent = '';
  resultDisplay.classList.remove('error');
}

function handleSign() {
  if (state.currentValue === '0' || state.currentValue === 'Error') return;
  if (state.currentValue.startsWith('-')) {
    state.currentValue = state.currentValue.slice(1);
  } else {
    state.currentValue = '-' + state.currentValue;
  }
  updateResultDisplay(state.currentValue);
}

function handlePercent() {
  const num = parseFloat(state.currentValue);
  if (isNaN(num)) return;
  const result = String(num / 100);
  state.currentValue = result;
  state.hasDecimal   = result.includes('.');
  updateResultDisplay(result);
}

function handleBackspace() {
  if (state.justEvaluated || state.currentValue === 'Error') {
    handleClear();
    return;
  }

  if (state.currentValue.length <= 1 || (state.currentValue.length === 2 && state.currentValue.startsWith('-'))) {
    state.currentValue = '0';
    state.hasDecimal   = false;
  } else {
    if (state.currentValue.slice(-1) === '.') state.hasDecimal = false;
    state.currentValue = state.currentValue.slice(0, -1);
  }
  updateResultDisplay(state.currentValue);
}

function handleSqrt() {
  const num = parseFloat(state.currentValue);
  if (num < 0) { showError('Error'); return; }
  const result = String(parseFloat(Math.sqrt(num).toPrecision(12)));
  expressionDisplay.textContent = `√(${state.currentValue}) =`;
  state.currentValue  = result;
  state.hasDecimal    = result.includes('.');
  state.justEvaluated = true;
  updateResultDisplay(formatDisplay(result));
  flashResult();
}

function handleSquare() {
  const num = parseFloat(state.currentValue);
  const result = String(parseFloat((num * num).toPrecision(12)));
  expressionDisplay.textContent = `(${state.currentValue})² =`;
  state.currentValue  = result;
  state.hasDecimal    = result.includes('.');
  state.justEvaluated = true;
  updateResultDisplay(formatDisplay(result));
  flashResult();
}

/* ============================================================
   HISTORY
   ============================================================ */

function addHistory(expr, result) {
  state.history.push({ expr, result });
  if (state.history.length > 30) state.history.shift();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  state.history.forEach((item, idx) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.setAttribute('aria-label', `${item.expr} equals ${item.result}`);
    li.innerHTML = `${item.expr} = <span>${item.result}</span>`;
    li.addEventListener('click', () => {
      state.currentValue  = item.result;
      state.justEvaluated = true;
      state.hasDecimal    = item.result.includes('.');
      expressionDisplay.textContent = item.expr + ' =';
      updateResultDisplay(formatDisplay(item.result));
      toggleHistory(false);
    });
    historyList.appendChild(li);
  });
}

function toggleHistory(forceState) {
  state.historyVisible = forceState !== undefined ? forceState : !state.historyVisible;
  historyPanel.classList.toggle('open', state.historyVisible);
}

clearHistoryBtn.addEventListener('click', () => {
  state.history = [];
  renderHistory();
  toggleHistory(false);
});

/* ============================================================
   RIPPLE EFFECT
   ============================================================ */
function createRipple(btn, event) {
  const circle    = document.createElement('span');
  const diameter  = Math.max(btn.clientWidth, btn.clientHeight);
  const radius    = diameter / 2;
  const rect      = btn.getBoundingClientRect();

  circle.style.width  = circle.style.height = `${diameter}px`;
  circle.style.left   = `${event.clientX - rect.left  - radius}px`;
  circle.style.top    = `${event.clientY - rect.top   - radius}px`;
  circle.classList.add('ripple');

  const existing = btn.querySelector('.ripple');
  if (existing) existing.remove();
  btn.appendChild(circle);
}

/* ============================================================
   EVENT DELEGATION — Keypad Clicks
   ============================================================ */
keypad.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  createRipple(btn, e);

  const action = btn.dataset.action;
  const value  = btn.dataset.value;

  switch (action) {
    case 'number':    handleNumber(value);   break;
    case 'decimal':   handleDecimal();        break;
    case 'operator':  handleOperator(value); break;
    case 'equals':    handleEquals();         break;
    case 'clear':     handleClear();          break;
    case 'sign':      handleSign();           break;
    case 'percent':   handlePercent();        break;
    case 'backspace': handleBackspace();      break;
    case 'sqrt':      handleSqrt();           break;
    case 'square':    handleSquare();         break;
    case 'history':   toggleHistory();        break;
  }
});

/* ============================================================
   KEYBOARD SUPPORT
   ============================================================ */
const keyMap = {
  '0': () => handleNumber('0'),
  '1': () => handleNumber('1'),
  '2': () => handleNumber('2'),
  '3': () => handleNumber('3'),
  '4': () => handleNumber('4'),
  '5': () => handleNumber('5'),
  '6': () => handleNumber('6'),
  '7': () => handleNumber('7'),
  '8': () => handleNumber('8'),
  '9': () => handleNumber('9'),
  '.': () => handleDecimal(),
  ',': () => handleDecimal(),
  '+': () => handleOperator('+'),
  '-': () => handleOperator('−'),
  '*': () => handleOperator('×'),
  '/': () => handleOperator('÷'),
  'Enter':      () => handleEquals(),
  '=':          () => handleEquals(),
  'Backspace':  () => handleBackspace(),
  'Delete':     () => handleClear(),
  'Escape':     () => handleClear(),
  '%':          () => handlePercent(),
};

document.addEventListener('keydown', (e) => {
  // Don't intercept when typing in inputs
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const handler = keyMap[e.key];
  if (handler) {
    e.preventDefault();
    handler();

    // Visual feedback: find matching button and briefly highlight it
    const btnEl = findButtonForKey(e.key);
    if (btnEl) {
      btnEl.classList.add('key-pressed');
      setTimeout(() => btnEl.classList.remove('key-pressed'), 150);
    }
  }
});

function findButtonForKey(key) {
  const map = {
    '0': 'btn-0', '1': 'btn-1', '2': 'btn-2', '3': 'btn-3',
    '4': 'btn-4', '5': 'btn-5', '6': 'btn-6', '7': 'btn-7',
    '8': 'btn-8', '9': 'btn-9',
    '.': 'btn-dot', ',': 'btn-dot',
    '+': 'btn-add', '-': 'btn-subtract',
    '*': 'btn-multiply', '/': 'btn-divide',
    'Enter': 'btn-equals', '=': 'btn-equals',
    'Backspace': 'btn-backspace', 'Delete': 'btn-ac', 'Escape': 'btn-ac',
    '%': 'btn-percent',
  };
  const id = map[key];
  return id ? document.getElementById(id) : null;
}

// Add key-pressed style dynamically
const style = document.createElement('style');
style.textContent = `.key-pressed { transform: scale(0.93) !important; filter: brightness(1.2); }`;
document.head.appendChild(style);

/* ============================================================
   INIT
   ============================================================ */
updateResultDisplay('0');
expressionDisplay.textContent = '';
