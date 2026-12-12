'use strict';

const STORAGE_KEY = 'darsly.tasks.v1';
const VALID_PRIORITIES = new Set(['low', 'normal', 'high']);
const VALID_SUBJECTS = new Set(['عام', 'الرياضيات', 'العلوم', 'اللغة العربية', 'اللغة الإنجليزية', 'التاريخ', 'الحاسوب', 'أخرى']);

const elements = {
  taskForm: document.querySelector('#taskForm'),
  taskTitle: document.querySelector('#taskTitle'),
  taskSubject: document.querySelector('#taskSubject'),
  taskDue: document.querySelector('#taskDue'),
  taskPriority: document.querySelector('#taskPriority'),
  formMessage: document.querySelector('#formMessage'),
  taskList: document.querySelector('#taskList'),
  emptyState: document.querySelector('#emptyState'),
  emptyTitle: document.querySelector('#emptyTitle'),
  emptyDescription: document.querySelector('#emptyDescription'),
  searchInput: document.querySelector('#searchInput'),
  filterTabs: [...document.querySelectorAll('.filter-tab')],
  totalCount: document.querySelector('#totalCount'),
  activeCount: document.querySelector('#activeCount'),
  doneCount: document.querySelector('#doneCount'),
  progressPercent: document.querySelector('#progressPercent'),
  progressTrack: document.querySelector('#progressTrack'),
  progressBar: document.querySelector('#progressBar'),
  progressCaption: document.querySelector('#progressCaption'),
  visibleCount: document.querySelector('#visibleCount'),
  subjectSummary: document.querySelector('#subjectSummary'),
  todayLabel: document.querySelector('#todayLabel'),
  exportButton: document.querySelector('#exportButton'),
  importInput: document.querySelector('#importInput'),
  editDialog: document.querySelector('#editDialog'),
  editForm: document.querySelector('#editForm'),
  editId: document.querySelector('#editId'),
  editTitle: document.querySelector('#editTitle'),
  editSubject: document.querySelector('#editSubject'),
  editDue: document.querySelector('#editDue'),
  editPriority: document.querySelector('#editPriority'),
  closeDialog: document.querySelector('#closeDialog'),
  cancelEdit: document.querySelector('#cancelEdit'),
  toast: document.querySelector('#toast')
};

let tasks = loadTasks();
let currentFilter = 'all';
let toastTimer;

function makeId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isValidDate(value) {
  return value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`)));
}

function normalizeTask(task) {
  if (!task || typeof task !== 'object') return null;
  const title = typeof task.title === 'string' ? task.title.trim().slice(0, 100) : '';
  if (!title) return null;
  return {
    id: typeof task.id === 'string' && task.id ? task.id : makeId(),
    title,
    subject: VALID_SUBJECTS.has(task.subject) ? task.subject : 'عام',
    due: isValidDate(task.due) ? task.due : '',
    priority: VALID_PRIORITIES.has(task.priority) ? task.priority : 'normal',
    done: task.done === true,
    createdAt: typeof task.createdAt === 'string' ? task.createdAt : new Date().toISOString()
  };
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.map(normalizeTask).filter(Boolean) : [];
  } catch (error) {
    console.warn('Could not read saved tasks:', error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error('Could not save tasks:', error);
    showToast('تعذّر حفظ البيانات. قد تكون مساحة التخزين ممتلئة.');
    return false;
  }
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(`${dateString}T00:00:00`);
  return new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(date);
}

function todayString() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function isOverdue(task) {
  return Boolean(task.due && task.due < todayString() && !task.done);
}

function priorityLabel(priority) {
  return { high: 'مهمة', normal: 'عادية', low: 'منخفضة' }[priority] || 'عادية';
}

function getVisibleTasks() {
  const query = elements.searchInput.value.trim().toLocaleLowerCase('ar');
  return tasks.filter((task) => {
    const matchesFilter = currentFilter === 'all' || (currentFilter === 'active' && !task.done) || (currentFilter === 'done' && task.done);
    const matchesQuery = !query || `${task.title} ${task.subject}`.toLocaleLowerCase('ar').includes(query);
    return matchesFilter && matchesQuery;
  }).sort((a, b) => {
    if (a.done !== b.done) return Number(a.done) - Number(b.done);
    if (a.due && b.due && a.due !== b.due) return a.due.localeCompare(b.due);
    if (a.due && !b.due) return -1;
    if (!a.due && b.due) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

function createTaskElement(task) {
  const article = document.createElement('article');
  article.className = `task-item${task.done ? ' is-done' : ''}`;
  article.dataset.id = task.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-check';
  checkbox.checked = task.done;
  checkbox.setAttribute('aria-label', task.done ? `إلغاء إكمال: ${task.title}` : `إكمال: ${task.title}`);
  checkbox.addEventListener('change', () => toggleTask(task.id));

  const main = document.createElement('div');
  main.className = 'task-main';
  const title = document.createElement('p');
  title.className = 'task-title';
  title.textContent = task.title;
  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const subject = document.createElement('span');
  subject.className = 'subject-pill';
  subject.textContent = task.subject;
  meta.append(subject);

  const priority = document.createElement('span');
  priority.className = `priority ${task.priority}`;
  priority.textContent = priorityLabel(task.priority);
  meta.append(priority);

  if (task.due) {
    const due = document.createElement('span');
    due.className = `due-date${isOverdue(task) ? ' overdue' : ''}`;
    due.textContent = `${isOverdue(task) ? 'متأخرة · ' : 'التسليم · '}${formatDate(task.due)}`;
    meta.append(due);
  }

  main.append(title, meta);
  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'icon-button';
  editButton.textContent = '✎';
  editButton.setAttribute('aria-label', `تعديل: ${task.title}`);
  editButton.addEventListener('click', () => openEditDialog(task));

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'icon-button delete';
  deleteButton.textContent = '×';
  deleteButton.setAttribute('aria-label', `حذف: ${task.title}`);
  deleteButton.addEventListener('click', () => deleteTask(task.id));

  actions.append(editButton, deleteButton);
  article.append(checkbox, main, actions);
  return article;
}

function renderTasks() {
  const visible = getVisibleTasks();
  elements.taskList.replaceChildren(...visible.map(createTaskElement));
  elements.emptyState.hidden = visible.length > 0;
  elements.visibleCount.textContent = `${visible.length} ${visible.length === 1 ? 'مهمة' : 'مهام'}`;

  if (tasks.length === 0) {
    elements.emptyTitle.textContent = 'قائمتك جاهزة!';
    elements.emptyDescription.textContent = 'أضف أول مهمة دراسية، وخلي الباقي خطوة بخطوة.';
  } else if (visible.length === 0) {
    elements.emptyTitle.textContent = 'ما في نتائج هنا';
    elements.emptyDescription.textContent = 'جرّب تغيير التصفية أو كلمة البحث.';
  }
  renderStats();
  renderSubjectSummary();
}

function renderStats() {
  const total = tasks.length;
  const done = tasks.filter((task) => task.done).length;
  const active = total - done;
  const percent = total ? Math.round((done / total) * 100) : 0;
  elements.totalCount.textContent = total;
  elements.activeCount.textContent = active;
  elements.doneCount.textContent = done;
  elements.progressPercent.textContent = `${percent}٪`;
  elements.progressBar.style.width = `${percent}%`;
  elements.progressTrack.setAttribute('aria-valuenow', String(percent));
  elements.progressCaption.textContent = total === 0 ? 'أضف مهمة لتبدأ.' : percent === 100 ? 'أحسنت! أنجزت كل مهامك.' : 'استمر، أنت تتقدّم.';
}

function renderSubjectSummary() {
  const counts = new Map();
  for (const task of tasks) {
    const current = counts.get(task.subject) || { total: 0, done: 0 };
    current.total += 1;
    if (task.done) current.done += 1;
    counts.set(task.subject, current);
  }
  const entries = [...counts.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 5);
  if (!entries.length) {
    const note = document.createElement('p');
    note.className = 'muted-note';
    note.textContent = 'ستظهر المواد هنا بعد إضافة المهام.';
    elements.subjectSummary.replaceChildren(note);
    return;
  }
  const nodes = entries.map(([subject, count]) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'subject-line';
    const name = document.createElement('strong');
    name.textContent = subject;
    const label = document.createElement('span');
    label.textContent = `${count.done}/${count.total}`;
    const track = document.createElement('div');
    track.className = 'mini-track';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((count.done / count.total) * 100)}%`;
    track.append(fill);
    wrapper.append(name, label, track);
    return wrapper;
  });
  elements.subjectSummary.replaceChildren(...nodes);
}

function refresh() {
  saveTasks();
  renderTasks();
}

function addTask(event) {
  event.preventDefault();
  const title = elements.taskTitle.value.trim();
  if (!title) {
    elements.taskTitle.focus();
    elements.formMessage.textContent = 'اكتب اسم المهمة أولاً.';
    return;
  }
  if (elements.taskDue.value && !isValidDate(elements.taskDue.value)) {
    elements.formMessage.textContent = 'تأكد من تاريخ التسليم.';
    return;
  }
  tasks.unshift(normalizeTask({
    id: makeId(), title,
    subject: elements.taskSubject.value,
    due: elements.taskDue.value,
    priority: elements.taskPriority.value,
    done: false,
    createdAt: new Date().toISOString()
  }));
  elements.taskForm.reset();
  elements.taskPriority.value = 'normal';
  elements.formMessage.textContent = 'تمت إضافة المهمة إلى قائمتك.';
  refresh();
  elements.taskTitle.focus();
  window.setTimeout(() => { elements.formMessage.textContent = ''; }, 2800);
}

function toggleTask(id) {
  tasks = tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task);
  refresh();
}

function deleteTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  tasks = tasks.filter((item) => item.id !== id);
  refresh();
  showToast('تم حذف المهمة.');
}

function openEditDialog(task) {
  elements.editId.value = task.id;
  elements.editTitle.value = task.title;
  elements.editSubject.value = task.subject;
  elements.editDue.value = task.due;
  elements.editPriority.value = task.priority;
  elements.editDialog.showModal();
  elements.editTitle.focus();
}

function closeEditDialog() {
  if (elements.editDialog.open) elements.editDialog.close();
}

function saveEdit(event) {
  event.preventDefault();
  const id = elements.editId.value;
  const title = elements.editTitle.value.trim();
  if (!title) {
    elements.editTitle.focus();
    return;
  }
  tasks = tasks.map((task) => task.id === id ? {
    ...task,
    title,
    subject: VALID_SUBJECTS.has(elements.editSubject.value) ? elements.editSubject.value : 'عام',
    due: isValidDate(elements.editDue.value) ? elements.editDue.value : '',
    priority: VALID_PRIORITIES.has(elements.editPriority.value) ? elements.editPriority.value : 'normal'
  } : task);
  closeEditDialog();
  refresh();
  showToast('تم حفظ التعديلات.');
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove('show'), 2400);
}

function exportTasks() {
  const data = {
    app: 'Darsly',
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `darsly-backup-${todayString()}.json`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showToast('تم تجهيز النسخة الاحتياطية.');
}

async function importTasks(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    const imported = Array.isArray(parsed) ? parsed : parsed.tasks;
    if (!Array.isArray(imported)) throw new Error('Invalid backup format');
    const cleanTasks = imported.map(normalizeTask).filter(Boolean);
    if (!window.confirm(`سيتم استبدال قائمتك الحالية بـ ${cleanTasks.length} مهمة. هل تريد المتابعة؟`)) return;
    tasks = cleanTasks;
    refresh();
    showToast('تم استيراد المهام بنجاح.');
  } catch (error) {
    console.error('Import failed:', error);
    showToast('الملف غير صالح أو لا يحتوي على نسخة دَرْسلي.');
  } finally {
    elements.importInput.value = '';
  }
}

function setFilter(button) {
  currentFilter = button.dataset.filter;
  elements.filterTabs.forEach((tab) => {
    const selected = tab === button;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-pressed', String(selected));
  });
  renderTasks();
}

function init() {
  elements.todayLabel.textContent = new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  elements.taskForm.addEventListener('submit', addTask);
  elements.searchInput.addEventListener('input', renderTasks);
  elements.filterTabs.forEach((button) => button.addEventListener('click', () => setFilter(button)));
  elements.exportButton.addEventListener('click', exportTasks);
  elements.importInput.addEventListener('change', importTasks);
  elements.editForm.addEventListener('submit', saveEdit);
  elements.closeDialog.addEventListener('click', closeEditDialog);
  elements.cancelEdit.addEventListener('click', closeEditDialog);
  elements.editDialog.addEventListener('click', (event) => {
    if (event.target === elements.editDialog) closeEditDialog();
  });
  renderTasks();
}

init();
