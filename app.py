from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib  # hoặc pickle để load model

app = Flask(__name__)
CORS(app)  # Cho phép CORS

# Load model đã train
model = joblib.load('./random_forest_model_20250603_001308.joblib')

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        # Xử lý dữ liệu đầu vào
        prediction = model.predict([list(data.values())])
        return jsonify({'satisfaction_score': float(prediction[0])})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)