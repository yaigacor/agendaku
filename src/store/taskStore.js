import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(DATA_DIR, 'tasks.json');

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

function formatDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createSeedTasks() {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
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
      id: crypto.randomUUID(),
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
      id: crypto.randomUUID(),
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
}

let writeQueue = Promise.resolve();

function serialize(fn) {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

async function ensureStoreFile() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await writeTasksAtomic(createSeedTasks());
  }
}

async function writeTasksAtomic(tasks) {
  const tmpFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(tasks, null, 2), 'utf8');
  await fs.rename(tmpFile, DATA_FILE);
}

async function readTasksRaw() {
  await ensureStoreFile();
  const content = await fs.readFile(DATA_FILE, 'utf8');
  const parsed = JSON.parse(content);
  return Array.isArray(parsed) ? parsed : [];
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

function filterAndSort(tasks, options = {}) {
  const { status = 'all', priority, category, q, sort = 'created' } = options;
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
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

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

export async function listTasks(options) {
  const allTasks = await readTasksRaw();
  const data = filterAndSort(allTasks, options);
  return { data, meta: buildMeta(allTasks, data) };
}

export async function getTaskById(id) {
  const allTasks = await readTasksRaw();
  return allTasks.find((task) => task.id === id) ?? null;
}

export async function createTask(input) {
  return serialize(async () => {
    const allTasks = await readTasksRaw();
    const now = new Date().toISOString();
    const task = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description ?? '',
      category: input.category ?? '',
      priority: input.priority ?? 'medium',
      dueDate: input.dueDate ?? null,
      completed: Boolean(input.completed),
      createdAt: now,
      updatedAt: now,
    };

    allTasks.unshift(task);
    await writeTasksAtomic(allTasks);
    return task;
  });
}

export async function updateTask(id, patch) {
  return serialize(async () => {
    const allTasks = await readTasksRaw();
    const index = allTasks.findIndex((task) => task.id === id);
    if (index === -1) return null;

    const updated = {
      ...allTasks[index],
      ...patch,
      id: allTasks[index].id,
      createdAt: allTasks[index].createdAt,
      updatedAt: new Date().toISOString(),
    };

    allTasks[index] = updated;
    await writeTasksAtomic(allTasks);
    return updated;
  });
}

export async function deleteTask(id) {
  return serialize(async () => {
    const allTasks = await readTasksRaw();
    const index = allTasks.findIndex((task) => task.id === id);
    if (index === -1) return null;

    const [removed] = allTasks.splice(index, 1);
    await writeTasksAtomic(allTasks);
    return removed;
  });
}

export async function clearCompletedTasks() {
  return serialize(async () => {
    const allTasks = await readTasksRaw();
    const remaining = allTasks.filter((task) => !task.completed);
    const deletedCount = allTasks.length - remaining.length;

    if (deletedCount > 0) {
      await writeTasksAtomic(remaining);
    }

    return {
      deletedCount,
      meta: buildMeta(remaining, remaining),
    };
  });
}
