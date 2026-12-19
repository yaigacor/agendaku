const PRIORITY_LABEL = {
  high: 'Tinggi',
  medium: 'Sedang',
  low: 'Rendah',
};

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
});

function getLocalTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateDiffDays(isoDate) {
  const [ty, tm, td] = getLocalTodayString().split('-').map(Number);
  const [dy, dm, dd] = isoDate.split('-').map(Number);
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / 86_400_000);
}

function formatDueDate(isoDate, completed) {
  const diff = getDateDiffDays(isoDate);
  const [y, m, d] = isoDate.split('-').map(Number);
  const formatted = shortDateFormatter.format(new Date(y, m - 1, d));

  if (completed) return { text: formatted, state: '' };
  if (diff < 0) return { text: `Terlewat · ${formatted}`, state: 'is-overdue' };
  if (diff === 0) return { text: 'Hari ini', state: 'is-today' };
  if (diff === 1) return { text: 'Besok', state: '' };
  return { text: formatted, state: '' };
}

function createIcon(pathData) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const d of pathData) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

export function formatTodayLabel() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `task-item${task.completed ? ' is-completed' : ''}`;
  li.dataset.id = task.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-check';
  checkbox.checked = task.completed;
  checkbox.dataset.action = 'toggle';
  checkbox.setAttribute(
    'aria-label',
    task.completed ? `Tandai "${task.title}" belum selesai` : `Tandai "${task.title}" selesai`
  );

  const content = document.createElement('div');
  content.className = 'task-content';

  const title = document.createElement('p');
  title.className = 'task-title';
  title.textContent = task.title;
  title.dataset.action = 'edit';
  content.appendChild(title);

  if (task.description) {
    const note = document.createElement('p');
    note.className = 'task-note';
    note.textContent = task.description;
    content.appendChild(note);
  }

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const priority = document.createElement('span');
  priority.className = `badge badge-priority priority-${task.priority}`;
  const dot = document.createElement('span');
  dot.className = 'badge-dot';
  dot.setAttribute('aria-hidden', 'true');
  priority.append(dot, PRIORITY_LABEL[task.priority] || 'Sedang');
  meta.appendChild(priority);

  if (task.dueDate) {
    const due = formatDueDate(task.dueDate, task.completed);
    const dueBadge = document.createElement('span');
    dueBadge.className = `badge badge-due${due.state ? ` ${due.state}` : ''}`;
    dueBadge.textContent = due.text;
    meta.appendChild(dueBadge);
  }

  if (task.category) {
    const cat = document.createElement('span');
    cat.className = 'badge';
    cat.textContent = task.category;
    meta.appendChild(cat);
  }

  content.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'icon-btn';
  editBtn.dataset.action = 'edit';
  editBtn.setAttribute('aria-label', `Edit "${task.title}"`);
  editBtn.appendChild(
    createIcon([
      'M12 20h9',
      'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
    ])
  );

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'icon-btn is-danger';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.setAttribute('aria-label', `Hapus "${task.title}"`);
  deleteBtn.appendChild(
    createIcon([
      'M3 6h18',
      'M8 6V4h8v2',
      'M19 6l-1 14H6L5 6',
      'M10 11v6',
      'M14 11v6',
    ])
  );

  actions.append(editBtn, deleteBtn);
  li.append(checkbox, content, actions);
  return li;
}

export function syncCategoryOptions(selectEl, datalistEl, categories, currentValue) {
  const existing = selectEl.value;
  selectEl.replaceChildren();

  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = 'Semua kategori';
  selectEl.appendChild(defaultOpt);

  datalistEl.replaceChildren();

  for (const name of categories) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    selectEl.appendChild(opt);

    const hint = document.createElement('option');
    hint.value = name;
    datalistEl.appendChild(hint);
  }

  const target = currentValue || existing;
  selectEl.value = target && categories.includes(target) ? target : '';
}
