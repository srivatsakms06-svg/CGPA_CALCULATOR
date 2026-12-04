const GRADE_SCALES = {
  10: [
    { label: "O / A+ (10)", value: 10 },
    { label: "A (9)", value: 9 },
    { label: "B+ (8)", value: 8 },
    { label: "B (7)", value: 7 },
    { label: "C (6)", value: 6 },
    { label: "D (5)", value: 5 },
    { label: "P (4)", value: 4 },
    { label: "F (0)", value: 0 },
  ],
  4: [
    { label: "A / A+ (4.0)", value: 4.0 },
    { label: "A- (3.7)", value: 3.7 },
    { label: "B+ (3.3)", value: 3.3 },
    { label: "B (3.0)", value: 3.0 },
    { label: "B- (2.7)", value: 2.7 },
    { label: "C+ (2.3)", value: 2.3 },
    { label: "C (2.0)", value: 2.0 },
    { label: "D (1.0)", value: 1.0 },
    { label: "F (0.0)", value: 0.0 },
  ],
};

const QUICK_TARGETS = {
  10: [7.0, 7.5, 8.0, 8.5, 9.0, 9.5],
  4: [2.5, 3.0, 3.25, 3.5, 3.75, 3.9],
};

const STORAGE_KEY = "cgpa_calculator_state_v1";

let state = loadState();

function defaultState() {
  return {
    scale: 10,
    semesters: [
      {
        id: crypto.randomUUID(),
        name: "Semester 1",
        courses: [
          { id: crypto.randomUUID(), name: "Mathematics I", credits: 4, grade: 9 },
          { id: crypto.randomUUID(), name: "Programming", credits: 4, grade: 10 },
          { id: crypto.randomUUID(), name: "Physics", credits: 3, grade: 8 },
        ],
      },
    ],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.semesters)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return defaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

// DOM Elements
const gradeScaleSelect = document.getElementById("gradeScale");
const semestersContainer = document.getElementById("semestersContainer");
const overallCgpaEl = document.getElementById("overallCgpa");
const cgpaProgressEl = document.getElementById("cgpaProgress");
const totalCreditsEl = document.getElementById("totalCredits");
const totalSemestersEl = document.getElementById("totalSemesters");

// Tab Switching
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// Grade Scale Change
gradeScaleSelect.value = String(state.scale);
gradeScaleSelect.addEventListener("change", (e) => {
  const newScale = Number(e.target.value);
  const oldScale = state.scale;
  if (newScale !== oldScale) {
    // Convert existing grades proportionally
    state.semesters.forEach((sem) => {
      sem.courses.forEach((c) => {
        c.grade = Number(((c.grade / oldScale) * newScale).toFixed(2));
      });
    });
    state.scale = newScale;
    saveState();
    renderAllSemesters();
    renderQuickTargets();
    calculateTargetCgpa();
  }
});

// Semester & Course Actions
document.getElementById("addSemesterBtn").addEventListener("click", () => {
  const nextNum = state.semesters.length + 1;
  state.semesters.push({
    id: crypto.randomUUID(),
    name: `Semester ${nextNum}`,
    courses: [
      { id: crypto.randomUUID(), name: "", credits: 3, grade: state.scale === 10 ? 8 : 3.0 },
    ],
  });
  saveState();
  renderAllSemesters();
});

document.getElementById("loadSampleBtn").addEventListener("click", () => {
  const is10 = state.scale === 10;
  state.semesters = [
    {
      id: crypto.randomUUID(),
      name: "Semester 1",
      courses: [
        { id: crypto.randomUUID(), name: "Calculus", credits: 4, grade: is10 ? 9 : 3.7 },
        { id: crypto.randomUUID(), name: "Intro to CS", credits: 4, grade: is10 ? 10 : 4.0 },
        { id: crypto.randomUUID(), name: "English", credits: 3, grade: is10 ? 8 : 3.3 },
      ],
    },
    {
      id: crypto.randomUUID(),
      name: "Semester 2",
      courses: [
        { id: crypto.randomUUID(), name: "Data Structures", credits: 4, grade: is10 ? 9 : 3.7 },
        { id: crypto.randomUUID(), name: "Linear Algebra", credits: 4, grade: is10 ? 8 : 3.0 },
        { id: crypto.randomUUID(), name: "Digital Logic", credits: 3, grade: is10 ? 9 : 3.7 },
      ],
    },
  ];
  saveState();
  renderAllSemesters();
});

document.getElementById("resetAllBtn").addEventListener("click", () => {
  state.semesters = [
    {
      id: crypto.randomUUID(),
      name: "Semester 1",
      courses: [{ id: crypto.randomUUID(), name: "", credits: 3, grade: state.scale === 10 ? 8 : 3.0 }],
    },
  ];
  saveState();
  renderAllSemesters();
});

function computeOverallStats() {
  let totalPoints = 0;
  let totalCredits = 0;

  state.semesters.forEach((sem) => {
    sem.courses.forEach((c) => {
      const cr = Number(c.credits) || 0;
      const gr = Number(c.grade) || 0;
      if (cr > 0) {
        totalPoints += cr * gr;
        totalCredits += cr;
      }
    });
  });

  const cgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
  return { cgpa, totalCredits, semesterCount: state.semesters.length };
}

function computeSemesterSgpa(sem) {
  let pts = 0;
  let crSum = 0;
  sem.courses.forEach((c) => {
    const cr = Number(c.credits) || 0;
    const gr = Number(c.grade) || 0;
    if (cr > 0) {
      pts += cr * gr;
      crSum += cr;
    }
  });
  return { sgpa: crSum > 0 ? pts / crSum : 0, credits: crSum };
}

function renderSummary() {
  const { cgpa, totalCredits, semesterCount } = computeOverallStats();
  overallCgpaEl.textContent = cgpa.toFixed(2);
  totalCreditsEl.textContent = Number.isInteger(totalCredits) ? totalCredits : totalCredits.toFixed(1);
  totalSemestersEl.textContent = semesterCount;
  const pct = Math.min(100, Math.max(0, (cgpa / state.scale) * 100));
  cgpaProgressEl.style.width = `${pct}%`;
}

function renderAllSemesters() {
  semestersContainer.innerHTML = "";
  const scaleOptions = GRADE_SCALES[state.scale];

  state.semesters.forEach((sem, semIdx) => {
    const { sgpa, credits } = computeSemesterSgpa(sem);
    const card = document.createElement("div");
    card.className = "semester-card";

    card.innerHTML = `
      <div class="semester-header">
        <div class="semester-title-group">
          <span class="semester-title">${escapeHtml(sem.name)}</span>
          <span class="sgpa-badge">SGPA: ${sgpa.toFixed(2)} (${credits} cr)</span>
        </div>
        <div class="semester-actions">
          <button class="btn btn-sm btn-danger-outline remove-sem-btn" ${
            state.semesters.length === 1 ? "disabled" : ""
          }>Remove</button>
        </div>
      </div>
      <table class="courses-table">
        <thead>
          <tr>
            <th style="width: 45%">Course Name</th>
            <th style="width: 20%">Credits</th>
            <th style="width: 25%">Grade</th>
            <th style="width: 10%"></th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
      <div class="semester-footer">
        <button class="btn btn-sm btn-secondary add-course-btn">+ Add Course</button>
      </div>
    `;

    const tbody = card.querySelector("tbody");
    sem.courses.forEach((course) => {
      const tr = document.createElement("tr");

      const closestGrade = findClosestGrade(course.grade, scaleOptions);

      tr.innerHTML = `
        <td><input type="text" class="course-name" placeholder="e.g. Data Structures" value="${escapeHtml(
          course.name
        )}" /></td>
        <td><input type="number" class="course-credits" min="0" step="0.5" value="${course.credits}" /></td>
        <td>
          <select class="course-grade">
            ${scaleOptions
              .map(
                (opt) =>
                  `<option value="${opt.value}" ${opt.value === closestGrade ? "selected" : ""}>${opt.label}</option>`
              )
              .join("")}
          </select>
        </td>
        <td><button class="remove-course-btn" title="Remove course">&times;</button></td>
      `;

      tr.querySelector(".course-name").addEventListener("input", (e) => {
        course.name = e.target.value;
        saveState();
      });

      tr.querySelector(".course-credits").addEventListener("input", (e) => {
        course.credits = parseFloat(e.target.value) || 0;
        saveState();
        updateHeaderAndSummary(card, sem);
      });

      tr.querySelector(".course-grade").addEventListener("change", (e) => {
        course.grade = parseFloat(e.target.value) || 0;
        saveState();
        updateHeaderAndSummary(card, sem);
      });

      tr.querySelector(".remove-course-btn").addEventListener("click", () => {
        if (sem.courses.length > 1) {
          sem.courses = sem.courses.filter((c) => c.id !== course.id);
          saveState();
          renderAllSemesters();
        }
      });

      tbody.appendChild(tr);
    });

    card.querySelector(".add-course-btn").addEventListener("click", () => {
      sem.courses.push({
        id: crypto.randomUUID(),
        name: "",
        credits: 3,
        grade: state.scale === 10 ? 8 : 3.0,
      });
      saveState();
      renderAllSemesters();
    });

    card.querySelector(".remove-sem-btn").addEventListener("click", () => {
      if (state.semesters.length > 1) {
        state.semesters.splice(semIdx, 1);
        saveState();
        renderAllSemesters();
      }
    });

    semestersContainer.appendChild(card);
  });

  renderSummary();
}

function updateHeaderAndSummary(card, sem) {
  const { sgpa, credits } = computeSemesterSgpa(sem);
  card.querySelector(".sgpa-badge").textContent = `SGPA: ${sgpa.toFixed(2)} (${credits} cr)`;
  renderSummary();
}

function findClosestGrade(val, options) {
  let best = options[0].value;
  let minDiff = Math.abs(val - best);
  for (const opt of options) {
    const diff = Math.abs(val - opt.value);
    if (diff < minDiff) {
      minDiff = diff;
      best = opt.value;
    }
  }
  return best;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// TAB 2: REQUIRED CGPA PLANNER
const currentCgpaInput = document.getElementById("currentCgpa");
const completedCreditsInput = document.getElementById("completedCredits");
const remainingCreditsInput = document.getElementById("remainingCredits");
const targetCgpaInput = document.getElementById("targetCgpa");
const targetResultBox = document.getElementById("targetResultBox");
const scenarioTableBody = document.getElementById("scenarioTableBody");
const quickTargetBtns = document.getElementById("quickTargetBtns");

document.getElementById("importFromCalcBtn").addEventListener("click", () => {
  const { cgpa, totalCredits } = computeOverallStats();
  currentCgpaInput.value = cgpa.toFixed(2);
  completedCreditsInput.value = totalCredits;
  if (!remainingCreditsInput.value) {
    remainingCreditsInput.value = 40;
  }
  calculateTargetCgpa();
});

[currentCgpaInput, completedCreditsInput, remainingCreditsInput, targetCgpaInput].forEach((input) => {
  input.addEventListener("input", calculateTargetCgpa);
});

function renderQuickTargets() {
  quickTargetBtns.innerHTML = "";
  QUICK_TARGETS[state.scale].forEach((val) => {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.type = "button";
    btn.textContent = val.toFixed(2);
    btn.addEventListener("click", () => {
      targetCgpaInput.value = val.toFixed(2);
      calculateTargetCgpa();
    });
    quickTargetBtns.appendChild(btn);
  });
}

function calculateTargetCgpa() {
  const current = parseFloat(currentCgpaInput.value);
  const completed = parseFloat(completedCreditsInput.value);
  const remaining = parseFloat(remainingCreditsInput.value);
  const target = parseFloat(targetCgpaInput.value);
  const maxScale = state.scale;

  if (isNaN(current) || isNaN(completed) || isNaN(remaining) || remaining <= 0) {
    targetResultBox.className = "result-box empty";
    targetResultBox.innerHTML = `<p class="result-hint">Enter your current CGPA, completed credits, and remaining credits (> 0).</p>`;
    scenarioTableBody.innerHTML = `<tr><td colspan="3" class="muted">Enter credits above to view scenarios</td></tr>`;
    return;
  }

  // Render scenarios table
  const step = maxScale === 10 ? 0.5 : 0.25;
  const start = maxScale === 10 ? 6.0 : 2.5;
  let rowsHtml = "";
  for (let gpa = maxScale; gpa >= start; gpa -= step) {
    const finalCgpa = (current * completed + gpa * remaining) / (completed + remaining);
    const meetsTarget = !isNaN(target) ? (finalCgpa >= target ? "Meets Target" : "Below Target") : "-";
    rowsHtml += `
      <tr>
        <td>${gpa.toFixed(2)}</td>
        <td><strong>${finalCgpa.toFixed(2)}</strong></td>
        <td>${meetsTarget}</td>
      </tr>
    `;
  }
  scenarioTableBody.innerHTML = rowsHtml;

  if (isNaN(target)) {
    targetResultBox.className = "result-box empty";
    targetResultBox.innerHTML = `<p class="result-hint">Enter a Target CGPA to see the required GPA.</p>`;
    return;
  }

  const required = (target * (completed + remaining) - current * completed) / remaining;

  if (required > maxScale) {
    const maxPossible = (current * completed + maxScale * remaining) / (completed + remaining);
    targetResultBox.className = "result-box impossible";
    targetResultBox.innerHTML = `
      <div class="result-big">${required.toFixed(2)} / ${maxScale.toFixed(1)}</div>
      <div class="result-status">Not Achievable</div>
      <p class="result-hint">Even with a perfect ${maxScale.toFixed(1)} in all remaining credits, your maximum possible CGPA is <strong>${maxPossible.toFixed(2)}</strong>.</p>
    `;
  } else if (required <= 0) {
    targetResultBox.className = "result-box achievable";
    targetResultBox.innerHTML = `
      <div class="result-big">0.00</div>
      <div class="result-status">Already Secured!</div>
      <p class="result-hint">Your current standing already guarantees at least ${target.toFixed(2)} CGPA.</p>
    `;
  } else if (required >= maxScale * 0.9) {
    targetResultBox.className = "result-box challenging";
    targetResultBox.innerHTML = `
      <div class="result-big">${required.toFixed(2)}</div>
      <div class="result-status">Challenging, but Possible</div>
      <p class="result-hint">You need an average GPA of <strong>${required.toFixed(2)}</strong> across your remaining ${remaining} credits.</p>
    `;
  } else {
    targetResultBox.className = "result-box achievable";
    targetResultBox.innerHTML = `
      <div class="result-big">${required.toFixed(2)}</div>
      <div class="result-status">Achievable</div>
      <p class="result-hint">You need an average GPA of <strong>${required.toFixed(2)}</strong> across your remaining ${remaining} credits.</p>
    `;
  }
}

// Initial render
renderAllSemesters();
renderQuickTargets();
