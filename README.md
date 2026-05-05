# VaultTrust Bank - Keystroke Dynamics Verification

A secure banking application that verifies user identity through keystroke dynamics — analyzing the unique timing patterns of how a user types their password.

## How It Works

1. User enters their account number and password (`.tie5Roanl`)
2. The frontend captures precise keydown/keyup timestamps using `performance.now()`
3. 31 biometric features are extracted: hold times (H), down-down intervals (DD), and up-down intervals (UD)
4. Features are sent to the Flask backend for prediction
5. A trained Random Forest classifier determines if the typing pattern matches the genuine user or is an imposter

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Lucide React |
| Backend | Flask (Python), Pandas, NumPy, scikit-learn |
| ML | Random Forest classifier (pickled model), Jupyter Notebook |
| Database | Supabase PostgreSQL with RLS |
| Edge Functions | Deno runtime (Supabase) |

## Project Structure

```
src/
  App.tsx                  # Main UI (login, verifying, success, failed views)
  utils/keystroke.ts       # Keystroke feature extraction (ms -> seconds)
backend/
  app.py                   # Flask API server (/api/verify endpoint)
  test.ipynb               # Jupyter notebook for ML prediction
  random_forest_model.pkl  # Trained Random Forest model
  Keystrokes.csv           # Input features (written by Flask)
```

## Setup

### Prerequisites

- Node.js 18+
- Python 3.10+ with pip

### Frontend

```bash
npm install
npm run dev        # Development server
npm run build      # Production build to dist/
```

### Backend

```bash
cd backend
pip install flask flask-cors pandas numpy scikit-learn jupyter
python app.py      # Runs on http://localhost:5000
```

## API

### POST /api/verify

Verifies a user's keystroke pattern against the trained model.

**Request:**
```json
{
  "user": "account_number",
  "features": {
    "H.period": 0.072,
    "DD.period.t": 0.297,
    "UD.period.t": 0.225,
    "...": "..."
  }
}
```

**Response:**
```json
{
  "genuine": true,
  "prediction": "Genuine"
}
```

## Keystroke Features

The password `.tie5Roanl` + Enter produces 31 timing features in seconds:

- **H.\*** — Hold time (how long a key is pressed)
- **DD.\*** — Down-Down time (interval between pressing two keys)
- **UD.\*** — Up-Down time (interval between releasing one key and pressing the next)

Example: `H.period` = time the `.` key is held, `DD.period.t` = time between pressing `.` and pressing `t`.

## Prediction Architecture

The backend uses a dual prediction strategy:

1. **Jupyter Notebook** (primary) — Executes `test.ipynb` via `jupyter nbconvert --execute`
2. **Direct Python** (fallback) — Loads the pickled model and runs prediction inline

This ensures the system remains functional even if Jupyter is unavailable.

## Database

Supabase PostgreSQL stores:

- **keystroke_models** — Pickled ML models (service role only)
- **keystroke_predictions** — Audit trail of all verification attempts
- **keystroke_profiles** — Reference typing profiles per user (for distance-based prediction)

All tables have Row Level Security enabled with restrictive policies.
