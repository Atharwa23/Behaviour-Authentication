import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const FEATURE_NAMES = [
  'H.period', 'DD.period.t', 'UD.period.t', 'H.t', 'DD.t.i',
  'UD.t.i', 'H.i', 'DD.i.e', 'UD.i.e', 'H.e', 'DD.e.five',
  'UD.e.five', 'H.five', 'DD.five.Shift.r', 'UD.five.Shift.r',
  'H.Shift.r', 'DD.Shift.r.o', 'UD.Shift.r.o', 'H.o', 'DD.o.a',
  'UD.o.a', 'H.a', 'DD.a.n', 'UD.a.n', 'H.n', 'DD.n.l', 'UD.n.l',
  'H.l', 'DD.l.Return', 'UD.l.Return', 'H.Return'
];

interface FeaturePayload {
  [key: string]: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { user, features, action } = body as { user: string; features: FeaturePayload; action?: string };

    if (!user || !features) {
      return new Response(JSON.stringify({ error: "Missing user or features" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build feature vector in correct order
    const featureVector: number[] = FEATURE_NAMES.map((name) => {
      const val = features[name];
      if (typeof val !== "number" || isNaN(val)) return -1;
      return val;
    });

    // Check for missing features
    const hasMissing = featureVector.some((v) => v === -1);
    if (hasMissing) {
      const result = { genuine: false, prediction: "Imposter", prob_genuine: 0, prob_imposter: 1 };
      await supabase.from("keystroke_predictions").insert({
        user,
        prediction: result.prediction,
        prob_genuine: result.prob_genuine,
        prob_imposter: result.prob_imposter,
      });
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // If action is "register", store/update the user's profile
    if (action === "register") {
      const { error: upsertError } = await supabase
        .from("keystroke_profiles")
        .upsert({
          user,
          mean_features: featureVector,
          sample_count: 1,
          threshold: 500,
        }, { onConflict: "user" });

      if (upsertError) {
        console.error("Profile upsert error:", upsertError);
      }

      return new Response(JSON.stringify({ registered: true, user }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Run prediction using the plpgsql function
    const { data: predData, error: predError } = await supabase.rpc("predict_keystroke", {
      feature_values: featureVector,
      profile_user: user,
    });

    let prediction = "Imposter";
    let probGenuine = 0;
    let probImposter = 1;
    let genuine = false;

    if (!predError && predData) {
      // predData is an array of rows from the function
      const row = Array.isArray(predData) ? predData[0] : predData;
      prediction = row?.prediction || "Imposter";
      probGenuine = row?.prob_genuine || 0;
      probImposter = row?.prob_imposter || 1;
      genuine = prediction === "Genuine";
    } else if (predError) {
      console.error("Prediction error:", predError);
    }

    // Store prediction
    await supabase.from("keystroke_predictions").insert({
      user,
      prediction,
      prob_genuine: probGenuine,
      prob_imposter: probImposter,
    });

    return new Response(
      JSON.stringify({ genuine, prediction, prob_genuine: probGenuine, prob_imposter: probImposter }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error", genuine: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
