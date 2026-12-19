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

  if (completed) return { text: formatted, overdue: false };
  if (diff < 0) return { text: `Terlewat (${formatted})`, overdue: true };
  if (diff === 0) return { text: 'Hari ini', overdue: false };
  if (diff === 1) return { text: 'Besok', overdue: false };
  return { text: formatted, overdue: false };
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

  const metaParts = [];
  if (task.dueDate) {
    const due = formatDueDate(task.dueDate, task.completed);
    const span = document.createElement('span');
    if (due.overdue) span.className = 'is-overdue';
    span.textContent = due.text;
    metaParts.push(span);
  }
  if (task.priority && task.priority !== 'medium') {
    metaParts.push(document.createTextNode(`Prioritas ${PRIORITY_LABEL[task.priority].toLowerCase()}`));
  }
  if (task.category) {
    metaParts.push(document.createTextNode(task.category));
  }

  if (metaParts.length > 0) {
    const meta = document.createElement('p');
    meta.className = 'task-meta';
    metaParts.forEach((node, index) => {
      if (index > 0) meta.appendChild(document.createTextNode(' · '));
      meta.appendChild(node);
    });
    content.appendChild(meta);
  }

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'text-btn';
  editBtn.dataset.action = 'edit';
  editBtn.textContent = 'Edit';

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'text-btn text-danger';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.textContent = 'Hapus';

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
