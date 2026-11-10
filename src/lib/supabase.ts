import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

const missingVariables = [
  !supabaseUrl && "VITE_SUPABASE_URL",
  !supabaseKey && "VITE_SUPABASE_PUBLISHABLE_KEY",
].filter(Boolean);

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    `Missing required Supabase environment variables: ${missingVariables.join(", ")}. ` +
      "Set them in .env.local (see .env.example) and restart Vite.",
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey);
