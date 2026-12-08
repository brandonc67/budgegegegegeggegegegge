const STORAGE_KEY = 'robux-quest-v1';

const defaultState = {
  goalName: 'Grow your goal',
  goalAmount: 500,
  transactions: []
};

let state = loadState();
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && typeof stored === 'object') return { ...defaultState, ...stored, transactions: Array.isArray(stored.transactions) ? stored.transactions : [] };
  } catch (error) {
    console.warn('Could not load saved budget data.', error);
  }
  return { ...defaultState };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  $('#saveStatus').textContent = 'Just saved';
  window.clearTimeout(saveState.statusTimer);
  saveState.statusTimer = window.setTimeout(() => { $('#saveStatus').textContent = 'Saved on this device'; }, 1700);
}

function formatRobux(amount) {
  return `R$${Math.round(amount).toLocaleString('en-US')}`;
}

function getTotals() {
  const income = state.transactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
  const expense = state.transactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
  return { income, expense, balance: Math.max(0, income - expense), rawBalance: income - expense };
}

function getStage(progress) {
  if (progress >= 100) return { number: 4, label: 'Goal champion', quote: 'You did it! Your goal is fully grown. 🌟' };
  if (progress >= 75) return { number: 3, label: 'Big dreamer', quote: 'Look at that growth! The finish line is glowing.' };
  if (progress >= 40) return { number: 2, label: 'Happy sprout', quote: 'Your little buddy is getting stronger every day.' };
  if (progress >= 15) return { number: 1, label: 'Brave bud', quote: 'Nice! Small moves are turning into real progress.' };
  return { number: 0, label: 'Tiny seedling', quote: 'Every Robux quest starts with one small save. 🌱' };
}

function render() {
  const { income, expense, balance } = getTotals();
  const progress = Math.min(100, Math.max(0, (balance / Math.max(1, state.goalAmount)) * 100));
  const stage = getStage(progress);
  const remaining = Math.max(0, state.goalAmount - balance);
  const nextThreshold = progress < 15 ? 15 : progress < 40 ? 40 : progress < 75 ? 75 : progress < 100 ? 100 : null;
  const nextStageAmount = nextThreshold === null ? 0 : Math.max(0, Math.ceil((state.goalAmount * nextThreshold) / 100) - balance);

  $('#goalTitle').textContent = state.goalName;
  $('#balanceValue').textContent = formatRobux(balance);
  $('#incomeValue').textContent = formatRobux(income);
  $('#expenseValue').textContent = formatRobux(expense);
  $('#balanceNote').textContent = balance > 0 ? `${Math.round(progress)}% of your goal` : 'Start your streak!';
  $('#savedValue').textContent = formatRobux(balance);
  $('#goalValue').textContent = formatRobux(state.goalAmount);
  $('#remainingValue').textContent = remaining ? formatRobux(remaining) : 'Done!';
  $('#percentValue').textContent = `${Math.round(progress)}%`;
  $('#progressFill').style.width = `${progress}%`;
  $('#progressBar').setAttribute('aria-valuenow', Math.round(progress));
  $('#progressFootnote').textContent = nextThreshold === null ? 'Your goal is complete — enjoy your Robux!' : `${formatRobux(nextStageAmount)} to unlock the next growth stage.`;
  $('#goalQuote').textContent = stage.quote;
  $('#stageLabel').textContent = stage.label;
  $('#buddyStage').dataset.stage = stage.number;
  $('#buddyStage').setAttribute('aria-label', `Savings buddy: ${stage.label}`);

  renderTransactions();
}

function renderTransactions() {
  const list = $('#transactionsList');
  const items = [...state.transactions].sort((a, b) => b.createdAt - a.createdAt);
  $('#transactionCount').textContent = `${items.length} ${items.length === 1 ? 'move' : 'moves'}`;
  if (!items.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">🫧</div><h3>Your money story starts here</h3><p>Add your first money move and watch your buddy grow.</p></div>';
    return;
  }
  list.innerHTML = items.map((item) => `
    <div class="transaction-row">
      <div class="transaction-badge ${item.type}">${item.type === 'income' ? '↗' : '↘'}</div>
      <div><p class="transaction-name">${escapeHtml(item.name)}</p><p class="transaction-date">${formatDate(item.createdAt)}</p></div>
      <span class="transaction-amount ${item.type}">${item.type === 'income' ? '+' : '−'}${formatRobux(item.amount)}</span>
      <button class="delete-transaction" type="button" data-delete-id="${item.id}" aria-label="Delete ${escapeHtml(item.name)}">×</button>
    </div>
  `).join('');
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(timestamp));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[character]));
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

function openGoalModal() {
  $('#goalNameInput').value = state.goalName === 'Grow your goal' ? '' : state.goalName;
  $('#goalAmountInput').value = state.goalAmount;
  $('#goalModal').hidden = false;
  window.setTimeout(() => $('#goalNameInput').focus(), 0);
}

function closeGoalModal() {
  $('#goalModal').hidden = true;
}

$$('[data-scroll-to]').forEach((button) => button.addEventListener('click', () => {
  document.getElementById(button.dataset.scrollTo).scrollIntoView({ behavior: 'smooth', block: 'center' });
}));

$('#goalEditButton').addEventListener('click', openGoalModal);
$('#modalClose').addEventListener('click', closeGoalModal);
$('#goalModal').addEventListener('click', (event) => { if (event.target === $('#goalModal')) closeGoalModal(); });

$('#goalForm').addEventListener('submit', (event) => {
  event.preventDefault();
  state.goalName = $('#goalNameInput').value.trim() || 'Grow your goal';
  state.goalAmount = Math.max(1, Number($('#goalAmountInput').value) || 1);
  saveState();
  render();
  closeGoalModal();
  showToast('New goal locked in. Let’s grow! ✦');
});

$$('.type-button').forEach((button) => button.addEventListener('click', () => {
  $$('.type-button').forEach((item) => item.classList.remove('active'));
  button.classList.add('active');
  $('#transactionType').value = button.dataset.type;
}));

$('#transactionFormElement').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('#transactionName').value.trim();
  const amount = Number($('#transactionAmount').value);
  if (!name || !amount || amount < 1) return;
  state.transactions.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name, amount: Math.round(amount), type: $('#transactionType').value, createdAt: Date.now() });
  saveState();
  render();
  event.target.reset();
  showToast('Money move added. Your buddy is proud!');
});

$$('[data-quick-amount]').forEach((button) => button.addEventListener('click', () => {
  const type = button.dataset.quickType;
  state.transactions.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name: type === 'income' ? 'Quick save' : 'Quick spend', amount: Number(button.dataset.quickAmount), type, createdAt: Date.now() });
  saveState();
  render();
  showToast(type === 'income' ? 'Quick save added! ✦' : 'Quick spend added. You’ve got this!');
}));

$('#transactionsList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-id]');
  if (!button) return;
  state.transactions = state.transactions.filter((item) => item.id !== button.dataset.deleteId);
  saveState();
  render();
  showToast('Move removed.');
});

$('#resetButton').addEventListener('click', () => {
  if (!window.confirm('Reset your goal and all money moves?')) return;
  state = { ...defaultState, transactions: [] };
  saveState();
  render();
  showToast('Fresh start! Your next quest begins now.');
});

document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('#goalModal').hidden) closeGoalModal(); });

render();
