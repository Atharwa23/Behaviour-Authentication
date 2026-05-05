/*
  # Keystroke prediction using plpgsql and threshold-based rules

  Since plpython3u is not available on Supabase, we implement
  a lightweight prediction approach:
  
  1. New Tables
    - `keystroke_profiles` - stores reference keystroke profiles per user
      with mean feature vectors for genuine users
    
  2. New Functions
    - `predict_keystroke(feature_values float[], profile_user text)`
      - Computes Manhattan distance between input features and stored profile
      - Returns Genuine if distance below threshold, Imposter otherwise
      - Falls back to Imposter if no profile exists

  3. Security
    - RLS enabled on keystroke_profiles
    - Only service_role can manage profiles
*/

CREATE TABLE IF NOT EXISTS keystroke_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user" text UNIQUE NOT NULL,
  mean_features float[] NOT NULL,
  threshold float NOT NULL DEFAULT 500,
  sample_count int NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE keystroke_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage profiles"
  ON keystroke_profiles FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE OR REPLACE FUNCTION predict_keystroke(
  feature_values float[],
  profile_user text
)
RETURNS TABLE(
  prediction text,
  prob_genuine float,
  prob_imposter float
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_mean_features float[];
  v_threshold float;
  v_distance float;
  v_max_dist float;
  v_similarity float;
BEGIN
  -- Try to load the user's profile
  SELECT mean_features, threshold
  INTO v_mean_features, v_threshold
  FROM keystroke_profiles
  WHERE "user" = profile_user;

  -- If no profile exists, default to imposter
  IF NOT FOUND THEN
    prediction := 'Imposter';
    prob_genuine := 0.0;
    prob_imposter := 1.0;
    RETURN NEXT;
    RETURN;
  END IF;

  -- Compute Manhattan distance between input and profile
  SELECT SUM(ABS(feature_values[i] - v_mean_features[i]))
  INTO v_distance
  FROM generate_series(1, array_length(feature_values, 1)) AS i;

  -- Compute similarity score (0 to 1, where 1 = identical)
  -- Use a soft threshold: similarity = 1 / (1 + distance/threshold)
  v_similarity := 1.0 / (1.0 + v_distance / v_threshold);

  IF v_similarity >= 0.5 THEN
    prediction := 'Genuine';
    prob_genuine := v_similarity;
    prob_imposter := 1.0 - v_similarity;
  ELSE
    prediction := 'Imposter';
    prob_genuine := v_similarity;
    prob_imposter := 1.0 - v_similarity;
  END IF;

  RETURN NEXT;
  RETURN;
END;
$$;
