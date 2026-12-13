
import pickle
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, confusion_matrix, classification_report


df = pd.read_csv("insurance_claimsV2.csv")


df["authorities_contacted"] = df["authorities_contacted"].fillna("None")



print("Shape (rows, columns):", df.shape)
print(df.head())
print("\nMissing values per column:")
print(df.isnull().sum()[df.isnull().sum() > 0])


print("\nTarget distribution (fraud_reported):")
print(df["fraud_reported"].value_counts())



numeric_features = [
    "months_as_customer",
    "policy_deductable",
    "policy_annual_premium",
    "umbrella_limit",
    "capital_gains",
    "capital_loss",
    "number_of_vehicles_involved",
    "bodily_injuries",
    "witnesses",
    "vehicle_claim",
]
categorical_features = [
    "policy_state",
    "policy_csl",
    "insured_sex",
    "insured_education_level",
    "insured_occupation",
    "insured_hobbies",
    "incident_type",
    "collision_type",
    "incident_severity",
    "authorities_contacted",
    "incident_state",
    "property_damage",
    "police_report_available",
]
features = numeric_features + categorical_features

X = df[features]
Y = df["fraud_reported"].map({"N": 0, "Y": 1})   


X_train, X_test, y_train, y_test = train_test_split(
    X, Y, test_size=0.3, random_state=100)
print("\nTraining set:", X_train.shape, " Test set:", X_test.shape)


preprocessing = ColumnTransformer(
    [("categories", OneHotEncoder(handle_unknown="ignore"), categorical_features)],
    remainder="passthrough")

model = Pipeline([
    ("preprocessing", preprocessing),
    ("tree", DecisionTreeClassifier(criterion="gini", random_state=100,
                                    max_depth=5, min_samples_leaf=5)),
])


model.fit(X_train, y_train)


y_pred = model.predict(X_test)
print("\nTrain accuracy: {:.2f}%".format(model.score(X_train, y_train) * 100))
print("Test accuracy : {:.2f}%".format(accuracy_score(y_test, y_pred) * 100))
print("Baseline (always predict 'No fraud'): {:.2f}%".format((y_test == 0).mean() * 100))
print("\nConfusion matrix [[TN, FP], [FN, TP]]:")
print(confusion_matrix(y_test, y_pred))
print("\nClassification report:")
print(classification_report(y_test, y_pred, target_names=["No fraud", "Fraud"], zero_division=0))


with open("model.pkl", "wb") as model_file:
    pickle.dump(model, model_file)
print("Model saved to model.pkl")
