"""
Sentiment Analysis Microservice
Analyzes text and returns sentiment: positive, negative, or neutral
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from textblob import TextBlob

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:5000"])


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "sentiment-analysis"})


@app.route("/analyze", methods=["POST"])
def analyze_sentiment():
    data = request.get_json()

    if not data or "text" not in data:
        return jsonify({"error": "Missing 'text' field in request body"}), 400

    text = data["text"].strip()
    if not text:
        return jsonify({"sentiment": "neutral", "score": 0.0})

    try:
        blob = TextBlob(text)
        polarity = blob.sentiment.polarity  # Range: -1.0 to 1.0
        subjectivity = blob.sentiment.subjectivity  # Range: 0.0 to 1.0

        if polarity > 0.1:
            sentiment = "positive"
        elif polarity < -0.1:
            sentiment = "negative"
        else:
            sentiment = "neutral"

        return jsonify(
            {
                "sentiment": sentiment,
                "score": round(polarity, 3),
                "subjectivity": round(subjectivity, 3),
            }
        )
    except Exception as e:
        print(f"Analysis error: {e}")
        return jsonify({"sentiment": "neutral", "score": 0.0})


if __name__ == "__main__":
    print("[AI] Sentiment Analysis Service running on http://localhost:8000")
    app.run(host="0.0.0.0", port=8000, debug=True)
