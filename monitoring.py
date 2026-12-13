
import json
import os
import sqlite3
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "monitoring.db")


def init_db():
    """Create the database and the table if they do not exist yet."""
    try:
        with sqlite3.connect(DB_PATH) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS predictions (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp     TEXT,
                    status        TEXT,
                    prediction    TEXT,
                    probability   REAL,
                    processing_ms REAL,
                    inputs        TEXT
                )""")
    except Exception as e:
        print("Monitoring: could not create database:", e)


def log_prediction(status, inputs, prediction=None, probability=None, processing_ms=None):
    """Save one prediction request. Never raises an error."""
    try:
        with sqlite3.connect(DB_PATH) as conn:
            conn.execute(
                "INSERT INTO predictions (timestamp, status, prediction, probability, processing_ms, inputs) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (datetime.now().strftime("%Y-%m-%d %H:%M:%S"), status, prediction,
                 probability, processing_ms, json.dumps(inputs)))
    except Exception as e:
        print("Monitoring: could not save record:", e)


def get_stats():
    """Return the counters shown on the dashboard."""
    stats = {
        "total": 0, "success": 0, "failed": 0,
        "fraud": 0, "not_fraud": 0,
        "fraud_percent": 0.0, "avg_ms": 0.0
    }
    try:
        with sqlite3.connect(DB_PATH) as conn:
            row = conn.execute("""
                SELECT COUNT(*),
                       SUM(status = 'success'),
                       SUM(status = 'failed'),
                       SUM(prediction = 'Fraud'),
                       SUM(prediction = 'Not fraud'),
                       AVG(CASE WHEN status = 'success' THEN processing_ms END)
                FROM predictions""").fetchone()

        stats["total"] = row[0] or 0
        stats["success"] = row[1] or 0
        stats["failed"] = row[2] or 0
        stats["fraud"] = row[3] or 0
        stats["not_fraud"] = row[4] or 0
        stats["avg_ms"] = round(row[5] or 0, 2)

        if stats["success"] > 0:
            stats["fraud_percent"] = round(
                stats["fraud"] / stats["success"] * 100, 1
            )
    except Exception as e:
        print("Monitoring: could not read statistics:", e)

    return stats


def get_recent(limit=20):
    """Return the most recent records (newest first)."""
    try:
        with sqlite3.connect(DB_PATH) as conn:
            conn.row_factory = sqlite3.Row
            rows = conn.execute(
                "SELECT * FROM predictions ORDER BY id DESC LIMIT ?",
                (limit,)
            ).fetchall()

        return [dict(r) for r in rows]
    except Exception as e:
        print("Monitoring: could not read records:", e)
        return []




def get_prediction_distribution():
    """Return real prediction counts for the distribution chart."""
    stats = get_stats()

    return {
        "fraud": stats["fraud"],
        "not_fraud": stats["not_fraud"]
    }


def get_fraud_trend():
    """
    Return daily fraud and not-fraud counts.
    Only successful predictions are included.
    """
    trend = []

    try:
        with sqlite3.connect(DB_PATH) as conn:
            rows = conn.execute("""
                SELECT DATE(timestamp) AS prediction_date,
                       SUM(prediction = 'Fraud') AS fraud,
                       SUM(prediction = 'Not fraud') AS not_fraud
                FROM predictions
                WHERE status = 'success'
                GROUP BY DATE(timestamp)
                ORDER BY prediction_date ASC
            """).fetchall()

        for row in rows:
            trend.append({
                "date": row[0],
                "fraud": row[1] or 0,
                "not_fraud": row[2] or 0
            })

    except Exception as e:
        print("Monitoring: could not read fraud trend:", e)

    return trend


def get_key_insights():
    """Calculate useful insights from actual prediction records."""
    insights = {
        "highest_probability": 0,
        "highest_probability_id": None,
        "high_risk_count": 0
    }

    try:
        with sqlite3.connect(DB_PATH) as conn:
            highest = conn.execute("""
                SELECT id, probability
                FROM predictions
                WHERE status = 'success'
                  AND probability IS NOT NULL
                ORDER BY probability DESC
                LIMIT 1
            """).fetchone()

            high_risk = conn.execute("""
                SELECT COUNT(*)
                FROM predictions
                WHERE status = 'success'
                  AND probability >= 70
            """).fetchone()

        if highest:
            insights["highest_probability_id"] = highest[0]
            insights["highest_probability"] = highest[1]

        insights["high_risk_count"] = high_risk[0] or 0

    except Exception as e:
        print("Monitoring: could not calculate insights:", e)

    return insights
