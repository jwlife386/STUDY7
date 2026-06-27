import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCxyrXjwrb3-BMgibDk-3y5mTAcK64lOpw',
  authDomain: 'study7-955e9.firebaseapp.com',
  projectId: 'study7-955e9',
  storageBucket: 'study7-955e9.firebasestorage.app',
  messagingSenderId: '263572744416',
  appId: '1:263572744416:web:0e4dae619351112c5e0885',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const todosRef = collection(db, 'todos');

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const PRIORITY_LABELS = {
  urgent: '긴급',
  important: '중요',
  normal: '보통',
};

const today = new Date();
today.setHours(0, 0, 0, 0);

let currentYear = today.getFullYear();
let currentMonth = today.getMonth();
let selectedDate = formatDate(today);
let todos = [];

const monthLabel = document.getElementById('monthLabel');
const calendarGrid = document.getElementById('calendarGrid');
const selectedDateLabel = document.getElementById('selectedDateLabel');
const todoForm = document.getElementById('todoForm');
const todoTitle = document.getElementById('todoTitle');
const todoPriority = document.getElementById('todoPriority');
const todoList = document.getElementById('todoList');
const todoEmpty = document.getElementById('todoEmpty');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const currentTimeEl = document.getElementById('currentTime');

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getTodosForDate(dateStr) {
  return todos.filter((t) => t.date === dateStr);
}

function hasTodosOnDate(dateStr) {
  return todos.some((t) => t.date === dateStr);
}

function hasUrgentOnDate(dateStr) {
  return todos.some((t) => t.date === dateStr && t.priority === 'urgent' && !t.completed);
}

function renderCalendar() {
  monthLabel.textContent = `${currentYear}년 ${currentMonth + 1}월`;
  calendarGrid.innerHTML = '';

  const firstDay = new Date(currentYear, currentMonth, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const todayStr = formatDate(today);

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar__day calendar__day--empty';
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatDate(new Date(currentYear, currentMonth, day));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar__day';
    btn.textContent = day;
    btn.dataset.date = dateStr;

    if (dateStr === todayStr) {
      btn.classList.add('calendar__day--today');
    }
    if (dateStr === selectedDate) {
      btn.classList.add('calendar__day--selected');
    }
    if (hasTodosOnDate(dateStr)) {
      btn.classList.add('calendar__day--has-todos');
      const dot = document.createElement('span');
      dot.className = 'calendar__dot';
      btn.appendChild(dot);
      if (hasUrgentOnDate(dateStr)) {
        btn.classList.add('calendar__day--has-urgent');
      }
    }

    btn.addEventListener('click', () => selectDate(dateStr));
    calendarGrid.appendChild(btn);
  }
}

function selectDate(dateStr) {
  selectedDate = dateStr;
  const parsed = parseDate(dateStr);
  currentYear = parsed.getFullYear();
  currentMonth = parsed.getMonth();
  render();
}

function renderSelectedDateLabel() {
  const date = parseDate(selectedDate);
  const weekday = WEEKDAYS[date.getDay()];
  selectedDateLabel.textContent = `${date.getMonth() + 1}월 ${date.getDate()}일 (${weekday})`;
}

function renderTodoList() {
  const dayTodos = getTodosForDate(selectedDate);
  const sorted = [...dayTodos].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return a.createdAt - b.createdAt;
  });

  todoList.innerHTML = '';

  if (sorted.length === 0) {
    todoEmpty.classList.remove('todo-empty--hidden');
    return;
  }

  todoEmpty.classList.add('todo-empty--hidden');

  sorted.forEach((todo) => {
    const li = document.createElement('li');
    li.className = `todo-item todo-item--${todo.priority}`;
    if (todo.completed) li.classList.add('todo-item--completed');

    li.innerHTML = `
      <label class="todo-item__checkbox">
        <input type="checkbox" ${todo.completed ? 'checked' : ''} aria-label="${todo.title} 완료">
        <span class="todo-item__check"></span>
      </label>
      <div class="todo-item__content">
        <div class="todo-item__title">${escapeHtml(todo.title)}</div>
        <span class="todo-item__badge">${PRIORITY_LABELS[todo.priority]}</span>
      </div>
      <button type="button" class="todo-item__delete" aria-label="삭제">&times;</button>
    `;

    const checkbox = li.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    const deleteBtn = li.querySelector('.todo-item__delete');
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

    todoList.appendChild(li);
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function addTodo(title, priority) {
  const id = crypto.randomUUID();
  try {
    await setDoc(doc(db, 'todos', id), {
      date: selectedDate,
      title: title.trim(),
      priority,
      completed: false,
      createdAt: Date.now(),
    });
  } catch (err) {
    console.error('할일 추가 실패:', err);
    alert('할일을 저장하지 못했습니다. 다시 시도해 주세요.');
  }
}

async function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;
  try {
    await updateDoc(doc(db, 'todos', id), { completed: !todo.completed });
  } catch (err) {
    console.error('할일 수정 실패:', err);
    alert('할일 상태를 변경하지 못했습니다. 다시 시도해 주세요.');
  }
}

async function deleteTodo(id) {
  try {
    await deleteDoc(doc(db, 'todos', id));
  } catch (err) {
    console.error('할일 삭제 실패:', err);
    alert('할일을 삭제하지 못했습니다. 다시 시도해 주세요.');
  }
}

function render() {
  renderCalendar();
  renderSelectedDateLabel();
  renderTodoList();
}

function subscribeTodos() {
  onSnapshot(
    todosRef,
    (snapshot) => {
      todos = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      render();
    },
    (err) => {
      console.error('Firestore 연결 실패:', err);
      alert('데이터를 불러오지 못했습니다. Firebase 설정을 확인해 주세요.');
    }
  );
}

prevMonthBtn.addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  renderCalendar();
});

nextMonthBtn.addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  }
  renderCalendar();
});

todoForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = todoTitle.value.trim();
  if (!title) return;
  addTodo(title, todoPriority.value);
  todoTitle.value = '';
  todoTitle.focus();
});

function updateClock() {
  const now = new Date();
  currentTimeEl.textContent = now.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  currentTimeEl.dateTime = now.toISOString();
}

updateClock();
setInterval(updateClock, 1000);
subscribeTodos();
