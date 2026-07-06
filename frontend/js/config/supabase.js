const SUPABASE_URL = "https://mmzchwwmjdbxuskijxae.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1temNod3dtamRieHVza2lqeGFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3Mzc3ODYsImV4cCI6MjA5NjMxMzc4Nn0.UEpan4QmPRmttmltwY7CZopRvLseRni6qKk-15CScCo";

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
