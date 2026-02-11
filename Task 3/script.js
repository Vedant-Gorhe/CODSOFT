// ===== DOM Elements =====
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const buttons = document.querySelectorAll('.btn');

// ===== Calculator State =====
let currentInput = '0';
let previousInput = '';
let operator = null;
let shouldResetScreen = false;
let lastResult = null;

// ===== Attach Event Listeners =====
buttons.forEach(button => {
    button.addEventListener('click', (e) => {
        // Smooth click animation
        button.classList.add('clicked');
        setTimeout(() => button.classList.remove('clicked'), 250);

        // Ripple position
        const rect = button.getBoundingClientRect();
        button.style.setProperty('--x', ((e.clientX - rect.left) / rect.width * 100) + '%');
        button.style.setProperty('--y', ((e.clientY - rect.top) / rect.height * 100) + '%');

        const action = button.dataset.action;
        const value = button.dataset.value;

        if (action === 'number') {
            handleNumber(value);
        } else if (action === 'operator') {
            handleOperator(value);
        } else if (action === 'decimal') {
            handleDecimal();
        } else if (action === 'equals') {
            handleEquals();
        } else if (action === 'clear') {
            handleClear();
        } else if (action === 'delete') {
            handleDelete();
        }
    });
});

// ===== Keyboard Support =====
document.addEventListener('keydown', (e) => {
    if (e.key >= '0' && e.key <= '9') handleNumber(e.key);
    else if (e.key === '.') handleDecimal();
    else if (e.key === '+' || e.key === '-') handleOperator(e.key);
    else if (e.key === '*') handleOperator('*');
    else if (e.key === '/') { e.preventDefault(); handleOperator('/'); }
    else if (e.key === '%') handleOperator('%');
    else if (e.key === 'Enter' || e.key === '=') handleEquals();
    else if (e.key === 'Backspace') handleDelete();
    else if (e.key === 'Escape' || e.key === 'Delete') handleClear();
});

// ===== Handler Functions =====

function handleNumber(num) {
    resultEl.classList.remove('error');

    if (shouldResetScreen) {
        currentInput = '';
        shouldResetScreen = false;
    }

    // Prevent leading zeros (but allow "0.")
    if (currentInput === '0' && num !== '.') {
        currentInput = num;
    } else {
        // Limit input length
        if (currentInput.length >= 15) return;
        currentInput += num;
    }

    updateDisplay();
}

function handleOperator(op) {
    resultEl.classList.remove('error');

    // If there's a pending operation, calculate first
    if (operator !== null && !shouldResetScreen) {
        handleEquals();
    }

    // Prevent operator if current input is invalid
    if (currentInput === '' || currentInput === '-') return;

    previousInput = currentInput;
    operator = op;
    shouldResetScreen = true;

    // Highlight active operator
    clearActiveOperator();
    const activeBtn = document.querySelector(`.btn-operator[data-value="${op}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    updateExpression();
}

function handleDecimal() {
    resultEl.classList.remove('error');

    if (shouldResetScreen) {
        currentInput = '0';
        shouldResetScreen = false;
    }

    // Prevent multiple decimals
    if (currentInput.includes('.')) return;

    if (currentInput === '' || currentInput === '0') {
        currentInput = '0.';
    } else {
        currentInput += '.';
    }

    updateDisplay();
}

function handleEquals() {
    if (operator === null || shouldResetScreen) return;

    const prev = parseFloat(previousInput);
    const curr = parseFloat(currentInput);

    if (isNaN(prev) || isNaN(curr)) {
        showError('Invalid Input');
        return;
    }

    const result = calculate(prev, curr, operator);

    if (result === null) return; // Error already shown

    // Build expression string for display
    const opSymbol = getOperatorSymbol(operator);
    expressionEl.textContent = `${formatNumber(prev)} ${opSymbol} ${formatNumber(curr)} =`;

    // Animate result
    resultEl.classList.add('pop');
    setTimeout(() => resultEl.classList.remove('pop'), 200);

    currentInput = String(result);
    lastResult = result;
    operator = null;
    previousInput = '';
    shouldResetScreen = true;

    clearActiveOperator();
    updateDisplay();
}

function handleClear() {
    currentInput = '0';
    previousInput = '';
    operator = null;
    shouldResetScreen = false;
    lastResult = null;
    expressionEl.textContent = '';
    resultEl.classList.remove('error');
    clearActiveOperator();
    updateDisplay();
}

function handleDelete() {
    resultEl.classList.remove('error');

    if (shouldResetScreen) return;

    if (currentInput.length <= 1 || (currentInput.length === 2 && currentInput.startsWith('-'))) {
        currentInput = '0';
    } else {
        currentInput = currentInput.slice(0, -1);
    }

    updateDisplay();
}

// ===== Core Calculation =====
function calculate(a, b, op) {
    let result;

    if (op === '+') {
        result = a + b;
    } else if (op === '-') {
        result = a - b;
    } else if (op === '*') {
        result = a * b;
    } else if (op === '/') {
        if (b === 0) {
            showError('Cannot divide by 0');
            return null;
        }
        result = a / b;
    } else if (op === '%') {
        if (b === 0) {
            showError('Cannot divide by 0');
            return null;
        }
        result = a % b;
    } else {
        showError('Unknown operator');
        return null;
    }

    // Handle floating-point precision
    return Math.round(result * 1e12) / 1e12;
}

// ===== Display Helpers =====

function updateDisplay() {
    resultEl.textContent = formatDisplayNumber(currentInput);
}

function updateExpression() {
    const opSymbol = getOperatorSymbol(operator);
    expressionEl.textContent = `${formatNumber(parseFloat(previousInput))} ${opSymbol}`;
}

function formatDisplayNumber(numStr) {
    if (numStr === '' || numStr === '-') return numStr || '0';

    // If the string ends with a dot, keep it as-is for user typing
    if (numStr.endsWith('.')) {
        const intPart = numStr.slice(0, -1);
        return Number(intPart).toLocaleString('en-US') + '.';
    }

    // If it contains a decimal
    if (numStr.includes('.')) {
        const [intPart, decPart] = numStr.split('.');
        return Number(intPart).toLocaleString('en-US') + '.' + decPart;
    }

    const num = Number(numStr);
    if (isNaN(num)) return numStr;

    // For very large or very small numbers, use scientific notation
    if (Math.abs(num) >= 1e15) {
        return num.toExponential(6);
    }

    return num.toLocaleString('en-US');
}

function formatNumber(num) {
    if (isNaN(num)) return '0';
    if (Math.abs(num) >= 1e15) return num.toExponential(6);
    return num.toLocaleString('en-US', { maximumFractionDigits: 12 });
}

function getOperatorSymbol(op) {
    if (op === '+') return '+';
    else if (op === '-') return '−';
    else if (op === '*') return '×';
    else if (op === '/') return '÷';
    else if (op === '%') return '%';
    return op;
}

function showError(message) {
    currentInput = '0';
    previousInput = '';
    operator = null;
    shouldResetScreen = true;
    lastResult = null;

    resultEl.textContent = message;
    resultEl.classList.add('error');
    expressionEl.textContent = '';
    clearActiveOperator();

    resultEl.classList.add('pop');
    setTimeout(() => resultEl.classList.remove('pop'), 200);
}

function clearActiveOperator() {
    document.querySelectorAll('.btn-operator').forEach(btn => btn.classList.remove('active'));
}
