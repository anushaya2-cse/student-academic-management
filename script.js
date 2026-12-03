const STORAGE_KEY = "student_academic_portal_v1";

const defaultData = {
  tasks: [
    {
      id: "t1",
      title: "Normalization Practice Set (1NF to 4NF)",
      subject: "DBMS",
      type: "Assignment",
      dueDate: "2026-12-06",
      completed: false
    },
    {
      id: "t2",
      title: "Portal Prototype & Report Submission",
      subject: "Software Engineering",
      type: "Project Deadline",
      dueDate: "2026-12-10",
      completed: true
    }
  ],
  exams: [
    {
      id: "e1",
      subject: "Discrete Mathematics",
      date: "2026-12-05",
      time: "09:30",
      room: "Block A - 204"
    },
    {
      id: "e2",
      subject: "Database Management Systems",
      date: "2026-12-08",
      time: "14:00",
      room: "Block B - 102"
    }
  ],
  timetable: [
    {
      id: "tt1",
      day: "Monday",
      slot: "09:00 - 10:00 AM",
      subject: "Discrete Mathematics",
      venue: "Room 204"
    },
    {
      id: "tt2",
      day: "Wednesday",
      slot: "11:00 - 12:30 PM",
      subject: "DBMS Lab",
      venue: "Computing Lab 2"
    }
  ]
};

let state = loadState();
let currentFilter = "all";

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (err) {
    console.error("Failed to read localStorage:", err);
  }
  return structuredClone(defaultData);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("Failed to save localStorage:", err);
  }
}

function getDaysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  const diffMs = target - today;
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function formatReminderBadge(dateStr, isDone) {
  if (isDone) return "";
  const days = getDaysUntil(dateStr);
  if (days < 0) {
    return `<span class="badge badge-warn">Overdue by ${Math.abs(days)}d</span>`;
  }
  if (days === 0) {
    return `<span class="badge badge-warn">Due Today</span>`;
  }
  if (days <= 3) {
    return `<span class="badge badge-warn">Due in ${days}d</span>`;
  }
  return `<span class="badge">In ${days}d</span>`;
}

function renderProgress() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((t) => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  document.getElementById("progressSummary").textContent =
    `${completed} of ${total} assignments and project milestones completed (${pct}%)`;
  document.getElementById("progressBarFill").style.width = `${pct}%`;
}

function renderTasks() {
  const listEl = document.getElementById("taskList");
  const filtered = state.tasks.filter((task) => {
    if (currentFilter === "pending") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `<li class="list-item"><span class="muted">No items in this view.</span></li>`;
    renderProgress();
    return;
  }

  listEl.innerHTML = filtered
    .map(
      (task) => `
      <li class="list-item">
        <div class="item-main">
          <input
            type="checkbox"
            ${task.completed ? "checked" : ""}
            onchange="toggleTask('${task.id}')"
            aria-label="Mark ${escapeHtml(task.title)} complete"
          />
          <div>
            <div class="item-title ${task.completed ? "done" : ""}">${escapeHtml(task.title)}</div>
            <div class="item-meta">
              <span class="badge">${escapeHtml(task.type)}</span>
              ${formatReminderBadge(task.dueDate, task.completed)}
              Subject: <strong>${escapeHtml(task.subject)}</strong> • Due: <strong>${escapeHtml(task.dueDate)}</strong>
            </div>
          </div>
        </div>
        <button type="button" class="btn btn-danger" onclick="deleteTask('${task.id}')">Delete</button>
      </li>
    `
    )
    .join("");

  renderProgress();
}

function renderExams() {
  const examListEl = document.getElementById("examList");
  if (state.exams.length === 0) {
    examListEl.innerHTML = `<li class="list-item"><span class="muted">No exams scheduled yet.</span></li>`;
    return;
  }

  const sorted = [...state.exams].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  examListEl.innerHTML = sorted
    .map(
      (exam) => `
      <li class="list-item">
        <div>
          <div class="item-title">${escapeHtml(exam.subject)}</div>
          <div class="item-meta">
            ${formatReminderBadge(exam.date, false)}
            Date: <strong>${escapeHtml(exam.date)}</strong> • Time: <strong>${escapeHtml(exam.time)}</strong>
            ${exam.room ? `• Venue: <strong>${escapeHtml(exam.room)}</strong>` : ""}
          </div>
        </div>
        <button type="button" class="btn btn-danger" onclick="deleteExam('${exam.id}')">Remove</button>
      </li>
    `
    )
    .join("");
}

function renderTimetable() {
  const tbody = document.getElementById("timetableBody");
  if (state.timetable.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">No timetable entries added yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.timetable
    .map(
      (row) => `
      <tr>
        <td><strong>${escapeHtml(row.day)}</strong></td>
        <td>${escapeHtml(row.slot)}</td>
        <td>${escapeHtml(row.subject)}</td>
        <td>${escapeHtml(row.venue || "-")}</td>
        <td><button type="button" class="btn btn-danger" onclick="deleteTimetable('${row.id}')">Delete</button></td>
      </tr>
    `
    )
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function toggleTask(id) {
  state.tasks = state.tasks.map((t) =>
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  saveState();
  renderTasks();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
  saveState();
  renderTasks();
}

function deleteExam(id) {
  state.exams = state.exams.filter((e) => e.id !== id);
  saveState();
  renderExams();
}

function deleteTimetable(id) {
  state.timetable = state.timetable.filter((row) => row.id !== id);
  saveState();
  renderTimetable();
}

document.getElementById("taskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("taskTitle").value.trim();
  const subject = document.getElementById("taskSubject").value.trim();
  const type = document.getElementById("taskType").value;
  const dueDate = document.getElementById("taskDueDate").value;
  if (!title || !subject || !dueDate) return;

  state.tasks.unshift({
    id: "t_" + Date.now(),
    title,
    subject,
    type,
    dueDate,
    completed: false
  });
  saveState();
  renderTasks();
  e.target.reset();
});

document.getElementById("examForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const subject = document.getElementById("examSubject").value.trim();
  const date = document.getElementById("examDate").value;
  const time = document.getElementById("examTime").value;
  const room = document.getElementById("examRoom").value.trim();
  if (!subject || !date || !time) return;

  state.exams.push({
    id: "e_" + Date.now(),
    subject,
    date,
    time,
    room
  });
  saveState();
  renderExams();
  e.target.reset();
});

document.getElementById("timetableForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const day = document.getElementById("ttDay").value;
  const slot = document.getElementById("ttSlot").value.trim();
  const subject = document.getElementById("ttSubject").value.trim();
  const venue = document.getElementById("ttVenue").value.trim();
  if (!slot || !subject) return;

  state.timetable.push({
    id: "tt_" + Date.now(),
    day,
    slot,
    subject,
    venue
  });
  saveState();
  renderTimetable();
  e.target.reset();
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

document.getElementById("resetDemoBtn").addEventListener("click", () => {
  state = structuredClone(defaultData);
  saveState();
  renderAll();
});

function renderAll() {
  renderTasks();
  renderExams();
  renderTimetable();
}

renderAll();
