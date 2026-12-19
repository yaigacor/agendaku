const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(value) {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateCreateTask(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: { body: 'Body request harus berupa objek JSON.' } };
  }

  const errors = {};
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const description = typeof payload.description === 'string' ? payload.description.trim() : '';
  const category = typeof payload.category === 'string' ? payload.category.trim() : '';
  const priority = payload.priority === undefined ? 'medium' : payload.priority;
  const dueDate = payload.dueDate === undefined || payload.dueDate === '' ? null : payload.dueDate;
  const completed = payload.completed === undefined ? false : payload.completed;

  if (!title) {
    errors.title = 'Judul tugas wajib diisi.';
  } else if (title.length > 120) {
    errors.title = 'Judul tugas maksimal 120 karakter.';
  }

  if (payload.description !== undefined && typeof payload.description !== 'string') {
    errors.description = 'Catatan harus berupa teks.';
  } else if (description.length > 500) {
    errors.description = 'Catatan maksimal 500 karakter.';
  }

  if (payload.category !== undefined && typeof payload.category !== 'string') {
    errors.category = 'Kategori harus berupa teks.';
  } else if (category.length > 32) {
    errors.category = 'Kategori maksimal 32 karakter.';
  }

  if (!VALID_PRIORITIES.has(priority)) {
    errors.priority = 'Prioritas harus bernilai low, medium, atau high.';
  }

  if (dueDate !== null && (typeof dueDate !== 'string' || !isRealDate(dueDate))) {
    errors.dueDate = 'Format tenggat tidak valid (gunakan YYYY-MM-DD).';
  }

  if (typeof completed !== 'boolean') {
    errors.completed = 'Status selesai harus bernilai boolean.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      title,
      description,
      category,
      priority,
      dueDate,
      completed,
    },
  };
}

export function validateUpdateTask(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: { body: 'Body request harus berupa objek JSON.' } };
  }

  const errors = {};
  const data = {};
  const allowedFields = ['title', 'description', 'category', 'priority', 'dueDate', 'completed'];
  const hasAnyField = allowedFields.some((field) => Object.hasOwn(payload, field));

  if (!hasAnyField) {
    return { valid: false, errors: { body: 'Tidak ada field yang diperbarui.' } };
  }

  if (Object.hasOwn(payload, 'title')) {
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!title) {
      errors.title = 'Judul tugas wajib diisi.';
    } else if (title.length > 120) {
      errors.title = 'Judul tugas maksimal 120 karakter.';
    } else {
      data.title = title;
    }
  }

  if (Object.hasOwn(payload, 'description')) {
    if (typeof payload.description !== 'string') {
      errors.description = 'Catatan harus berupa teks.';
    } else {
      const description = payload.description.trim();
      if (description.length > 500) {
        errors.description = 'Catatan maksimal 500 karakter.';
      } else {
        data.description = description;
      }
    }
  }

  if (Object.hasOwn(payload, 'category')) {
    if (typeof payload.category !== 'string') {
      errors.category = 'Kategori harus berupa teks.';
    } else {
      const category = payload.category.trim();
      if (category.length > 32) {
        errors.category = 'Kategori maksimal 32 karakter.';
      } else {
        data.category = category;
      }
    }
  }

  if (Object.hasOwn(payload, 'priority')) {
    if (!VALID_PRIORITIES.has(payload.priority)) {
      errors.priority = 'Prioritas harus bernilai low, medium, atau high.';
    } else {
      data.priority = payload.priority;
    }
  }

  if (Object.hasOwn(payload, 'dueDate')) {
    const dueDate = payload.dueDate === '' ? null : payload.dueDate;
    if (dueDate !== null && (typeof dueDate !== 'string' || !isRealDate(dueDate))) {
      errors.dueDate = 'Format tenggat tidak valid (gunakan YYYY-MM-DD).';
    } else {
      data.dueDate = dueDate;
    }
  }

  if (Object.hasOwn(payload, 'completed')) {
    if (typeof payload.completed !== 'boolean') {
      errors.completed = 'Status selesai harus bernilai boolean.';
    } else {
      data.completed = payload.completed;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data };
}
