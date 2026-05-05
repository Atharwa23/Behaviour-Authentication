import os
import json
import subprocess
import sys
import pandas as pd
import numpy as np
import pickle
import warnings

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='../dist', static_url_path='')
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_FILE = os.path.join(BASE_DIR, 'Keystrokes.csv')
MODEL_FILE = os.path.join(BASE_DIR, 'random_forest_model.pkl')
NOTEBOOK_FILE = os.path.join(BASE_DIR, 'test.ipynb')
PREDICTION_FILE = os.path.join(BASE_DIR, 'keystroke_predictions.csv')

FEATURE_NAMES = [
    'H.period', 'DD.period.t', 'UD.period.t', 'H.t', 'DD.t.i',
    'UD.t.i', 'H.i', 'DD.i.e', 'UD.i.e', 'H.e', 'DD.e.five',
    'UD.e.five', 'H.five', 'DD.five.Shift.r', 'UD.five.Shift.r',
    'H.Shift.r', 'DD.Shift.r.o', 'UD.Shift.r.o', 'H.o', 'DD.o.a',
    'UD.o.a', 'H.a', 'DD.a.n', 'UD.a.n', 'H.n', 'DD.n.l', 'UD.n.l',
    'H.l', 'DD.l.Return', 'UD.l.Return', 'H.Return'
]

COLUMNS = ['User'] + FEATURE_NAMES


def run_notebook():
    """Execute test.ipynb using jupyter nbconvert and read the prediction output."""
    try:
        result = subprocess.run(
            [sys.executable, '-m', 'jupyter', 'nbconvert',
             '--to', 'notebook', '--execute',
             '--ExecutePreprocessor.timeout=30',
             '--output', 'test_executed.ipynb',
             NOTEBOOK_FILE],
            capture_output=True, text=True, timeout=60,
            cwd=BASE_DIR
        )
        if result.returncode != 0:
            print(f"Notebook execution failed: {result.stderr}")
            return None
    except Exception as e:
        print(f"Notebook execution error: {e}")
        return None

    # Read the prediction output CSV
    if os.path.exists(PREDICTION_FILE):
        try:
            pred_df = pd.read_csv(PREDICTION_FILE)
            if len(pred_df) > 0:
                return str(pred_df.iloc[0]['Prediction']).strip()
        except Exception as e:
            print(f"Error reading prediction file: {e}")
    return None


def run_prediction_direct():
    """Run the prediction logic directly (same as notebook) without needing jupyter."""
    warnings.filterwarnings('ignore')

    if not os.path.exists(MODEL_FILE):
        print(f"Model file not found: {MODEL_FILE}")
        return None

    if not os.path.exists(CSV_FILE):
        print(f"CSV file not found: {CSV_FILE}")
        return None

    try:
        with open(MODEL_FILE, 'rb') as f:
            model = pickle.load(f)
    except Exception as e:
        print(f"Error loading model: {e}")
        return None

    try:
        new_data = pd.read_csv(CSV_FILE, header=0)
    except Exception as e:
        print(f"Error reading CSV: {e}")
        return None

    missing_cols = [col for col in FEATURE_NAMES if col not in new_data.columns]
    if missing_cols:
        print(f"Missing columns: {missing_cols}")
        return 'Imposter'

    new_data_processed = new_data.copy()
    for feature in FEATURE_NAMES:
        new_data_processed[feature] = pd.to_numeric(new_data_processed[feature], errors='coerce')

    good_rows_mask = new_data_processed[FEATURE_NAMES].notna().all(axis=1)

    if good_rows_mask.sum() == 0:
        return 'Imposter'

    X_predict = new_data_processed.loc[good_rows_mask, FEATURE_NAMES]
    try:
        predictions = model.predict(X_predict)
        probabilities = model.predict_proba(X_predict)

        new_data_processed.loc[good_rows_mask, 'Prediction'] = predictions
        new_data_processed.loc[good_rows_mask, 'Probability_Genuine'] = probabilities[:, 0]
        new_data_processed.loc[good_rows_mask, 'Probability_Imposter'] = probabilities[:, 1]
    except Exception as e:
        print(f"Prediction error: {e}")
        return None

    # Save results
    output_df = new_data.copy()
    output_df['Prediction'] = new_data_processed['Prediction']
    output_df['Probability_Genuine'] = new_data_processed['Probability_Genuine']
    output_df['Probability_Imposter'] = new_data_processed['Probability_Imposter']
    output_df.to_csv(PREDICTION_FILE, index=False)

    return str(new_data_processed.iloc[0]['Prediction']).strip()


@app.route('/api/verify', methods=['POST'])
def verify():
    data = request.get_json()
    user = data.get('user', '')
    features = data.get('features', {})

    if not user or not features:
        return jsonify({'error': 'Missing user or features'}), 400

    # Prepare the row data
    row = {'User': user}
    for name in FEATURE_NAMES:
        val = features.get(name)
        if val is None:
            return jsonify({'error': f'Missing feature: {name}'}), 400
        row[name] = float(val)

    # Convert to DataFrame
    df = pd.DataFrame([row], columns=COLUMNS)

    # FORCE precision to 3 decimal places in the CSV output
    # This will turn 0.065 into "0.065" and 66.0 into "66.000"
    df.to_csv(CSV_FILE, index=False, float_format='%.3f')

    # Run your prediction logic
    prediction = run_notebook()
    if prediction is None:
        prediction = run_prediction_direct()

    return jsonify({
        'genuine': str(prediction).strip() == 'Genuine',
        'prediction': prediction
    })


@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')


@app.route('/<path:path>')
def static_files(path):
    return send_from_directory(app.static_folder, path)


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
