// Global variables
let modelResults = null;
let actualVsPredictedChart = null;

// Load model results from JSON file
async function loadModelResults() {
  try {
    const response = await fetch("./model_results.json");
    modelResults = await response.json();

    // Update metrics display
    updateMetricsDisplay();

    // Create actual vs predicted chart
    createActualVsPredictedChart();

    console.log("Model results loaded successfully");
  } catch (error) {
    console.error("Error loading model results:", error);
    // Use default values if file not found
    useDefaultResults();
  }
}

// Use default results for demonstration
function useDefaultResults() {
  modelResults = {
    metrics: {
      rmse: 0.0075,
      mae: 0.0038,
      r2_score: 0.9979,
      mape: 1.68,
    },
    feature_importance: [
      ["scaled_sentiment", 35.2],
      ["scaled_ex_score", 28.1],
      ["scaled_completion", 22.3],
      ["total_teacher_title_level", 14.4],
    ],
    predictions: {
      actual: generateSampleData(100, 0.7, 0.15),
      predicted: generateSampleData(100, 0.7, 0.12),
    },
  };

  updateMetricsDisplay();
  createActualVsPredictedChart();
}

// Generate sample data for demonstration
function generateSampleData(count, mean, std) {
  const data = [];
  for (let i = 0; i < count; i++) {
    // Box-Muller transform for normal distribution
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const value = mean + std * z0;
    data.push(Math.max(0, Math.min(1, value))); // Clamp between 0 and 1
  }
  return data;
}

// Update metrics display
function updateMetricsDisplay() {
  if (!modelResults) return;

  const metrics = modelResults.metrics;

  document.getElementById("rmse-score").textContent = metrics.rmse.toFixed(4);
  document.getElementById("r2-score").textContent = metrics.r2_score.toFixed(4);
  document.getElementById("mae-score").textContent = metrics.mae.toFixed(4);
  document.getElementById("mape-score").textContent =
    metrics.mape.toFixed(2) + "%";
}

// Create actual vs predicted scatter plot
function createActualVsPredictedChart() {
  if (!modelResults) return;

  const ctx = document
    .getElementById("actual-vs-predicted-chart")
    .getContext("2d");

  // Destroy existing chart if it exists
  if (actualVsPredictedChart) {
    actualVsPredictedChart.destroy();
  }

  const actual = modelResults.predictions.actual;
  const predicted = modelResults.predictions.predicted;

  // Create scatter plot data
  const scatterData = actual.map((actualVal, index) => ({
    x: actualVal,
    y: predicted[index],
  }));

  // Perfect prediction line data
  const perfectLine = [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ];

  actualVsPredictedChart = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Dự đoán vs Thực tế",
          data: scatterData,
          backgroundColor: "rgba(54, 162, 235, 0.6)",
          borderColor: "rgba(54, 162, 235, 1)",
          pointRadius: 4,
          pointHoverRadius: 6,
        },
        {
          label: "Đường hoàn hảo",
          data: perfectLine,
          type: "line",
          borderColor: "rgba(255, 99, 132, 1)",
          backgroundColor: "rgba(255, 99, 132, 0.1)",
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
          tension: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: "So sánh Giá trị Thực tế vs Dự đoán",
          font: {
            size: 16,
            weight: "bold",
          },
        },
        legend: {
          display: true,
          position: "top",
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Giá trị Thực tế",
          },
          min: 0,
          max: 1,
        },
        y: {
          title: {
            display: true,
            text: "Giá trị Dự đoán",
          },
          min: 0,
          max: 1,
        },
      },
      interaction: {
        intersect: false,
      },
    },
  });
}

// Handle prediction form submission
function handlePredictionForm() {
  const form = document.getElementById("prediction-form");

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    // Get form data
    const formData = new FormData(form);
    const inputData = {
      gender_user: parseFloat(formData.get("gender")),
      rank_school_user: parseFloat(formData.get("rank-school")) || 500, // Default if empty
      rank_school_course: 3, // Default course rank
      resource_course: parseFloat(formData.get("resource-course")),
      total_teacher_title_level: parseFloat(formData.get("teacher-level")),
      avg_sentiment_score_week1: parseFloat(formData.get("avg-sentiment")),
      avg_sentiment_score_week2: parseFloat(formData.get("avg-sentiment")),
      avg_sentiment_score_week3: parseFloat(formData.get("avg-sentiment")),
      avg_sentiment_score_week4: parseFloat(formData.get("avg-sentiment")),
      ex_score_week1: parseFloat(formData.get("avg-exercise")),
      ex_score_week2: parseFloat(formData.get("avg-exercise")),
      ex_score_week3: parseFloat(formData.get("avg-exercise")),
      ex_score_week4: parseFloat(formData.get("avg-exercise")),
      scaled_completion: parseFloat(formData.get("completion-rate")),
      scaled_sentiment: parseFloat(formData.get("avg-sentiment")),
      scaled_ex_score: parseFloat(formData.get("avg-exercise")),
    };

    // Simple prediction simulation (replace with actual API call)
    const prediction = simulatePrediction(inputData);

    // Display result
    displayPredictionResult(prediction);
  });
}

// Simulate prediction (replace with actual API call to Python backend)
function simulatePrediction(inputData) {
  // Simple weighted calculation based on feature importance
  const weights = {
    scaled_sentiment: 0.35,
    scaled_ex_score: 0.28,
    scaled_completion: 0.22,
    total_teacher_title_level: 0.15,
  };

  // Normalize inputs
  const normalizedSentiment = inputData.scaled_sentiment;
  const normalizedExercise = inputData.scaled_ex_score / 100;
  const normalizedCompletion = inputData.scaled_completion;
  const normalizedTeacher = inputData.total_teacher_title_level / 50;

  // Calculate weighted score
  let prediction =
    normalizedSentiment * weights.scaled_sentiment +
    normalizedExercise * weights.scaled_ex_score +
    normalizedCompletion * weights.scaled_completion +
    normalizedTeacher * weights.total_teacher_title_level;

  // Add some noise and ensure it's between 0 and 1
  prediction += (Math.random() - 0.5) * 0.1;
  prediction = Math.max(0, Math.min(1, prediction));

  return prediction;
}

// Display prediction result
function displayPredictionResult(prediction) {
  const resultDiv = document.getElementById("prediction-result");
  const scoreDiv = document.getElementById("result-score");
  const textDiv = document.getElementById("result-text");

  // Format score
  const scorePercent = (prediction * 100).toFixed(1);
  scoreDiv.textContent = `${scorePercent}%`;

  // Determine satisfaction level and color
  let level, color, message;

  if (prediction >= 0.8) {
    level = "Rất hài lòng";
    color = "#27ae60";
    message = "Học viên có mức độ hài lòng rất cao với khóa học này.";
  } else if (prediction >= 0.6) {
    level = "Hài lòng";
    color = "#f39c12";
    message = "Học viên có mức độ hài lòng tốt, có thể cải thiện thêm.";
  } else if (prediction >= 0.4) {
    level = "Trung bình";
    color = "#e67e22";
    message = "Mức độ hài lòng ở mức trung bình, cần cải thiện.";
  } else {
    level = "Không hài lòng";
    color = "#e74c3c";
    message = "Học viên có mức độ hài lòng thấp, cần chú ý cải thiện.";
  }

  scoreDiv.style.color = color;
  textDiv.innerHTML = `<strong>${level}</strong><br>${message}`;

  // Show result
  resultDiv.style.display = "block";
  resultDiv.scrollIntoView({ behavior: "smooth" });
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", function () {
  // Load model results
  loadModelResults();

  // Setup prediction form
  handlePredictionForm();

  // Add some loading animation
  const predictBtn = document.getElementById("predict-btn");
  const originalText = predictBtn.innerHTML;

  predictBtn.addEventListener("click", function () {
    // --- API Prediction Logic ---
    const predictionForm = document.getElementById("prediction-form");
    const resultScoreDiv = document.getElementById("result-score");
    const resultTextDiv = document.getElementById("result-text");

    predictionForm.addEventListener("submit", async (event) => {
      event.preventDefault(); // Prevent default form submission

      const predictionData = {
        gender_user: parseInt(document.getElementById("gender_user").value),
        rank_school_user: parseInt(
          document.getElementById("rank_school_user").value || 0
        ), // Use 0 if empty
        rank_school_course: parseInt(
          document.getElementById("rank_school_course").value
        ),
        resource_course: parseInt(
          document.getElementById("resource_course").value
        ),
        total_teacher_title_level: parseInt(
          document.getElementById("total_teacher_title_level").value
        ),
        avg_sentiment_score_week1: parseFloat(
          document.getElementById("avg_sentiment_score_week1").value
        ),
        avg_sentiment_score_week2: parseFloat(
          document.getElementById("avg_sentiment_score_week2").value
        ),
        avg_sentiment_score_week3: parseFloat(
          document.getElementById("avg_sentiment_score_week3").value
        ),
        avg_sentiment_score_week4: parseFloat(
          document.getElementById("avg_sentiment_score_week4").value
        ),
        ex_score_week1: parseFloat(
          document.getElementById("ex_score_week1").value
        ),
        ex_score_week2: parseFloat(
          document.getElementById("ex_score_week2").value
        ),
        ex_score_week3: parseFloat(
          document.getElementById("ex_score_week3").value
        ),
        ex_score_week4: parseFloat(
          document.getElementById("ex_score_week4").value
        ),
      };

      console.log("Sending prediction request with data:", predictionData);

      try {
        const response = await fetch("http://127.0.0.1:5000/predict", {
          // Your Flask API endpoint
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(predictionData),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            `HTTP error! status: ${response.status}, message: ${
              errorData.error || response.statusText
            }`
          );
        }

        const result = await response.json();
        const score = result.satisfaction_score;

        resultScoreDiv.textContent = score.toFixed(4);
        if (score >= 0.8) {
          resultTextDiv.textContent = "Mức độ hài lòng rất cao!";
          resultScoreDiv.style.color = "#28a745"; // Green
        } else if (score >= 0.6) {
          resultTextDiv.textContent = "Mức độ hài lòng cao.";
          resultScoreDiv.style.color = "#ffc107"; // Yellow
        } else {
          resultTextDiv.textContent = "Mức độ hài lòng thấp, cần cải thiện.";
          resultScoreDiv.style.color = "#dc3545"; // Red
        }
      } catch (error) {
        console.error("Error during prediction:", error);
        resultScoreDiv.textContent = "Lỗi!";
        resultTextDiv.textContent = `Không thể dự đoán: ${error.message}`;
        resultScoreDiv.style.color = "#dc3545";
      }
    });
  });
});

// Optional: Function to call actual Python API
async function callPredictionAPI(inputData) {
  try {
    const response = await fetch("/api/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(inputData),
    });

    const result = await response.json();
    return result.prediction;
  } catch (error) {
    console.error("Error calling prediction API:", error);
    return simulatePrediction(inputData);
  }
}
