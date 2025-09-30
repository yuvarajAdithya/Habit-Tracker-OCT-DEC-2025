(function () {
  const DATE_START = new Date('2025-10-01');
  const DATE_END = new Date('2025-12-31');

  const els = {
    addHabitForm: document.getElementById('addHabitForm'),
    habitNameInput: document.getElementById('habitNameInput'),
    habitList: document.getElementById('habitList'),
    dateHeader: document.getElementById('dateHeader'),
    gridBody: document.getElementById('gridBody'),
    stats: document.getElementById('stats'),
    totalDays: document.getElementById('totalDays'),
  };

  const storageKey = 'habit-tracker-2025-Q4';

  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return { habits: [] };
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.habits)) return { habits: [] };
      return parsed;
    } catch (e) {
      return { habits: [] };
    }
  }

  function saveState(state) {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  let state = loadState();
  if (state && typeof state !== 'object') state = { habits: [] };
  if (!('activeHabitId' in state)) state.activeHabitId = undefined;

  function generateDateKeys(start, end) {
    const keys = [];
    const d = new Date(start.getTime());
    while (d <= end) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      keys.push(`${yyyy}-${mm}-${dd}`);
      d.setDate(d.getDate() + 1);
    }
    return keys;
  }

  const allDates = generateDateKeys(DATE_START, DATE_END);
  const todayKey = (() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  })();

  function renderStats() { /* header stats removed intentionally */ }

  function renderHeader() {
    els.dateHeader.innerHTML = '';
    const frag = document.createDocumentFragment();
    // Spacer to align with sticky habit labels
    const spacer = document.createElement('div');
    spacer.className = 'header-cell';
    spacer.style.minWidth = '220px';
    spacer.textContent = '';
    frag.appendChild(spacer);

    for (const key of allDates) {
      const d = new Date(key);
      const cell = document.createElement('div');
      cell.className = 'header-cell' + (key === todayKey ? ' today' : '');
      const day = d.getDate();
      const dow = d.toLocaleDateString(undefined, { weekday: 'short' });
      cell.innerHTML = `<span class="dow">${dow}</span>${day}`;
      frag.appendChild(cell);
    }
    els.dateHeader.appendChild(frag);

    if (els.totalDays) {
      els.totalDays.textContent = `${allDates.length} days`;
    }
  }

  function renderHabitList() {
    els.habitList.innerHTML = '';
    if (state.habits.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-tip';
      li.textContent = 'Add your first habit to get started.';
      els.habitList.appendChild(li);
      return;
    }

    for (const habit of state.habits) {
      const li = document.createElement('li');
      li.className = 'habit-item';

      const name = document.createElement('div');
      name.className = 'habit-name';
      name.textContent = habit.name;

      const actions = document.createElement('div');
      actions.className = 'habit-actions';

      const renameBtn = document.createElement('button');
      renameBtn.className = 'btn small';
      renameBtn.textContent = 'Rename';
      renameBtn.addEventListener('click', () => {
        const newName = prompt('Rename habit:', habit.name);
        if (newName && newName.trim()) {
          habit.name = newName.trim();
          saveState(state);
          render();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn small ghost';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        if (confirm(`Delete habit "${habit.name}"?`)) {
          state.habits = state.habits.filter(h => h.id !== habit.id);
          saveState(state);
          render();
        }
      });

      actions.appendChild(renameBtn);
      actions.appendChild(delBtn);
      li.appendChild(name);
      li.appendChild(actions);
      els.habitList.appendChild(li);
    }
  }

  function renderGrid() {
    els.gridBody.innerHTML = '';
    const frag = document.createDocumentFragment();

    if (state.habits.length === 0) {
      const tip = document.createElement('div');
      tip.className = 'empty-tip';
      tip.textContent = 'Your grid will appear here once you add habits.';
      frag.appendChild(tip);
      els.gridBody.appendChild(frag);
      return;
    }

    for (const habit of state.habits) {
      const row = document.createElement('div');
      row.className = 'row';

      const label = document.createElement('div');
      label.className = 'habit-label';
      const nameWrap = document.createElement('div');
      nameWrap.className = 'name';
      nameWrap.innerHTML = `<span class="dot"></span><span>${habit.name}</span>`;
      const badge = document.createElement('span');
      badge.className = 'habit-remaining';
      const remainingForHabit = allDates.filter(d => d >= todayKey && !(habit.days||{})[d]).length;
      badge.textContent = `${remainingForHabit} left`;

      const cells = document.createElement('div');
      cells.className = 'habit-row';

      const days = habit.days || {};

      for (const key of allDates) {
        const btn = document.createElement('button');
        const isDone = !!days[key];
        btn.className = 'day-cell' + (isDone ? ' done' : '') + (key === todayKey ? ' today' : '');
        btn.type = 'button';
        btn.title = `${habit.name} — ${key}`;
        btn.textContent = isDone ? '✓' : '';
        btn.addEventListener('click', () => {
          habit.days = habit.days || {};
          habit.days[key] = !habit.days[key];
          state.activeHabitId = habit.id;
          saveState(state);
          renderStats();
          // Update just this row's badge quickly to avoid full reflow
          const remaining = allDates.filter(d => d >= todayKey && !(habit.days||{})[d]).length;
          const labelEl = row.querySelector('.habit-remaining');
          if (labelEl) labelEl.textContent = `${remaining} left`;
          renderGrid();
        });
        cells.appendChild(btn);
      }

      label.appendChild(nameWrap);
      label.appendChild(badge);
      row.appendChild(label);
      row.appendChild(cells);
      frag.appendChild(row);
    }

    els.gridBody.appendChild(frag);
  }

  function render() {
    renderHeader();
    renderStats();
    renderHabitList();
    renderGrid();
  }

  function createHabit(name) {
    return {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      name,
      days: {},
    };
  }

  els.addHabitForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.habitNameInput.value.trim();
    if (!name) return;
    state.habits.push(createHabit(name));
    saveState(state);
    els.habitNameInput.value = '';
    render();
  });

  // Sync header scroll with rows
  const headerScroller = els.dateHeader;
  const rowScrollers = new Set();
  const sync = (source, targetSet) => {
    for (const t of targetSet) {
      if (t !== source) t.scrollLeft = source.scrollLeft;
    }
  };

  const observeRows = new MutationObserver(() => {
    rowScrollers.clear();
    const rows = document.querySelectorAll('.habit-row');
    rows.forEach(r => {
      rowScrollers.add(r);
      r.onscroll = () => sync(r, new Set([headerScroller, ...rowScrollers]));
    });
  });

  headerScroller.onscroll = () => sync(headerScroller, rowScrollers);
  observeRows.observe(els.gridBody, { childList: true, subtree: true });

  render();
})();


