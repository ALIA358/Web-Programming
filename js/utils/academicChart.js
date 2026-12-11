// Color palette used for doughnut chart segments (cycles if there are more grades than colors)
const DONUT_COLORS = [
  "#0c4a45", // deep teal
  "#e06d53", // coral
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#10b981", // emerald
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#6366f1"  // indigo
];

// Stores the active Chart.js instance so updates reuse it instead of recreating the chart
let gradeChartInstance = null;

// Injects the 2-column layout (chart card on left, summary stat cards on right) if not already present
function ensureAcademicAnalyticsLayout(container) {
  // Avoid rebuilding the DOM structure if the chart canvas already exists
  if (!container || container.querySelector("#gradeChart")) return;

  container.innerHTML = `
    <div class="row g-4">
      <!-- Left column: doughnut chart showing grade distribution -->
      <div class="col-md-5">
        <div class="surface-card h-100">
          <h2 class="h5 fw-bold mb-1">
            <i class="bi bi-pie-chart-fill text-primary me-2" aria-hidden="true"></i>Class Enrollment Breakdown
          </h2>
          <p class="text-muted small mb-3">Distribution of children across grades (1-12 &amp; Pass Out).</p>
          <div style="height: 210px;">
            <canvas id="gradeChart"></canvas>
          </div>
        </div>
      </div>

      <!-- Right column: summary heading and total enrolled / average attendance KPI cards -->
      <div class="col-md-7">
        <div class="surface-card h-100 d-flex flex-column justify-content-between">
          <div>
            <h2 class="h5 fw-bold mb-2">
              <i class="bi bi-journal-check me-2 text-success" aria-hidden="true"></i>Academic Status Summary
            </h2>
            <p class="text-muted small mb-0">
              Tracking student progress, attendance rates, and school institute mappings.
            </p>
          </div>

          <div class="row g-3 mt-2">
            <!-- Total enrolled children counter -->
            <div class="col-sm-6">
              <div class="p-3 rounded-3 border" style="background-color: var(--bg-soft);">
                <span class="text-muted small fw-bold">TOTAL ENROLLED</span>
                <div id="acadTotalEnrolled" class="fs-2 fw-bold text-success mt-1 lh-1">0</div>
                <small class="text-muted">Children in Academic System</small>
              </div>
            </div>

            <!-- Average attendance percentage counter -->
            <div class="col-sm-6">
              <div class="p-3 rounded-3 border" style="background-color: var(--bg-soft);">
                <span class="text-muted small fw-bold">AVG ATTENDANCE</span>
                <div id="acadAvgAttendance" class="fs-2 fw-bold text-primary mt-1 lh-1">0%</div>
                <small class="text-muted">Overall School Attendance</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Aggregates grade counts and average attendance from academic table records
function buildAcademicStats(records = []) {
  const gradeCounts = new Map();
  let attendanceSum = 0;
  let attendanceCount = 0;

  records.forEach((rec) => {
    // Normalize grade label and increment count for that grade
    const grade = (rec.grade || "Grade 1").trim() || "Grade 1";
    gradeCounts.set(grade, (gradeCounts.get(grade) || 0) + 1);

    // Clamp valid attendance percentages between 0 and 100 before averaging
    const att = Number(rec.attendance);
    if (!Number.isNaN(att)) {
      attendanceSum += Math.min(100, Math.max(0, att));
      attendanceCount += 1;
    }
  });

  const labels = Array.from(gradeCounts.keys());
  const values = Array.from(gradeCounts.values());
  const avgAttendance = attendanceCount > 0 ? Math.round(attendanceSum / attendanceCount) : 0;

  return {
    totalEnrolled: records.length,
    avgAttendance,
    labels,
    values
  };
}

// Renders or updates the academic summary cards and doughnut chart inside containerSelector
export function renderAcademicAnalytics(containerSelector, records = []) {
  // Support either a CSS selector string or a direct DOM element reference
  const container =
    typeof containerSelector === "string"
      ? document.querySelector(containerSelector)
      : containerSelector;

  if (!container) return;

  ensureAcademicAnalyticsLayout(container);

  const stats = buildAcademicStats(records);
  const enrolledEl = container.querySelector("#acadTotalEnrolled");
  const avgAttEl = container.querySelector("#acadAvgAttendance");
  const canvas = container.querySelector("#gradeChart");

  // Update summary KPI text values
  if (enrolledEl) enrolledEl.textContent = String(stats.totalEnrolled);
  if (avgAttEl) avgAttEl.textContent = `${stats.avgAttendance}%`;

  // Stop if canvas or Chart.js library is unavailable
  if (!canvas || typeof Chart === "undefined") return;

  // Assign a color to each grade slice, wrapping around DONUT_COLORS if needed
  const colors = stats.labels.map((_, idx) => DONUT_COLORS[idx % DONUT_COLORS.length]);

  // Update existing chart in place if already created
  if (gradeChartInstance) {
    gradeChartInstance.data.labels = stats.labels;
    gradeChartInstance.data.datasets[0].data = stats.values;
    gradeChartInstance.data.datasets[0].backgroundColor = colors;
    gradeChartInstance.update();
    return;
  }

  // Create a new doughnut chart on first render
  gradeChartInstance = new Chart(canvas.getContext("2d"), {
    type: "doughnut",
    data: {
      labels: stats.labels,
      datasets: [
        {
          data: stats.values,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: "#ffffff"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "right"
        }
      }
    }
  });
}