// ==OhMyTabWidget==
// @id          quick-focus
// @name        Quick Focus Counter
// @name:zh     极速专注计数
// @size        2x2
// @sizes       2x1, 2x2, 4x2
// @surface     card
// @theme       adaptive
// @storage     true
// ==/OhMyTabWidget==

const app = document.getElementById('app') ?? document.body;
app.style.cssText = [
  'box-sizing:border-box',
  'height:100%',
  'margin:0',
  'padding:14px',
  'display:flex',
  'flex-direction:column',
  'justify-content:space-between',
  'gap:8px',
  'font-family:var(--omt-font-sans, system-ui, sans-serif)',
  'color:var(--omt-text, inherit)',
].join(';');

const label = document.createElement('div');
label.textContent = 'Focus Sessions';
label.style.cssText = 'font-size:12px;font-weight:600;opacity:0.75';

const counter = document.createElement('div');
counter.textContent = '0';
counter.style.cssText =
  'font-size:32px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1';

const actions = document.createElement('div');
actions.style.cssText = 'display:flex;gap:8px';

const addBtn = document.createElement('button');
addBtn.type = 'button';
addBtn.textContent = '+1';
addBtn.style.cssText = [
  'border:none',
  'border-radius:var(--omt-radius-pill, 9999px)',
  'padding:6px 14px',
  'cursor:pointer',
  'font-weight:600',
  'background:var(--omt-primary, #3b82f6)',
  'color:var(--omt-on-primary, #ffffff)',
].join(';');

const resetBtn = document.createElement('button');
resetBtn.type = 'button';
resetBtn.textContent = 'Reset';
resetBtn.style.cssText = [
  'border:1px solid var(--omt-border, rgba(128,128,128,0.3))',
  'border-radius:var(--omt-radius-pill, 9999px)',
  'padding:6px 12px',
  'cursor:pointer',
  'background:transparent',
  'color:var(--omt-text, inherit)',
].join(';');

actions.append(addBtn, resetBtn);
app.replaceChildren(label, counter, actions);

let count = 0;
const render = () => {
  counter.textContent = String(count);
};

async function init() {
  if (!window.omt) return;
  await window.omt.init();
  const saved = await window.omt.storage.get('count');
  if (typeof saved === 'number') {
    count = saved;
    render();
  }
  window.omt.onLifecycle(({ visible }) => {
    addBtn.disabled = !visible;
  });
}

addBtn.addEventListener('click', async () => {
  count += 1;
  render();
  if (window.omt) await window.omt.storage.set('count', count);
});

resetBtn.addEventListener('click', async () => {
  count = 0;
  render();
  if (window.omt) await window.omt.storage.set('count', 0);
});

void init();
