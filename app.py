
# Run:  python app.py   then open http://127.0.0.1:5000

import pickle
import time
import pandas as pd
from flask import Flask, request, render_template

import monitoring

app = Flask(__name__)


model = pickle.load(open("model.pkl", "rb"))


monitoring.init_db()


NUMERIC_FEATURES = ["months_as_customer", "policy_deductable", "policy_annual_premium",
                    "umbrella_limit", "capital_gains", "capital_loss",
                    "number_of_vehicles_involved", "bodily_injuries", "witnesses",
                    "vehicle_claim"]
CATEGORICAL_FEATURES = ["policy_state", "policy_csl", "insured_sex",
                        "insured_education_level", "insured_occupation", "insured_hobbies",
                        "incident_type", "collision_type", "incident_severity",
                        "authorities_contacted", "incident_state", "property_damage",
                        "police_report_available"]


STATES = ["AL", "AR", "AZ", "CA", "CO", "CT", "DE", "FL", "GA", "IA", "ID", "IL",
          "IN", "KS", "KY", "LA", "MA", "MD", "ME", "MI", "MN", "MO", "MS", "MT",
          "NC", "ND", "NE", "NH", "NJ", "NM", "NV", "NY", "OH", "OK", "OR", "PA",
          "RI", "SC", "SD", "TN", "TX", "UT", "VA", "VT", "WA", "WI", "WV", "WY"]
OPTIONS = {
    "policy_state": STATES,
    "policy_csl": ["100/300", "250/500", "500/1000"],
    "insured_sex": ["FEMALE", "MALE"],
    "insured_education_level": ["High School", "Associate", "Bachelors", "Masters",
                                "JD", "MD", "PhD"],
    "insured_occupation": ["adm-clerical", "armed-forces", "craft-repair",
                           "exec-managerial", "handlers-cleaners", "machine-op-inspct",
                           "priv-house-serv", "prof-specialty", "protective-serv",
                           "sales", "tech-support", "transport-moving"],
    "insured_hobbies": ["base-jumping", "basketball", "board-games", "bungie-jumping",
                        "camping", "chess", "cross-fit", "golf", "hiking", "kayaking",
                        "movies", "paintball", "polo", "reading", "video-games"],
    "incident_type": ["Single Vehicle Collision", "Multi-vehicle Collision",
                      "Parked Car", "Vehicle Theft"],
    "collision_type": ["Front Collision", "Rear Collision", "Side Collision", "Unknown"],
    "incident_severity": ["Trivial Damage", "Minor Damage", "Major Damage", "Total Loss"],
    "authorities_contacted": ["Police", "Fire", "Other", "None"],
    "incident_state": STATES,
    "property_damage": ["YES", "NO", "UNKNOWN"],
    "police_report_available": ["YES", "NO", "UNKNOWN"],
}
ERROR_MESSAGE = "Please fill every field with a valid value."


@app.route("/")
def home():
  
    return render_template("index.html", options=OPTIONS)


@app.route("/result", methods=["POST"])
def result():
    start = time.perf_counter()  
    
    submitted = {name: request.form.get(name, "")[:100]
                 for name in NUMERIC_FEATURES + CATEGORICAL_FEATURES}

    
    try:
        row = {}
        for name in NUMERIC_FEATURES:
            row[name] = float(request.form[name])     
        for name in CATEGORICAL_FEATURES:
            row[name] = request.form[name]             
    except (KeyError, ValueError):
        monitoring.log_prediction("failed", submitted,
                                  processing_ms=(time.perf_counter() - start) * 1000)
        return render_template("index.html", options=OPTIONS, error=ERROR_MESSAGE)

    try:
        
        input_data = pd.DataFrame([row])

       
        prediction = model.predict(input_data)[0]
        probability = model.predict_proba(input_data)[0][1] * 100
    except Exception as e:
       
        print("Prediction error:", e)
        monitoring.log_prediction("failed", submitted,
                                  processing_ms=(time.perf_counter() - start) * 1000)
        return render_template("index.html", options=OPTIONS, error=ERROR_MESSAGE)

    label = "Fraud" if prediction == 1 else "Not fraud"

   
    monitoring.log_prediction("success", row, prediction=label,
                              probability=round(probability, 1),
                              processing_ms=(time.perf_counter() - start) * 1000)

    return render_template("result.html", prediction=label,
                           probability=round(probability, 1), values=row)


@app.route("/monitoring")
def monitoring_dashboard():
    
    return render_template(
        "monitoring.html",
        stats=monitoring.get_stats(),
        records=monitoring.get_recent(20),
        distribution=monitoring.get_prediction_distribution(),
        fraud_trend=monitoring.get_fraud_trend(),
        insights=monitoring.get_key_insights()
    )


if __name__ == "__main__":
    app.run(debug=True)
