/* script.js */

// Utilities
const qs = s => document.querySelector(s);

function showAlert(message) {
  alert(message);
}

// Storage keys
const STORAGE_USERS_KEY = 'todo_users_v1';

function loadUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_USERS_KEY) || '[]');
}
function saveUsers(users) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}
function findUserByEmail(email) {
  if (!email) return null;
  return loadUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
}
function saveCurrentUser(email) {
  localStorage.setItem('todo_current_user', email.toLowerCase());
}
function getCurrentUserEmail() {
  return localStorage.getItem('todo_current_user');
}
function clearCurrentUser() {
  localStorage.removeItem('todo_current_user');
}

// Todo classes
class Todo {
  constructor({ id = null, text = '', completed = false } = {}) {
    this.id = id || crypto.randomUUID();
    this.text = text;
    this.completed = completed;
  }
}

class TodoList {
  constructor(ownerEmail) {
    this.key = `todos_${ownerEmail.toLowerCase()}`;
    this.items = this.load();
  }
  load() {
    try {
      return JSON.parse(localStorage.getItem(this.key) || '[]').map(i => new Todo(i));
    } catch {
      return [];
    }
  }
  save() {
    localStorage.setItem(this.key, JSON.stringify(this.items));
  }
  add(text) {
    const todo = new Todo({ text });
    this.items.unshift(todo);
    this.save();
    return todo;
  }
  toggle(id) {
    const it = this.items.find(i => i.id === id);
    if (it) {
      it.completed = !it.completed;
      this.save();
    }
  }
  remove(id) {
    this.items = this.items.filter(i => i.id !== id);
    this.save();
  }
  clearCompleted() {
    this.items = this.items.filter(i => !i.completed);
    this.save();
  }
}

// Auth functions
function doLogin(email, password) {
  if (!email || !password) return showAlert('Please fill all fields');
  const user = findUserByEmail(email);
  if (!user) return showAlert('User not found. Please register first.');
  if (user.password !== password) return showAlert('Wrong password!');
  saveCurrentUser(email);
  window.location.href = 'home.html';
}

function doRegister(first, last, email, password) {
  if (!first || !last || !email || !password) return showAlert('Please fill all fields');
  if (findUserByEmail(email)) return showAlert('Email already registered!');
  const users = loadUsers();
  users.push({
    firstName: first,
    lastName: last,
    email: email.toLowerCase(),
    password
  });
  saveUsers(users);
  saveCurrentUser(email);
  window.location.href = 'home.html';
}

function doLogout() {
  clearCurrentUser();
  window.location.href = 'index.html';
}

// Page initializers
function initLoginPage() {
  const form = qs('#login-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    doLogin(qs('#login-email').value.trim(), qs('#login-password').value);
  });
}

function initRegisterPage() {
  const form = qs('#register-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    doRegister(
      qs('#reg-first').value.trim(),
      qs('#reg-last').value.trim(),
      qs('#reg-email').value.trim(),
      qs('#reg-password').value
    );
  });
}

function initHomePage() {
  const email = getCurrentUserEmail();
  if (!email) {
    window.location.href = 'index.html';
    return;
  }

  // display current user in navbar if element exists
  const navUser = qs('#nav-user');
  const user = findUserByEmail(email);
  if (navUser && user) {
    navUser.textContent = `${user.firstName} ${user.lastName}`;
  }

  const todoList = new TodoList(email);
  const ul = qs('#todo-list');
  const form = qs('#todo-form');
  const statsBox = qs('#todo-stats');

  function render() {
    ul.innerHTML = '';
    if (todoList.items.length === 0) {
      ul.innerHTML = `<li class="list-group-item text-center text-muted">No tasks yet</li>`;
    } else {
      todoList.items.forEach(item => {
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center';
        // هنا ممكن تغيّري "✔️" لأي نص/رمز تحبيه
        li.innerHTML = `
          <span class="${item.completed ? 'todo-completed' : ''}">${escapeHtml(item.text)}</span>
          <div>
            <button class="btn btn-sm btn-primary me-2 toggle-btn" title="Toggle">${item.completed ? '↺' : '✔️'}</button>
            <button class="btn btn-sm btn-danger delete-btn" title="Delete">🗑️</button>
          </div>
        `;
        li.querySelector('.toggle-btn').onclick = () => {
          todoList.toggle(item.id);
          render();
        };
        li.querySelector('.delete-btn').onclick = () => {
          if (confirm('Delete this task?')) {
            todoList.remove(item.id);
            render();
          }
        };
        ul.appendChild(li);
      });
    }

    const total = todoList.items.length;
    const completed = todoList.items.filter(i => i.completed).length;
    const pending = total - completed;
    if (statsBox) statsBox.textContent = `Total: ${total} | Completed: ${completed} | Pending: ${pending}`;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const input = qs('#todo-input');
    if (input.value.trim()) {
      todoList.add(input.value.trim());
      input.value = '';
      render();
    }
  });

  const clearBtn = qs('#clear-completed');
  if (clearBtn) {
    clearBtn.onclick = () => {
      if (confirm('Clear all completed tasks?')) {
        todoList.clearCompleted();
        render();
      }
    };
  }

  const logoutBtn = qs('#logout-btn');
  if (logoutBtn) logoutBtn.onclick = doLogout;

  render();
}

// small helper to avoid HTML injection
function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
