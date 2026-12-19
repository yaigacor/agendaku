import * as api from './api.js';
import { createTaskElement, formatTodayLabel, syncCategoryOptions } from './render.js';

const state = {
  tasks: [],
  meta: { total: 0, active: 0, completed: 0, filtered: 0, categories: [] },
  filters: {
    status: 'all',
    priority: '',
    category: '',
    q: '',
    sort: 'created',
  },
  editingId: null,
  lastDeleted: null,
  toastTimer: null,
  searchTimer: null,
};

const el = {
  todayLabel: document.getElementById('today-label'),
  summaryText: document.getElementById('summary-text'),
  progressFill: document.getElementById('progress-fill'),
  createForm: document.getElementById('create-form'),
  taskTitle: document.getElementById('task-title'),
  taskDue: document.getElementById('task-due'),
  taskPriority: document.getElementById('task-priority'),
  taskCategory: document.getElementById('task-category'),
  taskDescription: document.getElementById('task-description'),
  toggleOptionsBtn: document.getElementById('toggle-options-btn'),
  notePanel: document.getElementById('note-panel'),
  submitBtn: document.getElementById('submit-btn'),
  createError: document.getElementById('create-error'),
  categorySuggestions: document.getElementById('category-suggestions'),
  tabs: Array.from(document.querySelectorAll('.seg-btn')),
  countAll: document.getElementById('count-all'),
  countActive: document.getElementById('count-active'),
  countCompleted: document.getElementById('count-completed'),
  searchInput: document.getElementById('search-input'),
  toggleFiltersBtn: document.getElementById('toggle-filters-btn'),
  extraFilters: document.getElementById('extra-filters'),
  filterPriority: document.getElementById('filter-priority'),
  filterCategory: document.getElementById('filter-category'),
  sortSelect: document.getElementById('sort-select'),
  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  emptyTitle: document.getElementById('empty-title'),
  emptyDesc: document.getElementById('empty-desc'),
  resetFilterBtn: document.getElementById('reset-filter-btn'),
  listFooter: document.getElementById('list-footer'),
  footerNote: document.getElementById('footer-note'),
  clearCompletedBtn: document.getElementById('clear-completed-btn'),
  clearConfirm: document.getElementById('clear-confirm'),
  confirmClearBtn: document.getElementById('confirm-clear-btn'),
  cancelClearBtn: document.getElementById('cancel-clear-btn'),
  editDialog: document.getElementById('edit-dialog'),
  editForm: document.getElementById('edit-form'),
  editTitle: document.getElementById('edit-title'),
  editDescription: document.getElementById('edit-description'),
  editDue: document.getElementById('edit-due'),
  editPriority: document.getElementById('edit-priority'),
  editCategory: document.getElementById('edit-category'),
  editCompleted: document.getElementById('edit-completed'),
  editError: document.getElementById('edit-error'),
  saveEditBtn: document.getElementById('save-edit-btn'),
  closeEditBtn: document.getElementById('close-edit-btn'),
  cancelEditBtn: document.getElementById('cancel-edit-btn'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toast-message'),
  toastAction: document.getElementById('toast-action'),
};

function hasExtraFilters() {
  return Boolean(
    state.filters.priority || state.filters.category || state.filters.sort !== 'created'
  );
}

function hasActiveFilters() {
  return Boolean(
    state.filters.status !== 'all' ||
      state.filters.priority ||
      state.filters.category ||
      state.filters.q.trim()
  );
}

function showError(target, message) {
  target.textContent = message;
  target.hidden = false;
}

function clearError(target) {
  target.textContent = '';
  target.hidden = true;
}

function showToast(message, { isError = false, actionLabel = '', onAction = null, duration = 4000 } = {}) {
  clearTimeout(state.toastTimer);
  el.toastMessage.textContent = message;
  el.toast.classList.toggle('is-error', isError);

  if (actionLabel && onAction) {
    el.toastAction.textContent = actionLabel;
    el.toastAction.hidden = false;
    el.toastAction.onclick = () => {
      hideToast();
      onAction();
    };
  } else {
    el.toastAction.hidden = true;
    el.toastAction.onclick = null;
  }

  el.toast.hidden = false;
  state.toastTimer = setTimeout(hideToast, duration);
}

function hideToast() {
  clearTimeout(state.toastTimer);
  el.toast.hidden = true;
}

function formatErrorMessage(err) {
  if (err?.details && typeof err.details === 'object') {
    const first = Object.values(err.details)[0];
    if (first) return String(first);
  }
  return err?.message || 'Terjadi kesalahan.';
}

function render() {
  const { meta, tasks } = state;

  el.countAll.textContent = String(meta.total);
  el.countActive.textContent = String(meta.active);
  el.countCompleted.textContent = String(meta.completed);

  const percent = meta.total > 0 ? Math.round((meta.completed / meta.total) * 100) : 0;
  el.progressFill.style.width = `${percent}%`;

  const mode = api.isLocalMode() ? ' · lokal' : '';
  el.summaryText.textContent =
    meta.total === 0
      ? `Belum ada tugas${mode}`
      : `${meta.completed}/${meta.total} selesai${mode}`;

  el.toggleFiltersBtn.classList.toggle('has-active', hasExtraFilters());
  el.toggleFiltersBtn.textContent = hasExtraFilters() ? 'Filter •' : 'Filter';

  syncCategoryOptions(el.filterCategory, el.categorySuggestions, meta.categories, state.filters.category);
  el.taskList.replaceChildren(...tasks.map(createTaskElement));

  const isEmpty = tasks.length === 0;
  el.emptyState.hidden = !isEmpty;
  el.taskList.hidden = isEmpty;

  if (isEmpty) {
    if (meta.total === 0) {
      el.emptyTitle.textContent = 'Belum ada tugas.';
      el.emptyDesc.textContent = 'Mulai catat tugas pertamamu di atas.';
      el.resetFilterBtn.hidden = true;
    } else {
      el.emptyTitle.textContent = 'Tidak ada tugas yang cocok.';
      el.emptyDesc.textContent = 'Coba ubah pencarian atau reset filter.';
      el.resetFilterBtn.hidden = !hasActiveFilters();
    }
  }

  el.listFooter.hidden = meta.total === 0;
  el.footerNote.textContent =
    meta.filtered === meta.total
      ? `${meta.total} tugas`
      : `Menampilkan ${meta.filtered} dari ${meta.total} tugas`;

  el.clearCompletedBtn.hidden = meta.completed === 0;
  el.clearConfirm.hidden = true;
}

async function loadTasks() {
  try {
    const result = await api.fetchTasks(state.filters);
    state.tasks = result.data;
    state.meta = result.meta;
    render();
  } catch (err) {
    el.summaryText.textContent = 'Gagal memuat';
    showToast(formatErrorMessage(err), { isError: true });
  }
}

function setNoteOpen(open) {
  el.notePanel.hidden = !open;
  el.toggleOptionsBtn.setAttribute('aria-expanded', String(open));
  el.toggleOptionsBtn.textContent = open ? '− Tutup catatan' : '+ Catatan';
}

async function handleCreate(event) {
  event.preventDefault();
  clearError(el.createError);

  const title = el.taskTitle.value.trim();
  if (!title) {
    showError(el.createError, 'Judul tugas wajib diisi.');
    el.taskTitle.focus();
    return;
  }

  el.submitBtn.disabled = true;
  try {
    await api.createTask({
      title,
      description: el.taskDescription.value.trim(),
      dueDate: el.taskDue.value || null,
      priority: el.taskPriority.value,
      category: el.taskCategory.value.trim(),
    });

    el.createForm.reset();
    el.taskPriority.value = 'medium';
    setNoteOpen(false);
    await loadTasks();
    el.taskTitle.focus();
  } catch (err) {
    showError(el.createError, formatErrorMessage(err));
  } finally {
    el.submitBtn.disabled = false;
  }
}

async function handleToggle(id, completed) {
  try {
    await api.updateTask(id, { completed });
    await loadTasks();
  } catch (err) {
    showToast(formatErrorMessage(err), { isError: true });
    await loadTasks();
  }
}

async function handleDelete(id) {
  try {
    const { data: removed } = await api.deleteTask(id);
    state.lastDeleted = removed;
    await loadTasks();
    showToast('Tugas dihapus.', {
      actionLabel: 'Urungkan',
      duration: 5000,
      onAction: async () => {
        if (!state.lastDeleted) return;
        const restore = state.lastDeleted;
        state.lastDeleted = null;
        try {
          await api.createTask({
            title: restore.title,
            description: restore.description,
            category: restore.category,
            priority: restore.priority,
            dueDate: restore.dueDate,
            completed: restore.completed,
          });
          await loadTasks();
        } catch (err) {
          showToast(formatErrorMessage(err), { isError: true });
        }
      },
    });
  } catch (err) {
    showToast(formatErrorMessage(err), { isError: true });
  }
}

function openEditDialog(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  state.editingId = id;
  clearError(el.editError);
  el.editTitle.value = task.title;
  el.editDescription.value = task.description || '';
  el.editDue.value = task.dueDate || '';
  el.editPriority.value = task.priority;
  el.editCategory.value = task.category || '';
  el.editCompleted.checked = task.completed;

  el.editDialog.showModal();
  el.editTitle.focus();
}

function closeEditDialog() {
  state.editingId = null;
  if (el.editDialog.open) el.editDialog.close();
}

async function handleEditSubmit(event) {
  event.preventDefault();
  if (!state.editingId) return;

  clearError(el.editError);
  const title = el.editTitle.value.trim();
  if (!title) {
    showError(el.editError, 'Judul tugas wajib diisi.');
    el.editTitle.focus();
    return;
  }

  el.saveEditBtn.disabled = true;
  try {
    await api.updateTask(state.editingId, {
      title,
      description: el.editDescription.value.trim(),
      dueDate: el.editDue.value || null,
      priority: el.editPriority.value,
      category: el.editCategory.value.trim(),
      completed: el.editCompleted.checked,
    });
    closeEditDialog();
    await loadTasks();
    showToast('Perubahan disimpan.');
  } catch (err) {
    showError(el.editError, formatErrorMessage(err));
  } finally {
    el.saveEditBtn.disabled = false;
  }
}

async function handleClearCompleted() {
  try {
    const result = await api.clearCompleted();
    await loadTasks();
    if (result.deletedCount > 0) {
      showToast(`${result.deletedCount} tugas selesai dihapus.`);
    }
  } catch (err) {
    showToast(formatErrorMessage(err), { isError: true });
  }
}

function bindEvents() {
  el.createForm.addEventListener('submit', handleCreate);

  el.toggleOptionsBtn.addEventListener('click', () => {
    const open = el.notePanel.hidden;
    setNoteOpen(open);
    if (open) el.taskDescription.focus();
  });

  el.toggleFiltersBtn.addEventListener('click', () => {
    const open = el.extraFilters.hidden;
    el.extraFilters.hidden = !open;
    el.toggleFiltersBtn.setAttribute('aria-expanded', String(open));
  });

  el.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filters.status = tab.dataset.status;
      el.tabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      loadTasks();
    });
  });

  el.searchInput.addEventListener('input', () => {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(() => {
      state.filters.q = el.searchInput.value;
      loadTasks();
    }, 180);
  });

  el.filterPriority.addEventListener('change', () => {
    state.filters.priority = el.filterPriority.value;
    loadTasks();
  });

  el.filterCategory.addEventListener('change', () => {
    state.filters.category = el.filterCategory.value;
    loadTasks();
  });

  el.sortSelect.addEventListener('change', () => {
    state.filters.sort = el.sortSelect.value;
    loadTasks();
  });

  el.resetFilterBtn.addEventListener('click', () => {
    state.filters.status = 'all';
    state.filters.priority = '';
    state.filters.category = '';
    state.filters.q = '';
    state.filters.sort = 'created';
    el.searchInput.value = '';
    el.filterPriority.value = '';
    el.filterCategory.value = '';
    el.sortSelect.value = 'created';
    el.tabs.forEach((btn) => {
      const active = btn.dataset.status === 'all';
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    loadTasks();
  });

  el.taskList.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const row = target.closest('.task-item');
    if (!row) return;

    if (target.dataset.action === 'edit') {
      openEditDialog(row.dataset.id);
    } else if (target.dataset.action === 'delete') {
      handleDelete(row.dataset.id);
    }
  });

  el.taskList.addEventListener('change', (event) => {
    if (event.target.matches('[data-action="toggle"]')) {
      const row = event.target.closest('.task-item');
      if (row) handleToggle(row.dataset.id, event.target.checked);
    }
  });

  el.clearCompletedBtn.addEventListener('click', () => {
    el.clearCompletedBtn.hidden = true;
    el.clearConfirm.hidden = false;
  });

  el.cancelClearBtn.addEventListener('click', () => {
    el.clearConfirm.hidden = true;
    el.clearCompletedBtn.hidden = state.meta.completed === 0;
  });

  el.confirmClearBtn.addEventListener('click', handleClearCompleted);

  el.editForm.addEventListener('submit', handleEditSubmit);
  el.closeEditBtn.addEventListener('click', closeEditDialog);
  el.cancelEditBtn.addEventListener('click', closeEditDialog);
  el.editDialog.addEventListener('click', (event) => {
    if (event.target === el.editDialog) closeEditDialog();
  });

  document.addEventListener('keydown', (event) => {
    if (
      event.key === '/' &&
      !el.editDialog.open &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
    ) {
      event.preventDefault();
      el.searchInput.focus();
    }
  });
}

el.todayLabel.textContent = formatTodayLabel();
bindEvents();
loadTasks();
