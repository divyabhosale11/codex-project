const priorities = ['High', 'Medium', 'Low'];

function validDate(value) {
  if (value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateTask(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Expected a task object.');
  const result = {};
  if (!partial || Object.hasOwn(input, 'title')) {
    if (typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 160) throw new Error('Title must contain 1 to 160 characters.');
    result.title = input.title.trim();
  }
  if (!partial || Object.hasOwn(input, 'dueDate')) {
    const date = input.dueDate === undefined ? '' : input.dueDate;
    if (!validDate(date)) throw new Error('Due date must be a valid YYYY-MM-DD date.');
    result.dueDate = date;
  }
  if (!partial || Object.hasOwn(input, 'priority')) {
    const priority = input.priority === undefined ? 'Medium' : input.priority;
    if (!priorities.includes(priority)) throw new Error('Priority must be High, Medium, or Low.');
    result.priority = priority;
  }
  if (!partial || Object.hasOwn(input, 'done')) {
    const done = input.done === undefined ? false : input.done;
    if (typeof done !== 'boolean') throw new Error('Done must be a boolean.');
    result.done = done;
  }
  if (partial && !Object.keys(result).length) throw new Error('Provide at least one task field.');
  return result;
}

module.exports = { validateTask, validDate, priorities };
