/* =========================================================
   FINARA — Script Principal + Aporte em Metas
   ========================================================= */

/* ── Storage helpers ── */
const DB = {
  get: (k, d = []) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};

/* ── State ── */
let transactions = DB.get('finara_tx', []);
let goals        = DB.get('finara_goals', []);
let charts       = {};

/* ── Formatting ── */
const fmt = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toISOString().split('T')[0];

/* ── Save helpers ── */
function saveTx()    { DB.set('finara_tx', transactions); }
function saveGoals() { DB.set('finara_goals', goals); }

/* =========================================================
   NAVEGAÇÃO
   ========================================================= */
const pageTitles = {
  dashboard: 'Dashboard',
  lancamentos: 'Lançamentos',
  metas: 'Metas Financeiras',
  relatorios: 'Relatórios',
  configuracoes: 'Configurações',
};

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`.nav-item[data-page="${page}"]`).classList.add('active');
  document.getElementById('pageTitle').textContent = pageTitles[page] || page;
  closeSidebar();
  if (page === 'dashboard')    renderDashboard();
  if (page === 'lancamentos')  renderTransactions();
  if (page === 'metas')        renderGoals();
  if (page === 'relatorios')   renderReports();
}

/* ── Sidebar mobile ── */
const sidebar        = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

document.getElementById('menuToggle').addEventListener('click', () => {
  sidebar.classList.toggle('open');
  sidebarOverlay.classList.toggle('open');
});
function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('open');
}
sidebarOverlay.addEventListener('click', closeSidebar);

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    navigate(item.dataset.page);
  });
});

/* ── Current month badge ── */
document.getElementById('currentMonth').textContent = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

/* =========================================================
   MODALS
   ========================================================= */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// Close on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.classList.remove('open'); });
});

/* =========================================================
   TOAST
   ========================================================= */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

/* =========================================================
   CATEGORIAS
   ========================================================= */
const CATS_RECEITA = ['Salário', 'Freelance', 'Investimentos', 'Outros'];
const CATS_DESPESA = ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Lazer', 'Educação', 'Vestuário', 'Assinaturas', 'Outros'];

function fillCategories(type) {
  const sel = document.getElementById('lancCategoria');
  const cats = type === 'receita' ? CATS_RECEITA : CATS_DESPESA;
  sel.innerHTML = cats.map(c => `<option>${c}</option>`).join('');
}

/* =========================================================
   LANÇAMENTOS — CRUD
   ========================================================= */
document.getElementById('btnNovoLancamento').addEventListener('click', () => {
  document.getElementById('lancId').value = '';
  document.getElementById('modalLancTitle').textContent = 'Novo Lançamento';
  document.getElementById('lancValor').value = '';
  document.getElementById('lancDesc').value = '';
  document.getElementById('lancData').value = today();
  setTxType('receita');
  fillCategories('receita');
  openModal('modalLancamento');
});

function setTxType(type) {
  document.querySelectorAll('.type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === type));
  fillCategories(type);
}

document.querySelectorAll('.type-btn').forEach(btn => {
  btn.addEventListener('click', () => setTxType(btn.dataset.type));
});

function saveLancamento() {
  const id    = document.getElementById('lancId').value;
  const tipo  = document.querySelector('.type-btn.active')?.dataset.type || 'receita';
  const valor = parseFloat(document.getElementById('lancValor').value);
  const cat   = document.getElementById('lancCategoria').value;
  const data  = document.getElementById('lancData').value;
  const desc  = document.getElementById('lancDesc').value.trim();

  if (!valor || valor <= 0) { showToast('⚠️ Informe um valor válido'); return; }
  if (!data)                { showToast('⚠️ Informe uma data');         return; }

  if (id) {
    const i = transactions.findIndex(t => t.id === id);
    if (i > -1) transactions[i] = { id, tipo, valor, cat, data, desc };
  } else {
    transactions.unshift({ id: Date.now().toString(), tipo, valor, cat, data, desc });
  }
  saveTx();
  closeModal('modalLancamento');
  renderTransactions();
  renderDashboard();
  showToast(id ? '✅ Lançamento atualizado' : '✅ Lançamento adicionado');
}

function editLancamento(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;
  document.getElementById('lancId').value    = tx.id;
  document.getElementById('modalLancTitle').textContent = 'Editar Lançamento';
  setTxType(tx.tipo);
  fillCategories(tx.tipo);
  document.getElementById('lancValor').value    = tx.valor;
  document.getElementById('lancCategoria').value = tx.cat;
  document.getElementById('lancData').value      = tx.data;
  document.getElementById('lancDesc').value      = tx.desc;
  openModal('modalLancamento');
}

function deleteLancamento(id) {
  if (!confirm('Excluir este lançamento?')) return;
  transactions = transactions.filter(t => t.id !== id);
  saveTx();
  renderTransactions();
  renderDashboard();
  showToast('🗑️ Lançamento removido');
}

/* ── Render transactions ── */
let txFilter = 'all';

document.querySelectorAll('.filter-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    txFilter = btn.dataset.filter;
    renderTransactions();
  });
});

function renderTransactions() {
  const list = document.getElementById('transactionsList');
  const filtered = txFilter === 'all' ? transactions : transactions.filter(t => t.tipo === txFilter);

  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">💳</div><div class="empty-title">Nenhum lançamento</div><div class="empty-sub">Adicione receitas e despesas aqui</div></div>`;
    return;
  }

  list.innerHTML = filtered.map(tx => `
    <div class="transaction-item">
      <div class="tx-icon tx-${tx.tipo}">
        ${tx.tipo === 'receita' ? '↑' : '↓'}
      </div>
      <div class="tx-info">
        <div class="tx-desc">${tx.desc || tx.cat}</div>
        <div class="tx-meta">${tx.cat} · ${formatDate(tx.data)}</div>
      </div>
      <div class="tx-value tx-${tx.tipo}">${tx.tipo === 'receita' ? '+' : '-'} ${fmt(tx.valor)}</div>
      <div class="tx-actions">
        <button class="tx-btn tx-btn-edit" onclick="editLancamento('${tx.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="tx-btn tx-btn-del" onclick="deleteLancamento('${tx.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    </div>
  `).join('');
}

function formatDate(d) {
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

/* =========================================================
   METAS — CRUD + APORTE DE VALOR
   ========================================================= */
document.getElementById('btnNovaMeta').addEventListener('click', () => {
  document.getElementById('metaId').value = '';
  document.getElementById('modalMetaTitle').textContent = 'Nova Meta';
  document.getElementById('metaNome').value = '';
  document.getElementById('metaValorDesejado').value = '';
  document.getElementById('metaValorAtual').value = '';
  document.getElementById('metaPrazo').value = '';
  openModal('modalMeta');
});

function saveMeta() {
  const id            = document.getElementById('metaId').value;
  const nome          = document.getElementById('metaNome').value.trim();
  const valorDesejado = parseFloat(document.getElementById('metaValorDesejado').value);
  const valorAtual    = parseFloat(document.getElementById('metaValorAtual').value) || 0;
  const prazo         = document.getElementById('metaPrazo').value;

  if (!nome)                         { showToast('⚠️ Informe o nome da meta');     return; }
  if (!valorDesejado || valorDesejado <= 0) { showToast('⚠️ Informe o valor desejado'); return; }

  if (id) {
    const i = goals.findIndex(g => g.id === id);
    if (i > -1) goals[i] = { ...goals[i], nome, valorDesejado, valorAtual, prazo };
  } else {
    goals.push({ id: Date.now().toString(), nome, valorDesejado, valorAtual, prazo, aportes: [] });
  }
  saveGoals();
  closeModal('modalMeta');
  renderGoals();
  renderDashboard();
  showToast(id ? '✅ Meta atualizada' : '✅ Meta criada');
}

function editMeta(id) {
  const g = goals.find(g => g.id === id);
  if (!g) return;
  document.getElementById('metaId').value            = g.id;
  document.getElementById('modalMetaTitle').textContent = 'Editar Meta';
  document.getElementById('metaNome').value           = g.nome;
  document.getElementById('metaValorDesejado').value  = g.valorDesejado;
  document.getElementById('metaValorAtual').value     = g.valorAtual;
  document.getElementById('metaPrazo').value          = g.prazo || '';
  openModal('modalMeta');
}

function deleteMeta(id) {
  if (!confirm('Excluir esta meta?')) return;
  goals = goals.filter(g => g.id !== id);
  saveGoals();
  renderGoals();
  renderDashboard();
  showToast('🗑️ Meta removida');
}

/* ─────────────────────────────────────────────────────────
   APORTE EM METAS — Nova Funcionalidade
   Permite adicionar um valor guardado no mês à meta
   ───────────────────────────────────────────────────────── */
function openAporte(id) {
  const g = goals.find(g => g.id === id);
  if (!g) return;

  // Preenche o modal de aporte
  document.getElementById('aporteMetaId').value    = id;
  document.getElementById('aporteMetaNome').textContent = g.nome;
  document.getElementById('aporteValor').value     = '';
  document.getElementById('aporteDesc').value      = '';
  document.getElementById('aporteData').value      = today();

  // Atualiza situação atual no modal
  const pct = Math.min(100, (g.valorAtual / g.valorDesejado) * 100);
  document.getElementById('aporteProgresso').style.width = pct + '%';
  document.getElementById('aporteAtual').textContent     = fmt(g.valorAtual);
  document.getElementById('aporteAlvo').textContent      = fmt(g.valorDesejado);
  document.getElementById('aporteFalta').textContent     = fmt(Math.max(0, g.valorDesejado - g.valorAtual));

  // Histórico de aportes
  renderHistoricoAportes(g);

  openModal('modalAporte');
}

function renderHistoricoAportes(g) {
  const cont = document.getElementById('historicoAportes');
  if (!g.aportes || !g.aportes.length) {
    cont.innerHTML = '<p class="aporte-empty">Nenhum aporte registrado ainda.</p>';
    return;
  }
  cont.innerHTML = [...g.aportes].reverse().map(a => `
    <div class="aporte-item">
      <div class="aporte-item-info">
        <span class="aporte-item-desc">${a.desc || 'Aporte'}</span>
        <span class="aporte-item-date">${formatDate(a.data)}</span>
      </div>
      <span class="aporte-item-val">+ ${fmt(a.valor)}</span>
    </div>
  `).join('');
}

function saveAporte() {
  const id    = document.getElementById('aporteMetaId').value;
  const valor = parseFloat(document.getElementById('aporteValor').value);
  const desc  = document.getElementById('aporteDesc').value.trim();
  const data  = document.getElementById('aporteData').value;

  if (!valor || valor <= 0) { showToast('⚠️ Informe um valor válido'); return; }
  if (!data)                { showToast('⚠️ Informe a data do aporte'); return; }

  const i = goals.findIndex(g => g.id === id);
  if (i === -1) return;

  const aporte = { id: Date.now().toString(), valor, desc, data };
  if (!goals[i].aportes) goals[i].aportes = [];
  goals[i].aportes.push(aporte);
  goals[i].valorAtual = (goals[i].valorAtual || 0) + valor;

  saveGoals();

  // Atualiza o modal sem fechar (UX melhor)
  const g   = goals[i];
  const pct = Math.min(100, (g.valorAtual / g.valorDesejado) * 100);
  document.getElementById('aporteProgresso').style.width = pct + '%';
  document.getElementById('aporteAtual').textContent     = fmt(g.valorAtual);
  document.getElementById('aporteFalta').textContent     = fmt(Math.max(0, g.valorDesejado - g.valorAtual));
  renderHistoricoAportes(g);

  document.getElementById('aporteValor').value = '';
  document.getElementById('aporteDesc').value  = '';

  renderGoals();
  renderDashboard();

  const celebrar = pct >= 100;
  showToast(celebrar ? '🎉 Meta atingida! Parabéns!' : `✅ Aporte de ${fmt(valor)} registrado`);
}

/* ── Render goals ── */
function renderGoals() {
  const list = document.getElementById('goalsList');
  if (!goals.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">🎯</div><div class="empty-title">Nenhuma meta criada</div><div class="empty-sub">Defina um objetivo financeiro para começar</div></div>`;
    return;
  }

  list.innerHTML = goals.map(g => {
    const pct  = Math.min(100, g.valorDesejado > 0 ? (g.valorAtual / g.valorDesejado) * 100 : 0);
    const done = pct >= 100;
    const falta = Math.max(0, g.valorDesejado - g.valorAtual);

    let prazoTxt = '';
    if (g.prazo) {
      const diff = Math.ceil((new Date(g.prazo) - new Date()) / 86400000);
      prazoTxt = diff < 0 ? 'Prazo encerrado' : `${diff} dias restantes`;
    }

    return `
      <div class="goal-card ${done ? 'goal-done' : ''}">
        <div class="goal-card-header">
          <div>
            <div class="goal-card-name">${g.nome}</div>
            ${prazoTxt ? `<div class="goal-deadline">${prazoTxt}</div>` : ''}
          </div>
          <div class="goal-card-actions">
            <button class="tx-btn" title="Adicionar aporte" onclick="openAporte('${g.id}')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
            </button>
            <button class="tx-btn tx-btn-edit" title="Editar meta" onclick="editMeta('${g.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            </button>
            <button class="tx-btn tx-btn-del" title="Excluir meta" onclick="deleteMeta('${g.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
        </div>

        <div class="goal-progress-wrap" style="margin: 14px 0 6px">
          <div class="goal-progress-bar">
            <div class="goal-progress-fill ${done ? 'done' : ''}" style="width:${pct}%"></div>
          </div>
          <span class="goal-pct">${pct.toFixed(0)}%</span>
        </div>

        <div class="goal-amounts" style="justify-content:space-between">
          <div>
            <div class="goal-current-val">${fmt(g.valorAtual)}</div>
            <div class="goal-target-val">de ${fmt(g.valorDesejado)}</div>
          </div>
          ${!done ? `<div class="goal-remaining">Faltam ${fmt(falta)}</div>` : '<div class="goal-remaining" style="color:var(--income)">✓ Concluída!</div>'}
        </div>

        ${done ? '' : `
        <button class="btn-aporte" onclick="openAporte('${g.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
          Adicionar Aporte
        </button>`}
      </div>
    `;
  }).join('');
}

/* =========================================================
   DASHBOARD
   ========================================================= */
function renderDashboard() {
  const now   = new Date();
  const month = now.getMonth();
  const year  = now.getFullYear();

  const thisMon = transactions.filter(t => {
    const d = new Date(t.data + 'T00:00:00');
    return d.getMonth() === month && d.getFullYear() === year;
  });

  const income  = thisMon.filter(t => t.tipo === 'receita').reduce((s, t) => s + t.valor, 0);
  const expense = thisMon.filter(t => t.tipo === 'despesa').reduce((s, t) => s + t.valor, 0);
  const savings = income - expense;
  const balance = transactions.reduce((s, t) => t.tipo === 'receita' ? s + t.valor : s - t.valor, 0);

  document.getElementById('kpiBalance').textContent  = fmt(balance);
  document.getElementById('kpiIncome').textContent   = fmt(income);
  document.getElementById('kpiExpense').textContent  = fmt(expense);
  document.getElementById('kpiSavings').textContent  = fmt(savings);

  // Trend badge
  const trend = document.getElementById('kpiBalanceTrend');
  trend.textContent = balance >= 0 ? '▲ Positivo' : '▼ Negativo';
  trend.style.color = balance >= 0 ? 'var(--income)' : 'var(--expense)';

  // Intelligence banner
  const msgs = [];
  if (!transactions.length) msgs.push('👋 Bem-vindo ao Finara! Adicione seu primeiro lançamento.');
  else if (expense > income && income > 0) msgs.push(`⚠️ Suas despesas (${fmt(expense)}) superam as receitas este mês.`);
  else if (savings > 0) msgs.push(`💚 Você economizou ${fmt(savings)} este mês. Continue assim!`);
  else msgs.push(`📊 Acompanhe suas finanças e defina metas para economizar mais.`);

  const nearGoals = goals.filter(g => {
    const pct = g.valorDesejado > 0 ? (g.valorAtual / g.valorDesejado) * 100 : 0;
    return pct >= 80 && pct < 100;
  });
  if (nearGoals.length) msgs.push(`🎯 Você está perto de atingir a meta "${nearGoals[0].nome}"!`);

  document.getElementById('intelMessage').textContent = msgs[Math.floor(Math.random() * msgs.length)];

  // Main goal card
  if (goals.length) {
    const g   = goals[0];
    const pct = Math.min(100, g.valorDesejado > 0 ? (g.valorAtual / g.valorDesejado) * 100 : 0);
    document.getElementById('mainGoalName').textContent    = g.nome;
    document.getElementById('mainGoalFill').style.width    = pct + '%';
    document.getElementById('mainGoalPct').textContent     = pct.toFixed(0) + '%';
    document.getElementById('mainGoalCurrent').textContent = fmt(g.valorAtual);
    document.getElementById('mainGoalTarget').textContent  = 'de ' + fmt(g.valorDesejado);
  }

  // Pie chart — gastos por categoria
  const catMap = {};
  thisMon.filter(t => t.tipo === 'despesa').forEach(t => {
    catMap[t.cat] = (catMap[t.cat] || 0) + t.valor;
  });
  const pieEmpty = document.getElementById('pieEmpty');
  if (Object.keys(catMap).length) {
    pieEmpty.style.display = 'none';
    updatePieChart('pieChart', catMap);
  } else {
    pieEmpty.style.display = 'flex';
    if (charts['pieChart']) { charts['pieChart'].destroy(); delete charts['pieChart']; }
  }

  // Bar chart — últimos 6 meses
  updateBarChart('barChart', 6);
}

/* ── Charts ── */
const PALETTE = ['#4f80ff','#10b981','#f59e0b','#f43f5e','#6d5ce8','#06b6d4','#84cc16','#ec4899'];

function updatePieChart(canvasId, catMap) {
  const ctx    = document.getElementById(canvasId).getContext('2d');
  const labels = Object.keys(catMap);
  const data   = Object.values(catMap);

  if (charts[canvasId]) charts[canvasId].destroy();
  charts[canvasId] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: PALETTE, borderWidth: 0, hoverOffset: 6 }],
    },
    options: {
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { color: getComputedStyle(document.body).getPropertyValue('--text-secondary'), font: { family: 'DM Sans', size: 12 }, padding: 14, boxWidth: 12, boxHeight: 12 } },
        tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.raw)}` } },
      },
    },
  });
}

function updateBarChart(canvasId, months) {
  const ctx    = document.getElementById(canvasId).getContext('2d');
  const labels = [], income = [], expense = [];
  const now = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.getMonth(), y = d.getFullYear();
    labels.push(d.toLocaleDateString('pt-BR', { month: 'short' }));
    const txMonth = transactions.filter(t => { const td = new Date(t.data + 'T00:00:00'); return td.getMonth() === m && td.getFullYear() === y; });
    income.push(txMonth.filter(t => t.tipo === 'receita').reduce((s, t) => s + t.valor, 0));
    expense.push(txMonth.filter(t => t.tipo === 'despesa').reduce((s, t) => s + t.valor, 0));
  }

  if (charts[canvasId]) charts[canvasId].destroy();
  charts[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Receitas', data: income,  backgroundColor: 'rgba(16,185,129,.7)',  borderRadius: 6 },
        { label: 'Despesas', data: expense, backgroundColor: 'rgba(244,63,94,.65)',  borderRadius: 6 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: getComputedStyle(document.body).getPropertyValue('--text-secondary'), font: { family: 'DM Sans', size: 12 } } }, tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.raw)}` } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: getComputedStyle(document.body).getPropertyValue('--text-muted') } },
        y: { grid: { color: getComputedStyle(document.body).getPropertyValue('--border') }, ticks: { color: getComputedStyle(document.body).getPropertyValue('--text-muted'), callback: v => 'R$' + v.toLocaleString('pt-BR') } },
      },
    },
  });
}

/* =========================================================
   RELATÓRIOS
   ========================================================= */
function renderReports() {
  const income  = transactions.filter(t => t.tipo === 'receita').reduce((s, t) => s + t.valor, 0);
  const expense = transactions.filter(t => t.tipo === 'despesa').reduce((s, t) => s + t.valor, 0);
  document.getElementById('rptIncome').textContent  = fmt(income);
  document.getElementById('rptExpense').textContent = fmt(expense);
  document.getElementById('rptSavings').textContent = fmt(income - expense);

  const catMap = {};
  transactions.filter(t => t.tipo === 'despesa').forEach(t => { catMap[t.cat] = (catMap[t.cat] || 0) + t.valor; });
  const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('rptTopCat').textContent = topCat ? `${topCat[0]} (${fmt(topCat[1])})` : '—';

  const rptPieEmpty = document.getElementById('reportPieEmpty');
  if (Object.keys(catMap).length) {
    rptPieEmpty.style.display = 'none';
    updatePieChart('reportPieChart', catMap);
  } else {
    rptPieEmpty.style.display = 'flex';
  }
  updateBarChart('reportBarChart', 12);
}

/* =========================================================
   TEMA
   ========================================================= */
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  DB.set('finara_theme', theme);
  document.getElementById('btnThemeLight').classList.toggle('active', theme === 'light');
  document.getElementById('btnThemeDark').classList.toggle('active', theme === 'dark');
  // Rerender charts with new colors
  setTimeout(() => { renderDashboard(); if (document.getElementById('page-relatorios').classList.contains('active')) renderReports(); }, 100);
}

/* =========================================================
   BACKUP
   ========================================================= */
function exportBackup() {
  const data = JSON.stringify({ transactions, goals, exportedAt: new Date().toISOString() }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `finara-backup-${today()}.json`;
  a.click();
  showToast('✅ Backup exportado!');
}

function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const { transactions: tx, goals: gs } = JSON.parse(ev.target.result);
      if (Array.isArray(tx)) { transactions = tx; saveTx(); }
      if (Array.isArray(gs)) { goals = gs;        saveGoals(); }
      renderDashboard();
      showToast('✅ Backup importado com sucesso!');
    } catch {
      showToast('❌ Arquivo inválido');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function clearData() {
  if (!confirm('Isso removerá TODOS os dados. Tem certeza?')) return;
  transactions = []; goals = [];
  saveTx(); saveGoals();
  renderDashboard(); renderTransactions(); renderGoals();
  showToast('🗑️ Dados removidos');
}

/* =========================================================
   INIT
   ========================================================= */
(function init() {
  const theme = DB.get('finara_theme', 'light');
  if (typeof theme === 'string') setTheme(theme);
  renderDashboard();
})();
