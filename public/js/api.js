const BASE = '/api/tasks';
const STORAGE_KEY = 'jadwalin_tasks_v1';
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

let useLocalFallback = false;

export function isLocalMode() {
  return useLocalFallback;
}

function formatDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `task-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function readLocalTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage parse error and re-seed
  }

  const now = new Date().toISOString();
  const seed = [
    {
      id: createId(),
      title: 'Kumpulkan tugas WebDev GDGoC',
      description: 'Cek ulang format ZIP, file github.txt, dan README sebelum unggah.',
      category: 'Kuliah',
      priority: 'high',
      dueDate: formatDateOffset(1),
      completed: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId(),
      title: 'Rapikan struktur endpoint Express API',
      description: 'Pastikan validasi input dan status HTTP sudah konsisten.',
      category: 'Proyek',
      priority: 'medium',
      dueDate: formatDateOffset(2),
      completed: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId(),
      title: 'Push repositori portofolio ke GitHub',
      description: '',
      category: 'Proyek',
      priority: 'low',
      dueDate: formatDateOffset(0),
      completed: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
  writeLocalTasks(seed);
  return seed;
}

function writeLocalTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function buildMeta(allTasks, filteredTasks) {
  const completed = allTasks.reduce((acc, task) => acc + (task.completed ? 1 : 0), 0);
  const categories = Array.from(
    new Set(allTasks.map((task) => task.category).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'id'));

  return {
    total: allTasks.length,
    active: allTasks.length - completed,
    completed,
    filtered: filteredTasks.length,
    categories,
  };
}

function filterAndSort(tasks, { status = 'all', priority, category, q, sort = 'created' } = {}) {
  const query = typeof q === 'string' ? q.trim().toLowerCase() : '';

  const filtered = tasks.filter((task) => {
    if (status === 'active' && task.completed) return false;
    if (status === 'completed' && !task.completed) return false;
    if (priority && task.priority !== priority) return false;
    if (category && task.category.toLowerCase() !== category.toLowerCase()) return false;
    if (query) {
      const haystack = `${task.title} ${task.description} ${task.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;

    if (sort === 'due') {
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
    }

    if (sort === 'priority') {
      const diff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
      if (diff !== 0) return diff;
    }

    return b.createdAt.localeCompare(a.createdAt);
  });
}

function shouldFallback(response, contentType) {
  if (response.status === 404 || response.status === 405 || response.status === 501) {
    return !contentType.includes('application/json');
  }
  return false;
}

async function request(url, options = {}) {
  if (useLocalFallback) return null;

  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
  } catch {
    useLocalFallback = true;
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (shouldFallback(response, contentType)) {
    useLocalFallback = true;
    return null;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(payload?.error || 'Permintaan gagal diproses.');
    error.status = response.status;
    error.details = payload?.details || null;
    throw error;
  }

  return payload;
}

export async function fetchTasks(filters) {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.category) params.set('category', filters.category);
  if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.sort) params.set('sort', filters.sort);

  const query = params.toString();
  const remote = await request(query ? `${BASE}?${query}` : BASE);
  if (remote) return remote;

  const allTasks = readLocalTasks();
  const data = filterAndSort(allTasks, filters);
  return { data, meta: buildMeta(allTasks, data) };
}

export async function createTask(data) {
  const remote = await request(BASE, {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (remote) return remote;

  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title) {
    throw new Error('Judul tugas wajib diisi.');
  }

  const allTasks = readLocalTasks();
  const now = new Date().toISOString();
  const task = {
    id: createId(),
    title,
    description: typeof data.description === 'string' ? data.description.trim() : '',
    category: typeof data.category === 'string' ? data.category.trim() : '',
    priority: data.priority || 'medium',
    dueDate: data.dueDate || null,
    completed: Boolean(data.completed),
    createdAt: now,
    updatedAt: now,
  };
  allTasks.unshift(task);
  writeLocalTasks(allTasks);
  return { data: task };
}

export async function updateTask(id, patch) {
  const remote = await request(`${BASE}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  if (remote) return remote;

  const allTasks = readLocalTasks();
  const index = allTasks.findIndex((task) => task.id === id);
  if (index === -1) throw new Error('Tugas tidak ditemukan.');

  const updated = {
    ...allTasks[index],
    ...patch,
    id: allTasks[index].id,
    createdAt: allTasks[index].createdAt,
    updatedAt: new Date().toISOString(),
  };
  allTasks[index] = updated;
  writeLocalTasks(allTasks);
  return { data: updated };
}

export async function deleteTask(id) {
  const remote = await request(`${BASE}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (remote) return remote;

  const allTasks = readLocalTasks();
  const index = allTasks.findIndex((task) => task.id === id);
  if (index === -1) throw new Error('Tugas tidak ditemukan.');

  const [removed] = allTasks.splice(index, 1);
  writeLocalTasks(allTasks);
  return { data: removed };
}

export async function clearCompleted() {
  const remote = await request(`${BASE}?status=completed`, {
    method: 'DELETE',
  });
  if (remote) return remote;

  const allTasks = readLocalTasks();
  const remaining = allTasks.filter((task) => !task.completed);
  const deletedCount = allTasks.length - remaining.length;
  if (deletedCount > 0) writeLocalTasks(remaining);
  return {
    deletedCount,
    meta: buildMeta(remaining, remaining),
  };
}
