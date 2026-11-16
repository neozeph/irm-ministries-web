import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/database.generated";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

const missingVariables = [
  !supabaseUrl && "VITE_SUPABASE_URL",
  !supabaseKey && "VITE_SUPABASE_PUBLISHABLE_KEY",
].filter(Boolean);

let client: SupabaseClient<Database> | undefined;
export function getSupabase(): SupabaseClient<Database> {
  if (!supabaseUrl || !supabaseKey)
    throw new Error(
      "Missing required Supabase environment variables: " +
        missingVariables.join(", ") +
        ". See .env.example and restart Vite.",
    );
  client ??= createClient<Database>(supabaseUrl, supabaseKey);
  return client;
}
