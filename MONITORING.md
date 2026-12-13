# Model Monitoring – Lab 5 (Insurance Fraud Prediction)

## What monitoring means in this project
Chapter 6 says deployment is not the end: a deployed model must be watched to make
sure it keeps working (response time, availability, input data quality, and
accuracy *when real outcomes become available*).

In this project, monitoring means **recording every prediction request** made
through the web form and showing simple statistics on a dashboard. It tells us
*how the application is used and what the model predicts*. It does **not** tell
us whether the predictions are correct.

## What is monitored
For every request sent to `/result`:

| Field | Meaning |
|---|---|
| `timestamp` | Date and time of the request |
| `status` | `success` or `failed` (invalid or missing input, or unexpected error) |
| `prediction` | `Fraud` or `Not fraud` (empty when failed) |
| `probability` | Fraud probability given by the model, in % (empty when failed) |
| `processing_ms` | Time taken to process the request, in milliseconds |
| `inputs` | The 23 claim features entered in the form (raw text for failed requests) |

The dashboard shows: total requests, successful predictions, fraud and not-fraud
predictions, failed requests, fraud percentage (= fraud / successful predictions),
average processing time, and the last 20 records.

## How records are stored
- SQLite database file **`monitoring.db`** in the `Lab5_Flask` folder, separate
  from `model.pkl` and the CSV dataset.
- It uses Python's built-in `sqlite3` module (no extra library).
- The database and its `predictions` table are **created automatically** when
  `app.py` starts.
- All the code is in `monitoring.py`. Every function catches its own errors, so if
  the database cannot be written, the prediction still works and the error is only
  printed in the terminal.
- Only the 23 claim features are stored. No names, IP addresses or other personal
  data are collected. Each text value is cut to 100 characters.

## How to access the dashboard
1. `python app.py`
2. Open **http://127.0.0.1:5000/monitoring**
   (or click "Monitoring dashboard" under the form).

To start again with empty statistics, stop the app and delete `monitoring.db`.

## Current limitations
- **No accuracy monitoring:** we do not know the real outcome (fraud or not) of
  claims entered in the form, so we cannot measure if the model is right.
- **No drift detection:** we do not compare new inputs with the training data.
- Processing time covers reading the form and running the model only, not the whole
  HTTP request.
- The dashboard has no login, so anyone who can open the app can see it.
- SQLite is fine for a single local user, not for a large production system.
- The database grows without limit; there is no automatic cleanup.
