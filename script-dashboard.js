// API Configuration
let API_URL =
"https://docs.google.com/spreadsheets/d/1AkFZSaIEYV2LcNOca4Ac31s51ZLVPdaIbvkAeAHZJZ8/export?format=csv";

// Global variables to store charts
let satisfactionFactorsChart = null;
let satisfactionDistributionChart = null;
let weeklyTrendChart = null;

// Global data storage
let dashboardData = [];

// Initialize dashboard
function initDashboard() {
showLoading();
fetchDashboardData();
}

function showLoading() {
const elements = [
  "total-courses",
  "total-students",
  "avg-exercise-score",
  "avg-satisfaction",
];
elements.forEach((id) => {
  document.getElementById(id).innerHTML =
    '<i class="fas fa-spinner fa-spin"></i>';
});
}

// Fetch dashboard data from API
async function fetchDashboardData() {
try {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error(
      `Lỗi API: ${response.status} ${response.statusText}`
    );
  }

  const csvData = await response.text();
  console.log(csvData)

  // Parse CSV data
  Papa.parse(csvData, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
    complete: function (results) {
      dashboardData = results.data;
      console.log("Dữ liệu đã tải:", dashboardData.length, "bản ghi");

      // Process and display data
      updateDashboardMetrics();
      createCharts();
    },
    error: function (error) {
      console.error("Lỗi parse CSV:", error);
      showError("Lỗi xử lý dữ liệu CSV");
    },
  });
} catch (error) {
  console.error("Lỗi fetch dữ liệu:", error);
  showError(`Lỗi tải dữ liệu: ${error.message}`);
}
}

function showError(message) {
const errorDiv = document.createElement("div");
errorDiv.className = "error";
errorDiv.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${message}`;
document.querySelector(".content").prepend(errorDiv);
}

// Update dashboard metrics
function updateDashboardMetrics() {
// Calculate metrics
const totalCourses = new Set(dashboardData.map((d) => d.course_id))
  .size;
const totalStudents = dashboardData.length;

// Calculate average exercise score
const avgExerciseScore = calculateAverageExerciseScore();

// Calculate average satisfaction
const avgSatisfaction =
  dashboardData.reduce(
    (sum, d) => sum + (d.satisfaction_score || 0),
    0
  ) / dashboardData.length;

// Update UI
document.getElementById("total-courses").textContent = totalCourses;
document.getElementById("total-students").textContent =
  totalStudents.toLocaleString();
document.getElementById("avg-exercise-score").textContent =
  avgExerciseScore.toFixed(1);
document.getElementById("avg-satisfaction").textContent =
  (avgSatisfaction * 100).toFixed(1) + "%";

// Update trend indicators (mocked for demo)
document.getElementById("course-trend").textContent =
  "+12% so với tuần trước";
document.getElementById("student-trend").textContent =
  "+8% so với tuần trước";
document.getElementById("ex-score-trend").textContent =
  "+3% so với tuần trước";
document.getElementById("satisfaction-trend").textContent =
  "+5% so với tuần trước";
}

function calculateAverageExerciseScore() {
let totalScore = 0;
let count = 0;

dashboardData.forEach((d) => {
  [
    "ex_score_week1",
    "ex_score_week2",
    "ex_score_week3",
    "ex_score_week4",
  ].forEach((week) => {
    if (d[week] && d[week] > 0) {
      totalScore += d[week];
      count++;
    }
  });
});

return count > 0 ? totalScore / count : 0;
}

// Create all charts
function createCharts() {
createSatisfactionFactorsChart();
createSatisfactionDistributionChart();
createWeeklyTrendChart();
createLowSatisfactionCourses();
}

   // Calculate correlation between a feature and satisfaction score
   function calculateCorrelation(fieldName) {
const validData = dashboardData
  .filter(
    (d) =>
      d[fieldName] != null &&
      d.satisfaction_score != null &&
      !isNaN(d[fieldName]) &&
      !isNaN(d.satisfaction_score)
  )
  .map((d) => ({
    x: d[fieldName],
    y: d.satisfaction_score,
  }));

if (validData.length < 2) return 0;

const rank = (arr) => {
  const sorted = [...arr].sort((a, b) => a - b);
  return arr.map((val) => sorted.indexOf(val) + 1);
};

const xRank = rank(validData.map((d) => d.x));
const yRank = rank(validData.map((d) => d.y));

const n = validData.length;
const dSquaredSum = xRank.reduce((sum, xR, i) => {
  const d = xR - yRank[i];
  return sum + d * d;
}, 0);

return 1 - (6 * dSquaredSum) / (n * (n * n - 1));
}

// Get all possible feature fields and calculate their correlations
function getTopCorrelationFactors() {
// Get all column names from the first data row
if (dashboardData.length === 0) return [];

const sampleRow = dashboardData[0];
const allFields = Object.keys(sampleRow);

// Filter out non-numeric fields and the target variable
const numericFields = allFields.filter((field) => {
  if (
    field === "satisfaction_score" ||
    field === "course_id" ||
    field === "student_id"
  )
    return false;

  // Check if field contains mostly numeric data
  const nonNullValues = dashboardData
    .map((d) => d[field])
    .filter((val) => val != null && val !== "");

  if (nonNullValues.length === 0) return false;

  const numericValues = nonNullValues.filter(
    (val) => !isNaN(parseFloat(val))
  );
  return numericValues.length > nonNullValues.length * 0.8; // At least 80% numeric
});

// Calculate correlations for all numeric fields
const correlations = numericFields.map((field) => ({
  field: field,
  correlation: calculateCorrelation(field),
  displayName: getDisplayName(field),
}));

// Sort by correlation strength and take top 5
correlations.sort((a, b) => b.correlation - a.correlation);
return correlations.slice(0, 5);
}

// Convert field names to display names
function getDisplayName(fieldName) {
const displayNames = {
  scaled_ex_score: "Điểm bài tập",
  scaled_sentiment: "Cảm xúc tích cực",
  scaled_completion: "Tỷ lệ hoàn thành",
  ex_score_week1: "Điểm BT tuần 1",
  ex_score_week2: "Điểm BT tuần 2",
  ex_score_week3: "Điểm BT tuần 3",
  ex_score_week4: "Điểm BT tuần 4",
  avg_sentiment_score_week1: "Cảm xúc tuần 1",
  avg_sentiment_score_week2: "Cảm xúc tuần 2",
  avg_sentiment_score_week3: "Cảm xúc tuần 3",
  avg_sentiment_score_week4: "Cảm xúc tuần 4",
  completion_rate: "Tỷ lệ hoàn thành",
  engagement_score: "Điểm tương tác",
  attendance_rate: "Tỷ lệ tham gia",
};

return (
  displayNames[fieldName] ||
  fieldName.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
);
}

// Create satisfaction factors chart (radar chart)
function createSatisfactionFactorsChart() {
const ctx = document
  .getElementById("satisfaction-factors-chart")
  .getContext("2d");

// Get top 5 correlation factors
const topFactors = getTopCorrelationFactors();

if (topFactors.length === 0) {
  console.warn("Không có dữ liệu để tạo biểu đồ correlation");
  return;
}

const labels = topFactors.map((f) => f.displayName);
const correlationValues = topFactors.map((f) => f.correlation);

if (satisfactionFactorsChart) {
  satisfactionFactorsChart.destroy();
}

satisfactionFactorsChart = new Chart(ctx, {
  type: "radar",
  data: {
    labels: labels,
    datasets: [
      {
        label: "Mức độ tương quan",
        data: correlationValues,
        backgroundColor: "rgba(102, 126, 234, 0.2)",
        borderColor: "rgba(102, 126, 234, 1)",
        borderWidth: 2,
        pointBackgroundColor: "rgba(102, 126, 234, 1)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 5,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "bottom",
        labels: {
          usePointStyle: true,
          padding: 15,
        },
      },
    },
    scales: {
      r: {
        beginAtZero: true,
        max: 1,
        ticks: {
          stepSize: 0.2,
          font: {
            size: 10,
          },
        },
        pointLabels: {
          font: {
            size: 11,
          },
        },
      },
    },
  },
});
}

// Create satisfaction distribution chart (line chart)
function createSatisfactionDistributionChart() {
const ctx = document
  .getElementById("satisfaction-chart")
  .getContext("2d");

// Create satisfaction score points from 0 to 1 with step 0.05
const scorePoints = [];
const counts = [];

for (let score = 0; score <= 1; score += 0.05) {
  scorePoints.push((score * 100).toFixed(0));

  // Count students within ±0.025 of this score
  const count = dashboardData.filter(
    (d) => Math.abs(d.satisfaction_score - score) <= 0.025
  ).length;

  counts.push(count);
}

if (satisfactionDistributionChart) {
  satisfactionDistributionChart.destroy();
}

satisfactionDistributionChart = new Chart(ctx, {
  type: "line",
  data: {
    labels: scorePoints,
    datasets: [
      {
        label: "Số lượng học viên",
        data: counts,
        borderColor: "rgba(52, 152, 219, 1)",
        backgroundColor: "rgba(52, 152, 219, 0.1)",
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "rgba(52, 152, 219, 1)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: {
          usePointStyle: true,
          padding: 15,
        },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Điểm hài lòng (%)",
        },
        grid: {
          color: "rgba(0,0,0,0.1)",
        },
      },
      y: {
        title: {
          display: true,
          text: "Số lượng học viên",
        },
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
        grid: {
          color: "rgba(0,0,0,0.1)",
        },
      },
    },
  },
});
}

// Create weekly trend chart
function createWeeklyTrendChart() {
const ctx = document.getElementById("factors-chart").getContext("2d");

// Calculate weekly averages
const weeks = ["Week 1", "Week 2", "Week 3", "Week 4"];
const sentimentData = [];
const exerciseData = [];

for (let i = 1; i <= 4; i++) {
  const sentimentField = `avg_sentiment_score_week${i}`;
  const exerciseField = `ex_score_week${i}`;

  const validSentiment = dashboardData.filter(
    (d) => d[sentimentField] != null
  );
  const validExercise = dashboardData.filter(
    (d) => d[exerciseField] != null && d[exerciseField] > 0
  );

  const avgSentiment =
    validSentiment.length > 0
      ? validSentiment.reduce((sum, d) => sum + d[sentimentField], 0) /
        validSentiment.length
      : 0;
  const avgExercise =
    validExercise.length > 0
      ? validExercise.reduce((sum, d) => sum + d[exerciseField], 0) /
        validExercise.length
      : 0;

  sentimentData.push((avgSentiment * 100).toFixed(1));
  exerciseData.push(avgExercise.toFixed(1));
}

if (weeklyTrendChart) {
  weeklyTrendChart.destroy();
}

weeklyTrendChart = new Chart(ctx, {
  type: "line",
  data: {
    labels: weeks,
    datasets: [
      {
        label: "Điểm cảm xúc (%)",
        data: sentimentData,
        borderColor: "rgba(102, 126, 234, 1)",
        backgroundColor: "rgba(102, 126, 234, 0.1)",
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "rgba(102, 126, 234, 1)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 5,
      },
      {
        label: "Điểm bài tập",
        data: exerciseData,
        borderColor: "rgba(46, 204, 113, 1)",
        backgroundColor: "rgba(46, 204, 113, 0.1)",
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "rgba(46, 204, 113, 1)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 5,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(0,0,0,0.1)",
        },
      },
      x: {
        grid: {
          color: "rgba(0,0,0,0.1)",
        },
      },
    },
  },
});
}

// Create low satisfaction courses list
function createLowSatisfactionCourses() {
// Group by course and calculate average satisfaction
const courseStats = {};

dashboardData.forEach((d) => {
  if (!courseStats[d.course_id]) {
    courseStats[d.course_id] = {
      scores: [],
      totalStudents: 0,
    };
  }
  courseStats[d.course_id].scores.push(d.satisfaction_score);
  courseStats[d.course_id].totalStudents++;
});

// Calculate averages and sort
const courseList = Object.keys(courseStats).map((courseId) => {
  const stats = courseStats[courseId];
  const avgScore =
    stats.scores.reduce((sum, score) => sum + score, 0) /
    stats.scores.length;
  return {
    id: courseId,
    avgScore: avgScore,
    students: stats.totalStudents,
  };
});

// Sort by lowest satisfaction and take top 5
courseList.sort((a, b) => a.avgScore - b.avgScore);
const top5Low = courseList.slice(0, 5);

// Generate HTML
const container = document.getElementById("low-satisfaction-courses");
container.innerHTML = top5Low
  .map(
    (course) => `
<div class="course-item">
<div>
<div class="course-name">${course.id}</div>
<div style="font-size: 12px; color: #7f8c8d;">${
  course.students
} học viên</div>
</div>
<div class="course-score">${(course.avgScore * 100).toFixed(1)}%</div>
</div>
`
  )
  .join("");
}

// Initialize dashboard when page loads
document.addEventListener("DOMContentLoaded", initDashboard);