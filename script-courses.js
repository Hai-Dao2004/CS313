// DOM Elements
const totalCoursesElement = document.getElementById("total-courses");
const avgSatisfactionElement = document.getElementById("avg-satisfaction");
const satisfactionFillElement = document.getElementById("satisfaction-fill");
const avgSentimentElement = document.getElementById("avg-sentiment");
const sentimentTrendElement = document.getElementById("sentiment-trend");
const avgExScoreElement = document.getElementById("avg-ex-score");
const exScoreTrendElement = document.getElementById("ex-score-trend");
const avgCompletionElement = document.getElementById("avg-completion");
const courseFilter = document.getElementById("course-filter");
const weekFilter = document.getElementById("week-filter");
const genderFilter = document.getElementById("gender-filter");
const rankSchoolFilter = document.getElementById("rank-school-filter");
const applyFiltersButton = document.getElementById("apply-filters");
const courseTableBody = document.getElementById("course-table-body");

// Chart instances
let sentimentChart, exScoreChart, satisfactionByGenderChart, correlationChart;

// Data storage
let studentData = [];
let courseData = new Map();

// API Configuration
const API_URL = "https://docs.google.com/spreadsheets/d/1AkFZSaIEYV2LcNOca4Ac31s51ZLVPdaIbvkAeAHZJZ8/export?format=csv";

// Normalization configuration
const NORMALIZATION_CONFIG = {
  ex_score_max: 100, // Maximum exercise score
  sentiment_score_max: 5, // Maximum sentiment score
};

// Initialize page
function initPage() {
  // Set default values
  totalCoursesElement.textContent = "0 khóa học";
  avgSatisfactionElement.textContent = "0.0";
  satisfactionFillElement.style.width = "0%";
  avgSentimentElement.textContent = "0.0";
  avgExScoreElement.textContent = "0.0";
  avgCompletionElement.textContent = "0%";

  // Create empty charts
  createSentimentChart([]);
  createExScoreChart([]);
  createSatisfactionByGenderChart([]);

  // Populate course filter
  populateCourseFilter();

  // Add event listener for filters
  applyFiltersButton.addEventListener("click", applyFilters);

  // Fetch initial data
  fetchData();
}

// Show loading indicator (reuse from dashboard)
function showLoading() {
  const loadingOverlay = document.createElement("div");
  loadingOverlay.id = "loading-overlay";
  loadingOverlay.style.cssText = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; justify-content: center; align-items: center; color: white;";
  loadingOverlay.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang tải dữ liệu...';
  document.body.appendChild(loadingOverlay);
}

// Hide loading indicator
function hideLoading() {
  const loadingOverlay = document.getElementById("loading-overlay");
  if (loadingOverlay) loadingOverlay.remove();
}

// Show status message
function showStatus(message, isError = false) {
  const statusMessage = document.createElement("div");
  statusMessage.style.cssText = `position: fixed; bottom: 20px; right: 20px; padding: 10px 20px; background: ${isError ? "#ff4d4d" : "#4CAF50"}; color: white; border-radius: 5px; z-index: 1000;`;
  statusMessage.textContent = message;
  document.body.appendChild(statusMessage);
  setTimeout(() => statusMessage.remove(), 5000);
}

// Fetch data from API or localStorage
async function fetchData() {
  showLoading();
  try {
    // Try to get data from localStorage first
    const localData = JSON.parse(localStorage.getItem("csvData") || "[]");
    if (localData.length > 0) {
      parseCSVData(JSON.stringify(localData));
      showStatus("Dữ liệu đã được tải từ localStorage!");
    } else {
      // Fetch from API
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error(`Lỗi API: ${response.status} ${response.statusText}`);
      const csvData = await response.text();
      parseCSVData(csvData);
      showStatus("Dữ liệu đã được cập nhật từ API!");
    }
  } catch (error) {
    console.error("Error fetching data:", error);
    showStatus(`Lỗi khi tải dữ liệu: ${error.message}`, true);
  } finally {
    hideLoading();
  }
}

// Parse CSV data
function parseCSVData(csvData) {
  Papa.parse(csvData, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
    complete: function (results) {
      processCSVResults(results);
    },
    error: function (error) {
      console.error("Error parsing CSV:", error);
      showStatus(`Lỗi khi phân tích CSV: ${error.message}`, true);
    },
  });
}

// Process parsed CSV results
// Process parsed CSV results
function processCSVResults(results) {
  if (!results || !results.data || results.data.length === 0) {
    showStatus("Không có dữ liệu hợp lệ", true);
    return;
  }

  try {
    studentData = results.data
      .filter((student) => student.user_id && student.course_id)
      .map((student) => {
        const gender = String(student.gender || "").trim(); // Đảm bảo gender là chuỗi
        const satisfaction_score = parseFloat(student.satisfaction_score) || 0;

        // Ghi log để debug giá trị gender và satisfaction_score
        if (!["0", "1", "2", ""].includes(gender)) {
          console.warn(`Giá trị gender không hợp lệ: ${gender}`);
        }
        if (isNaN(satisfaction_score)) {
          console.warn(`Giá trị satisfaction_score không hợp lệ: ${student.satisfaction_score}`);
        }

        return {
          ...student,
          ex_score_week1: parseFloat(student.ex_score_week1) || 0,
          ex_score_week2: parseFloat(student.ex_score_week2) || 0,
          ex_score_week3: parseFloat(student.ex_score_week3) || 0,
          ex_score_week4: parseFloat(student.ex_score_week4) || 0,
          avg_sentiment_score_week1: parseFloat(student.avg_sentiment_score_week1) || 0,
          avg_sentiment_score_week2: parseFloat(student.avg_sentiment_score_week2) || 0,
          avg_sentiment_score_week3: parseFloat(student.avg_sentiment_score_week3) || 0,
          avg_sentiment_score_week4: parseFloat(student.avg_sentiment_score_week4) || 0,
          satisfaction_score: satisfaction_score,
          scaled_completion: parseFloat(student.scaled_completion) || 0,
          gender: gender,
          rank_school: String(student.rank_school || "").trim(),
        };
      });

    // Ghi log dữ liệu đã xử lý
    console.log("Dữ liệu học viên sau khi xử lý:", studentData);

    populateCourseFilter();
    applyFilters();
  } catch (error) {
    console.error("Error processing data:", error);
    showStatus(`Lỗi khi xử lý dữ liệu: ${error.message}`, true);
  }
}

// Populate course filter dropdown
function populateCourseFilter() {
  const uniqueCourses = new Set(studentData.map((student) => student.course_id));
  courseFilter.innerHTML = '<option value="">Tất cả khóa học</option>';
  uniqueCourses.forEach((courseId) => {
    const option = document.createElement("option");
    option.value = courseId;
    option.textContent = courseId;
    courseFilter.appendChild(option);
  });
}

// Apply filters and update dashboard
function applyFilters() {
  const selectedCourse = courseFilter.value;
  const selectedWeek = weekFilter.value;
  const selectedGender = genderFilter.value;
  const selectedRank = rankSchoolFilter.value;

  let filteredData = studentData;

  // Apply course filter
  if (selectedCourse) {
    filteredData = filteredData.filter((student) => student.course_id === selectedCourse);
  }

  // Apply gender filter
  if (selectedGender) {
    filteredData = filteredData.filter((student) => String(student.gender) === selectedGender);
  }

  // Apply rank school filter
  if (selectedRank) {
    filteredData = filteredData.filter((student) => String(student.rank_school) === selectedRank);
  }

  // Update dashboard with filtered data
  updateDashboard(filteredData, selectedWeek);
}

// Update dashboard metrics and charts
function updateDashboard(students, selectedWeek) {
  if (!students || students.length === 0) {
    totalCoursesElement.textContent = "0 khóa học";
    avgSatisfactionElement.textContent = "0.0";
    satisfactionFillElement.style.width = "0%";
    avgSentimentElement.textContent = "0.0";
    avgExScoreElement.textContent = "0.0";
    avgCompletionElement.textContent = "0%";
    updateCourseTable([]);
    updateCharts([], selectedWeek);
    return;
  }

  // Calculate metrics
  const uniqueCourses = new Set(students.map((student) => student.course_id));
  const totalCourses = uniqueCourses.size;
  const avgSatisfaction = (students.reduce((sum, s) => sum + (s.satisfaction_score || 0), 0) / students.length).toFixed(2);
  const avgSentiment = (students.reduce((sum, s) => {
    const weekScores = [
      s.avg_sentiment_score_week1,
      s.avg_sentiment_score_week2,
      s.avg_sentiment_score_week3,
      s.avg_sentiment_score_week4,
    ].filter((score) => typeof score === "number" && !isNaN(score));
    return sum + (weekScores.length ? weekScores.reduce((a, b) => a + b, 0) / weekScores.length / NORMALIZATION_CONFIG.sentiment_score_max : 0);
  }, 0) / students.length).toFixed(2);
  const avgExScore = (students.reduce((sum, s) => {
    const weekScores = [
      s.ex_score_week1,
      s.ex_score_week2,
      s.ex_score_week3,
      s.ex_score_week4,
    ].filter((score) => typeof score === "number" && !isNaN(score));
    return sum + (weekScores.length ? weekScores.reduce((a, b) => a + b, 0) / weekScores.length / NORMALIZATION_CONFIG.ex_score_max : 0);
  }, 0) / students.length).toFixed(2);
  const avgCompletion = ((students.reduce((sum, s) => sum + (s.scaled_completion || 0), 0) / students.length) * 100).toFixed(0);

  // Update DOM
  totalCoursesElement.textContent = `${totalCourses} khóa học`;
  avgSatisfactionElement.textContent = avgSatisfaction;
  satisfactionFillElement.style.width = `${avgSatisfaction * 100}%`;
  avgSentimentElement.textContent = avgSentiment;
  avgExScoreElement.textContent = avgExScore;
  avgCompletionElement.textContent = `${avgCompletion}%`;

  // Simulate trends (replace with real data comparison if available)
  sentimentTrendElement.textContent = "+3% so với tuần trước";
  exScoreTrendElement.textContent = "-2% so với tuần trước";

  // Organize data by course
  organizeDataByCourse(students);

  // Update table and charts
  updateCourseTable(students);
  updateCharts(students, selectedWeek);
}

// Organize data by course
function organizeDataByCourse(students) {
  courseData.clear();
  students.forEach((student) => {
    if (!student.course_id) return;
    if (!courseData.has(student.course_id)) {
      courseData.set(student.course_id, {
        id: student.course_id,
        source: student.source || "N/A",
        instructor: student.instructor || "N/A",
        instructor_level: student.instructor_level || "N/A",
        students: [],
        avgSentimentWeek1: 0,
        avgSentimentWeek2: 0,
        avgSentimentWeek3: 0,
        avgSentimentWeek4: 0,
        avgSatisfaction: 0,
      });
    }
    courseData.get(student.course_id).students.push(student);
  });

  courseData.forEach((course) => {
    const totalStudents = course.students.length;
    if (totalStudents === 0) return;
    course.avgSentimentWeek1 = (course.students.reduce((sum, s) => sum + (s.avg_sentiment_score_week1 || 0), 0) / totalStudents / NORMALIZATION_CONFIG.sentiment_score_max).toFixed(2);
    course.avgSentimentWeek2 = (course.students.reduce((sum, s) => sum + (s.avg_sentiment_score_week2 || 0), 0) / totalStudents / NORMALIZATION_CONFIG.sentiment_score_max).toFixed(2);
    course.avgSentimentWeek3 = (course.students.reduce((sum, s) => sum + (s.avg_sentiment_score_week3 || 0), 0) / totalStudents / NORMALIZATION_CONFIG.sentiment_score_max).toFixed(2);
    course.avgSentimentWeek4 = (course.students.reduce((sum, s) => sum + (s.avg_sentiment_score_week4 || 0), 0) / totalStudents / NORMALIZATION_CONFIG.sentiment_score_max).toFixed(2);
    course.avgSatisfaction = (course.students.reduce((sum, s) => sum + (s.satisfaction_score || 0), 0) / totalStudents).toFixed(2);
  });
}

// Update course table
function updateCourseTable(students) {
  courseTableBody.innerHTML = "";
  if (students.length === 0) {
    courseTableBody.innerHTML = '<tr><td colspan="8" class="no-data">Không có dữ liệu</td></tr>';
    return;
  }

  courseData.forEach((course) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${course.id}</td>
      <td>${course.source}</td>
      <td>${course.instructor} (${course.instructor_level})</td>
      <td>${course.avgSentimentWeek1}</td>
      <td>${course.avgSentimentWeek2}</td>
      <td>${course.avgSentimentWeek3}</td>
      <td>${course.avgSentimentWeek4}</td>
      <td>${course.avgSatisfaction}</td>
    `;
    courseTableBody.appendChild(tr);
  });
}

// Create sentiment chart
function createSentimentChart(data) {
  const ctx = document.getElementById("sentiment-chart").getContext("2d");
  sentimentChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4"],
      datasets: [{
        label: "Cảm xúc trung bình",
        data: [0, 0, 0, 0],
        borderColor: "rgba(255, 99, 132, 1)",
        backgroundColor: "rgba(255, 99, 132, 0.1)",
        tension: 0.4,
        fill: true,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 1, title: { display: true, text: "Điểm cảm xúc (0-1)" } },
        x: { title: { display: true, text: "Tuần học" } },
      },
      plugins: { title: { display: true, text: "Xu hướng cảm xúc theo tuần" } },
    },
  });
}

// Create exercise score chart
function createExScoreChart(data) {
  const ctx = document.getElementById("ex-score-chart").getContext("2d");
  exScoreChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4"],
      datasets: [{
        label: "Điểm bài tập trung bình",
        data: [0, 0, 0, 0],
        borderColor: "rgba(54, 162, 235, 1)",
        backgroundColor: "rgba(54, 162, 235, 0.1)",
        tension: 0.4,
        fill: true,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 1, title: { display: true, text: "Điểm bài tập (0-1)" } },
        x: { title: { display: true, text: "Tuần học" } },
      },
      plugins: { title: { display: true, text: "Xu hướng điểm bài tập theo tuần" } },
    },
  });
}

// Create satisfaction by gender chart
// Create satisfaction by gender chart
function createSatisfactionByGenderChart(data) {
  const ctx = document.getElementById("satisfaction-by-gender-chart")?.getContext("2d");
  if (!ctx) {
    console.error("Không tìm thấy canvas với ID satisfaction-by-gender-chart");
    return;
  }

  // Hủy biểu đồ cũ nếu đã tồn tại
  if (satisfactionByGenderChart) {
    satisfactionByGenderChart.destroy();
  }

  satisfactionByGenderChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Nam", "Nữ", "Khác"],
      datasets: [{
        label: "Mức độ hài lòng trung bình",
        data: [0, 0, 0],
        backgroundColor: ["rgba(54, 162, 235, 0.6)", "rgba(255, 99, 132, 0.6)", "rgba(75, 192, 192, 0.6)"],
        borderColor: ["rgba(54, 162, 235, 1)", "rgba(255, 99, 132, 1)", "rgba(75, 192, 192, 1)"],
        borderWidth: 1,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 1, title: { display: true, text: "Mức độ hài lòng (0-1)" } },
        x: { title: { display: true, text: "Giới tính" } },
      },
      plugins: { 
        title: { display: true, text: "Phân phối mức độ hài lòng theo giới tính" },
        legend: { display: false } // Ẩn legend để gọn gàng hơn
      },
    },
  });
}

// Update all charts
function updateCharts(students, selectedWeek) {
  updateSentimentChart(students, selectedWeek);
  updateExScoreChart(students, selectedWeek);
  updateSatisfactionByGenderChart(students);
  updateCorrelationChart(students);
}

// Update sentiment chart
function updateSentimentChart(students, selectedWeek) {
  if (!sentimentChart) return;
  const sentimentScores = [0, 0, 0, 0];
  const weekCounts = [0, 0, 0, 0];
  const fields = ["avg_sentiment_score_week1", "avg_sentiment_score_week2", "avg_sentiment_score_week3", "avg_sentiment_score_week4"];

  students.forEach((student) => {
    fields.forEach((field, i) => {
      const score = student[field];
      if (typeof score === "number" && !isNaN(score) && score > 0) {
        sentimentScores[i] += score / NORMALIZATION_CONFIG.sentiment_score_max;
        weekCounts[i]++;
      }
    });
  });

  const data = selectedWeek ? [sentimentScores[selectedWeek - 1] / (weekCounts[selectedWeek - 1] || 1)] : sentimentScores.map((score, i) => weekCounts[i] > 0 ? score / weekCounts[i] : 0);
  const labels = selectedWeek ? [`Tuần ${selectedWeek}`] : ["Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4"];

  sentimentChart.data.labels = labels;
  sentimentChart.data.datasets[0].data = data;
  sentimentChart.update();
}

// Update exercise score chart
function updateExScoreChart(students, selectedWeek) {
  if (!exScoreChart) return;
  const exScores = [0, 0, 0, 0];
  const weekCounts = [0, 0, 0, 0];
  const fields = ["ex_score_week1", "ex_score_week2", "ex_score_week3", "ex_score_week4"];

  students.forEach((student) => {
    fields.forEach((field, i) => {
      const score = student[field];
      if (typeof score === "number" && !isNaN(score) && score > 0) {
        exScores[i] += score / NORMALIZATION_CONFIG.ex_score_max;
        weekCounts[i]++;
      }
    });
  });

  const data = selectedWeek ? [exScores[selectedWeek - 1] / (weekCounts[selectedWeek - 1] || 1)] : exScores.map((score, i) => weekCounts[i] > 0 ? score / weekCounts[i] : 0);
  const labels = selectedWeek ? [`Tuần ${selectedWeek}`] : ["Tuần 1", "Tuần 2", "Tuần 3", "Tuần 4"];

  exScoreChart.data.labels = labels;
  exScoreChart.data.datasets[0].data = data;
  exScoreChart.update();
}

// Update satisfaction by gender chart
// Update satisfaction by gender chart
function updateSatisfactionByGenderChart(students) {
  if (!satisfactionByGenderChart) {
    console.error("Biểu đồ satisfaction-by-gender-chart không được khởi tạo.");
    return;
  }

  // Khởi tạo các nhóm giới tính
  const genderGroups = {
    "0": { sum: 0, count: 0 }, // Nam
    "1": { sum: 0, count: 0 }, // Nữ
    "2": { sum: 0, count: 0 }, // Khác
  };

  // Ghi log để debug dữ liệu đầu vào
  console.log("Dữ liệu học viên cho biểu đồ giới tính:", students);

  // Tính mức độ hài lòng trung bình theo giới tính
  students.forEach((student) => {
    const gender = String(student.gender);
    const satisfaction = parseFloat(student.satisfaction_score) || 0;

    if (gender in genderGroups && !isNaN(satisfaction)) {
      genderGroups[gender].sum += satisfaction;
      genderGroups[gender].count++;
    } else {
      console.warn(`Dữ liệu không hợp lệ - gender: ${gender}, satisfaction: ${satisfaction}`);
    }
  });

  // Tính giá trị trung bình
  const data = [
    genderGroups["0"].count > 0 ? (genderGroups["0"].sum / genderGroups["0"].count).toFixed(2) : 0,
    genderGroups["1"].count > 0 ? (genderGroups["1"].sum / genderGroups["1"].count).toFixed(2) : 0,
    genderGroups["2"].count > 0 ? (genderGroups["2"].sum / genderGroups["2"].count).toFixed(2) : 0,
  ];

  // Ghi log dữ liệu biểu đồ
  console.log("Dữ liệu biểu đồ satisfaction-by-gender:", data);

  // Cập nhật biểu đồ
  satisfactionByGenderChart.data.datasets[0].data = data;
  satisfactionByGenderChart.update();
}

// Update correlation chart
function updateCorrelationChart(students) {
  if (!correlationChart) return;
  const data = students.map((student) => {
    const avgSentiment = [
      student.avg_sentiment_score_week1,
      student.avg_sentiment_score_week2,
      student.avg_sentiment_score_week3,
      student.avg_sentiment_score_week4,
    ].filter((score) => typeof score === "number" && !isNaN(score)).reduce((sum, score) => sum + score, 0) / NORMALIZATION_CONFIG.sentiment_score_max / 4;
    return { x: avgSentiment, y: student.satisfaction_score || 0 };
  });

  correlationChart.data.datasets[0].data = data;
  correlationChart.update();
}

// Initialize page when loaded
document.addEventListener("DOMContentLoaded", initPage);