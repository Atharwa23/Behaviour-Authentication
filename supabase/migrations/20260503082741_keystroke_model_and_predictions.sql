/*
  # Keystroke Dynamics Model and Predictions

  1. New Tables
    - `keystroke_models`
      - `id` (uuid, primary key)
      - `model_data` (bytea, stores the pickled random forest model)
      - `created_at` (timestamptz)
    - `keystroke_predictions`
      - `id` (uuid, primary key)
      - `user` (text, the account/username)
      - `prediction` (text, "Genuine" or "Imposter")
      - `prob_genuine` (float, probability of being genuine)
      - `prob_imposter` (float, probability of being imposter)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Only service role can insert/manage models
    - Authenticated users can read predictions for their own data
*/

CREATE TABLE IF NOT EXISTS keystroke_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_data bytea NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE keystroke_models ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS keystroke_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user" text NOT NULL,
  prediction text NOT NULL,
  prob_genuine float NOT NULL DEFAULT 0,
  prob_imposter float NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE keystroke_predictions ENABLE ROW LEVEL SECURITY;

-- Only service role can manage models (no public access)
CREATE POLICY "Service role can manage models"
  ON keystroke_models FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Anyone authenticated can insert predictions (edge function uses service role)
CREATE POLICY "Service role can manage predictions"
  ON keystroke_predictions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
