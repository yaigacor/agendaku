import { Router } from 'express';
import {
  clearCompletedTasks,
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from '../store/taskStore.js';
import { validateCreateTask, validateUpdateTask } from '../utils/validation.js';

const router = Router();
const VALID_STATUS = new Set(['all', 'active', 'completed']);
const VALID_SORT = new Set(['created', 'due', 'priority']);
const VALID_PRIORITY = new Set(['low', 'medium', 'high']);

router.get('/', async (req, res) => {
  const status = VALID_STATUS.has(req.query.status) ? req.query.status : 'all';
  const sort = VALID_SORT.has(req.query.sort) ? req.query.sort : 'created';
  const priority = VALID_PRIORITY.has(req.query.priority) ? req.query.priority : undefined;
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;

  const result = await listTasks({ status, sort, priority, category, q });
  res.json(result);
});

router.get('/:id', async (req, res) => {
  const task = await getTaskById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
  }
  return res.json({ data: task });
});

router.post('/', async (req, res) => {
  const result = validateCreateTask(req.body);
  if (!result.valid) {
    return res.status(400).json({
      error: 'Data tugas tidak valid.',
      details: result.errors,
    });
  }

  const task = await createTask(result.data);
  return res.status(201).json({ data: task });
});

async function handleUpdate(req, res) {
  const result = validateUpdateTask(req.body);
  if (!result.valid) {
    return res.status(400).json({
      error: 'Data pembaruan tidak valid.',
      details: result.errors,
    });
  }

  const task = await updateTask(req.params.id, result.data);
  if (!task) {
    return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
  }

  return res.json({ data: task });
}

router.patch('/:id', handleUpdate);
router.put('/:id', handleUpdate);

router.delete('/', async (req, res) => {
  if (req.query.status !== 'completed') {
    return res.status(400).json({
      error: 'Gunakan parameter ?status=completed untuk menghapus tugas selesai.',
    });
  }

  const result = await clearCompletedTasks();
  return res.json(result);
});

router.delete('/:id', async (req, res) => {
  const removed = await deleteTask(req.params.id);
  if (!removed) {
    return res.status(404).json({ error: 'Tugas tidak ditemukan.' });
  }

  return res.json({ data: removed });
});

export default router;
