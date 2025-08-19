(function() {
  const TODO_STORAGE_KEY = 'sefc_todo_v1';

  // DOM elements
  const form = document.getElementById('todo-form');
  const todoInput = document.getElementById('todo-input');
  const dateInput = document.getElementById('date-input');
  const addBtn = document.getElementById('add-btn');
  const clearBtn = document.getElementById('clear-btn');
  const errorEl = document.getElementById('form-error');
  const listEl = document.getElementById('todo-list');
  const emptyMsg = document.getElementById('empty-msg');
  const filterText = document.getElementById('filter-text');
  const filterDate = document.getElementById('filter-date');

  let todos = loadTodos();
  let editId = null; // track sedang edit tugas

  // Init
  renderList();

  // Event listeners
  form.addEventListener('submit', onSubmit);
  clearBtn.addEventListener('click', onClearAll);
  filterText.addEventListener('input', renderList);
  filterDate.addEventListener('change', renderList);

  // --- FUNCTIONS ---
  function onSubmit(e) {
    e.preventDefault();
    errorEl.textContent = '';

    const text = todoInput.value.trim();
    const dateStr = dateInput.value;

    if (!text) {
      errorEl.textContent = 'Tuliskan deskripsi tugas.';
      return;
    }
    if (!dateStr) {
      errorEl.textContent = 'Silakan pilih tanggal.';
      return;
    }

    if (editId) { // mode edit
      todos = todos.map(t => t.id === editId ? { ...t, text, date: dateStr } : t);
      editId = null;
      addBtn.textContent = 'Tambah';
      showToast("Tugas berhasil diperbarui ✅", "success");
    } else { // mode tambah
      const newTodo = { id: uid(), text, date: dateStr };
      todos.push(newTodo);
      showToast("Tugas berhasil ditambahkan 🎉", "success");
    }

    saveTodos();
    form.reset();
    todoInput.focus();
    renderList();
  }

  function onClearAll() {
    if (confirm('Hapus semua tugas?')) {
      todos = [];
      saveTodos();
      renderList();
      showToast("Semua tugas berhasil dihapus 🗑️", "success");
    }
  }

  function renderList() {
    listEl.innerHTML = '';
    const filtered = applyFilters(todos);

    if (filtered.length === 0) {
      emptyMsg.style.display = 'block';
    } else {
      emptyMsg.style.display = 'none';
      filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
      filtered.forEach(item => listEl.appendChild(buildItemNode(item)));
    }
  }

  function buildItemNode(item) {
    const li = document.createElement('li');
    li.className = 'bg-slate-900 border border-slate-700 rounded-xl p-4 shadow-md flex justify-between items-start';

    // Kiri (judul + tanggal)
    const main = document.createElement('div');
    main.className = 'flex flex-col';

    const title = document.createElement('div');
    title.innerHTML = `
      <div class="font-semibold text-white mb-1">${escapeHtml(item.text)}</div>
      <div class="text-slate-400 text-sm">${formatDate(item.date)}</div>
    `;
    main.appendChild(title);

    // Kanan (tombol edit & hapus)
    const actions = document.createElement('div');
    actions.className = 'flex gap-2';

    const edit = document.createElement('button');
    edit.className = 'px-3 py-1 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium transition shadow';
    edit.textContent = 'Edit';
    edit.addEventListener('click', () => onEdit(item));

    const del = document.createElement('button');
    del.className = 'px-3 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition shadow';
    del.textContent = 'Hapus';
    del.addEventListener('click', () => onDelete(item.id));

    actions.appendChild(edit);
    actions.appendChild(del);

    li.appendChild(main);
    li.appendChild(actions);

    return li;
  }

  function onEdit(item) {
    todoInput.value = item.text;
    dateInput.value = item.date;
    editId = item.id;
    addBtn.textContent = 'Update';
    todoInput.focus();
  }

  function onDelete(id) {
    todos = todos.filter(t => t.id !== id);
    saveTodos();
    renderList();
    showToast("Tugas berhasil dihapus 🗑️", "success");
  }

  // --- HELPERS ---
  function saveTodos() {
    localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
  }

  function loadTodos() {
    return JSON.parse(localStorage.getItem(TODO_STORAGE_KEY) || '[]');
  }

  function uid() {
    return 't-' + Date.now() + '-' + Math.random().toString(16).slice(2);
  }

  function escapeHtml(str) {
    return str.replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function formatDate(d) {
    const dt = new Date(d);
    return dt.toLocaleDateString('id-ID', { year:'numeric', month:'short', day:'numeric' });
  }

  function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");

    const toast = document.createElement("div");
    toast.className = `
      flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-white animate-fade-in
      ${type === "success" ? "bg-green-600" : "bg-red-600"}
    `;

    toast.innerHTML = `
      <span>${type === "success" ? "✅" : "❌"}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    // Auto remove setelah 3 detik
    setTimeout(() => {
      toast.classList.add("animate-fade-out");
      setTimeout(() => toast.remove(), 500);
    }, 3000);
  }

  // Filter
  function applyFilters(list) {
    const q = filterText.value.trim().toLowerCase();
    const f = filterDate.value;

    return list.filter(item => {
      if (q && !item.text.toLowerCase().includes(q)) return false;
      const d = new Date(item.date);
      if (f === 'today') return d.toDateString() === new Date().toDateString();
      if (f === 'upcoming') return d >= new Date(new Date().setHours(0,0,0,0)+86400000);
      if (f === 'past') return d < new Date(new Date().setHours(0,0,0,0));
      return true;
    });
  }
})();