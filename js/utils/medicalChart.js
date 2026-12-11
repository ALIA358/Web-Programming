/**
 * Medical Analytics Chart & Summary Utility (Exported)
 * Renders the 2-column Medical Care Summary layout and dynamically updates
 * the Chart.js condition frequency bar chart + counters from medical rows.
 */

const BAR_COLORS = [
  "#e06d53", // coral
  "#052e2b", // deep teal
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#10b981", // emerald
  "#8b5cf6"  // violet
];

let chartInstance = null;

function ensureMedicalAnalyticsLayout(container) {
  if (!container || container.querySelector("#medicalConditionChart")) return;

  container.innerHTML = `
    <div class="row g-4">
      <div class="col-lg-7">
        <div class="surface-card h-100">
          <div class="d-flex align-items-center gap-2 mb-1">
            <i class="bi bi-bar-chart-fill text-danger fs-5" aria-hidden="true"></i>
            <h2 class="h5 fw-bold mb-0">Yearly Health &amp; Disease Frequency</h2>
          </div>
          <p class="text-muted small mb-3">Live chart showing most reported health issues across children.</p>
          <div style="height: 240px;">
            <canvas id="medicalConditionChart"></canvas>
          </div>
        </div>
      </div>

      <div class="col-lg-5">
        <div
          class="h-100 rounded-4 p-4 d-flex flex-column justify-content-between text-white"
          style="background-color: var(--teal-dark); box-shadow: 0 10px 24px rgba(5, 46, 43, 0.16);"
        >
          <div>
            <span class="badge bg-danger px-3 py-2 rounded-3 fw-semibold mb-3">Health Overview</span>
            <h2 class="h4 fw-bold text-white mb-2">Medical Care Summary</h2>
            <p class="small mb-4" style="color: rgba(255, 255, 255, 0.78);">
              Track routine health checkups, prevailing seasonal illnesses, and recovery statuses.
            </p>
          </div>

          <div class="row g-3">
            <div class="col-6">
              <div
                class="rounded-3 p-3 text-center h-100"
                style="background-color: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12);"
              >
                <div id="medTotalScreened" class="fs-2 fw-bold" style="color: #f59e0b;">0</div>
                <div class="small" style="color: rgba(255, 255, 255, 0.72);">Total Screened</div>
              </div>
            </div>

            <div class="col-6">
              <div
                class="rounded-3 p-3 text-center h-100"
                style="background-color: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12);"
              >
                <div id="medTrackedConditions" class="fs-2 fw-bold" style="color: #10b981;">0</div>
                <div class="small" style="color: rgba(255, 255, 255, 0.72);">Tracked Conditions</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function buildConditionStats(records = []) {
  const counts = new Map();

  records.forEach((rec) => {
    const label = (rec.condition || "Healthy / Routine").trim() || "Healthy / Routine";
    counts.set(label, (counts.get(label) || 0) + 1);
  });

  const labels = Array.from(counts.keys());
  const values = Array.from(counts.values());

  return {
    totalScreened: records.length,
    trackedConditions: labels.length,
    labels,
    values
  };
}

export function renderMedicalAnalytics(containerSelector, records = []) {
  const container =
    typeof containerSelector === "string"
      ? document.querySelector(containerSelector)
      : containerSelector;

  if (!container) return;

  ensureMedicalAnalyticsLayout(container);

  const stats = buildConditionStats(records);
  const screenedEl = container.querySelector("#medTotalScreened");
  const trackedEl = container.querySelector("#medTrackedConditions");
  const canvas = container.querySelector("#medicalConditionChart");

  if (screenedEl) screenedEl.textContent = String(stats.totalScreened);
  if (trackedEl) trackedEl.textContent = String(stats.trackedConditions);

  if (!canvas || typeof Chart === "undefined") return;

  const colors = stats.labels.map((_, idx) => BAR_COLORS[idx % BAR_COLORS.length]);

  if (chartInstance) {
    chartInstance.data.labels = stats.labels;
    chartInstance.data.datasets[0].data = stats.values;
    chartInstance.data.datasets[0].backgroundColor = colors;
    chartInstance.update();
    return;
  }

  chartInstance = new Chart(canvas.getContext("2d"), {
    type: "bar",
    data: {
      labels: stats.labels,
      datasets: [
        {
          label: "Children",
          data: stats.values,
          backgroundColor: colors,
          borderRadius: 6,
          maxBarThickness: 68
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            precision: 0
          },
          grid: {
            color: "rgba(16, 42, 39, 0.08)"
          }
        },
        x: {
          grid: {
            display: false
          },
          ticks: {
            maxRotation: 22,
            minRotation: 0
          }
        }
      }
    }
  });
}