'use strict';

(function () {
  const byId = id => document.getElementById(id);
  const form = byId('task-form');
  const list = byId('task-list');
  const dialog = byId('edit-dialog');
  const status = byId('action-status');
  const filters = Array.from(document.querySelectorAll('[data-filter]'));
  const marker = TaskStore.STORAGE_KEY + '.imported';
  let filter = 'all';
  let editing = null;
  let legacyRaw = null;
  let busy = false;
  let demo = false;
  let projects = [];
  let searchTimer;

  async function request(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers }
    });
    if (response.status === 204) return null;
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Request failed.');
    return body;
  }
  function api(path = '', options = {}) { return request('/api/tasks' + path, options); }
  function today() {
    const date = new Date();
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  function announce(message) { status.textContent = message; }
  function showError(message) {
    byId('error-text').textContent = message;
    byId('error').hidden = false;
  }
  function setBusy(value) {
    busy = value;
    byId('loading').hidden = !value;
    byId('add-task').disabled = value;
    byId('import-tasks').disabled = value;
    filters.forEach(button => { button.disabled = value; });
    byId('priority-filter').disabled = value;
    byId('sort').disabled = value;
    byId('project-filter').disabled = value;
    byId('add-project').disabled = value;
    list.querySelectorAll('button, input').forEach(control => { control.disabled = value || demo; });
    list.setAttribute('aria-busy', String(value));
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function action(text, label, fn, className = '') {
    const button = element('button', className, text);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', fn);
    return button;
  }

  function render(tasks, all) {
    byId('total-count').textContent = all.length;
    byId('pending-count').textContent = all.filter(t => !t.done).length;
    byId('done-count').textContent = all.filter(t => t.done).length;
    list.replaceChildren();
    byId('empty-state').hidden = tasks.length > 0;
    for (const task of tasks) {
      const row = element('li', 'task-item' + (task.done ? ' is-done' : ''));
      const check = element('input');
      check.type = 'checkbox';
      check.id = 'check-' + task.id;
      check.checked = task.done;
      check.disabled = demo;
      check.setAttribute('aria-label', 'Mark ' + task.title + (task.done ? ' as pending' : ' as done'));
      check.addEventListener('change', () => mutate(
        () => api('/' + encodeURIComponent(task.id), { method: 'PATCH', body: JSON.stringify({ done: !task.done }) }),
        'Task updated.', () => (byId('check-' + task.id) || byId('list-title')).focus()
      ));
      const main = element('div', 'task-main');
      main.append(element('div', 'task-title', task.title));
      const meta = element('div', 'task-meta');
      meta.append(element('span', 'priority priority-' + task.priority.toLowerCase(), task.priority));
      const project = projects.find(p => p.id === task.projectId);
      if (project) meta.append(element('span', 'project-tag', project.name));
      if (task.dueDate) {
        const time = element('time', '', 'Due ' + task.dueDate);
        time.dateTime = task.dueDate;
        meta.append(time);
        if (!task.done && task.dueDate < today()) meta.append(element('span', 'overdue-tag', 'Overdue'));
      } else meta.append(element('span', '', 'No due date'));
      main.append(meta);
      const actions = element('div', 'task-actions');
      if (!demo) actions.append(action('Edit', 'Edit ' + task.title, () => openEdit(task)));
      if (!demo) actions.append(action('Delete', 'Delete ' + task.title, () => {
        if (window.confirm('Delete “' + task.title + '”?')) {
          mutate(() => api('/' + encodeURIComponent(task.id), { method: 'DELETE' }), 'Task deleted.', () => byId('list-title').focus());
        }
      }, 'delete'));
      row.append(check, main, actions);
      list.append(row);
    }
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  }

  function renderProjects(items) {
    projects = items;
    for (const [id, initial] of [['task-project', 'Unassigned'], ['edit-project', 'Unassigned'], ['project-filter', 'All projects']]) {
      const select = byId(id);
      const previous = select.value;
      const options = [new Option(initial, id === 'project-filter' ? 'all' : '')];
      if (id === 'project-filter') options.push(new Option('Unassigned', 'unassigned'));
      items.forEach(project => options.push(new Option(project.name, project.id)));
      select.replaceChildren(...options);
      if (options.some(option => option.value === previous)) select.value = previous;
    }
    const list = byId('project-list');
    list.replaceChildren();
    for (const project of items) {
      const row = element('li', 'project-item');
      row.append(element('span', '', project.name));
      if (!demo) row.append(action('Delete', 'Delete project ' + project.name, () => {
        if (window.confirm('Delete project “' + project.name + '”? Its tasks will become unassigned.')) {
          mutate(() => request('/api/projects/' + encodeURIComponent(project.id), { method: 'DELETE' }).then(() => {
            if (byId('project-filter').value === project.id) byId('project-filter').value = 'all';
          }), 'Project deleted.');
        }
      }, 'delete'));
      list.append(row);
    }
  }

  function renderAnalytics(data) {
    byId('overdue-count').textContent = data.overdue;
    byId('activity-summary').textContent = data.completed + ' of ' + data.total + ' tasks completed. Last seven days shown below.';
    const chart = byId('activity-chart');
    chart.replaceChildren();
    const max = Math.max(1, ...data.days.map(day => day.completed));
    for (const day of data.days) {
      const column = element('div', 'chart-column');
      column.setAttribute('role', 'listitem');
      column.setAttribute('aria-label', day.date + ': ' + day.completed + ' completed');
      const bar = element('span', 'chart-bar');
      bar.style.height = Math.max(3, day.completed / max * 54) + 'px';
      column.append(element('strong', '', String(day.completed)), bar, element('span', '', day.date.slice(5)));
      chart.append(column);
    }
  }

  async function refresh() {
    const params = new URLSearchParams({ status: filter, priority: byId('priority-filter').value, sort: byId('sort').value, search: byId('search').value, project: byId('project-filter').value });
    const [tasks, all, projectList, analytics] = await Promise.all([api('?' + params), api(), request('/api/projects'), request('/api/analytics?date=' + today())]);
    renderProjects(projectList);
    renderAnalytics(analytics);
    render(tasks, all);
  }
  async function mutate(operation, message, after) {
    if (busy) return;
    setBusy(true);
    byId('error').hidden = true;
    let completed = false;
    try {
      const result = await operation();
      await refresh();
      announce(typeof result === 'string' ? result : message);
      completed = true;
    } catch (error) {
      showError(error.message || 'Unable to connect. Please retry.');
      announce('Action could not be completed. Refresh to check the task list.');
    } finally { setBusy(false); }
    if (completed && after) after();
  }
  async function reload() {
    if (busy) return;
    setBusy(true);
    byId('error').hidden = true;
    try { await refresh(); }
    catch (error) { showError(error.message || 'Unable to load tasks.'); }
    finally { setBusy(false); }
  }
  function openEdit(task) {
    editing = task.id;
    byId('edit-name').value = task.title;
    byId('edit-date').value = task.dueDate;
    byId('edit-priority').value = task.priority;
    byId('edit-project').value = task.projectId || '';
    byId('edit-error').hidden = true;
    dialog.showModal();
  }
  byId('edit-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    const data = { title: byId('edit-name').value, dueDate: byId('edit-date').value, priority: byId('edit-priority').value, projectId: byId('edit-project').value || null };
    setBusy(true);
    try {
      await api('/' + encodeURIComponent(editing), { method: 'PATCH', body: JSON.stringify(data) });
      dialog.close();
      await refresh();
      announce('Task saved.');
      byId('list-title').focus();
    } catch (error) {
      if (dialog.open) {
        byId('edit-error').textContent = error.message;
        byId('edit-error').hidden = false;
      } else showError(error.message);
    } finally { setBusy(false); }
  });
  byId('cancel-edit').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', event => {
    event.preventDefault();
    const title = byId('task-input').value.trim();
    if (!title) { announce('Enter a task title.'); return; }
    const data = { title, dueDate: byId('task-due-date').value, priority: byId('task-priority').value, projectId: byId('task-project').value || null };
    mutate(() => api('', { method: 'POST', body: JSON.stringify(data) }).then(() => form.reset()), 'Task added.', () => byId('task-input').focus());
  });
  filters.forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; reload(); }));
  byId('priority-filter').addEventListener('change', reload);
  byId('sort').addEventListener('change', reload);
  byId('retry').addEventListener('click', initialize);
  byId('project-filter').addEventListener('change', reload);
  byId('search').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function searchRefresh() {
      if (busy) { searchTimer = setTimeout(searchRefresh, 150); return; }
      reload();
    }, 250);
  });
  byId('project-form').addEventListener('submit', event => {
    event.preventDefault();
    const name = byId('project-name').value.trim();
    if (!name) return;
    mutate(() => request('/api/projects', { method: 'POST', body: JSON.stringify({ name }) })
      .then(() => byId('project-form').reset()), 'Project added.', () => byId('project-name').focus());
  });

  function readLegacy() {
    try {
      legacyRaw = localStorage.getItem(TaskStore.STORAGE_KEY);
      if (!legacyRaw || localStorage.getItem(marker) === legacyRaw) return;
      const parsed = JSON.parse(legacyRaw);
      if (!Array.isArray(parsed) || !parsed.length) return;
      byId('migration-description').textContent = parsed.length + ' saved browser tasks are available. Your original data will stay in this browser.';
      byId('import-tasks').hidden = false;
      byId('backup-tasks').hidden = false;
    } catch (error) {
      if (legacyRaw) {
        byId('migration-description').textContent = 'Saved browser data could not be read. Download a backup before making changes.';
        byId('backup-tasks').hidden = false;
      }
    }
  }
  byId('backup-tasks').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([legacyRaw || '[]'], { type: 'application/json' }));
    const link = element('a');
    link.href = url;
    link.download = 'task-browser-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  async function importBackup(raw, fromBrowser) {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Backup must contain a task list.');
    const tasks = parsed.map(task => ({
      id: task.id, title: task.title, done: task.done,
      dueDate: task.dueDate === undefined ? '' : task.dueDate,
      priority: task.priority === undefined ? 'Medium' : task.priority
    }));
    const result = await api('/import', { method: 'POST', body: JSON.stringify(tasks) });
    if (fromBrowser) {
      try { localStorage.setItem(marker, raw); } catch (error) { /* Original data is retained. */ }
      byId('import-tasks').hidden = true;
      byId('backup-tasks').hidden = true;
      byId('migration-description').textContent = 'Browser tasks imported. The original data remains in your browser.';
    }
    return result.imported + ' imported, ' + result.duplicates + ' already present.';
  }
  byId('import-tasks').addEventListener('click', () => mutate(() => importBackup(legacyRaw, true), 'Import complete.'));
  byId('import-file').addEventListener('change', event => {
    const file = event.target.files[0];
    if (!file) return;
    mutate(async () => {
      if (file.size > 1000000) throw new Error('Backup is too large.');
      await importBackup(await file.text(), false);
    }, 'Backup imported.');
    event.target.value = '';
  });
  async function initialize() {
    try {
      const config = await request('/api/config');
      demo = config.demo === true;
      if (demo) {
        byId('demo-notice').hidden = false;
        byId('workspace-label').textContent = 'Portfolio demo';
        byId('project-form').hidden = true;
        byId('migration').hidden = true;
        form.closest('section').hidden = true;
      } else {
        readLegacy();
      }
      await reload();
    } catch (error) {
      showError(error.message || 'Unable to load workspace settings.');
    }
  }
  initialize();
}());
