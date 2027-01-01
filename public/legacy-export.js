'use strict';

document.getElementById('export').addEventListener('click', () => {
  const result = document.getElementById('result');
  try {
    const raw = localStorage.getItem('daily-task-tracker.tasks');
    if (!raw) { result.textContent = 'No tasks found at this browser address.'; return; }
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'task-browser-backup.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    result.textContent = 'Backup download started.';
  } catch (error) { result.textContent = 'Browser storage is unavailable.'; }
});
