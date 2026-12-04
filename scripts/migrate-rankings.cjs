const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

dotenv.config({ path: path.join(process.cwd(), ".env.local") });

async function migrateRankings() {
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables are missing.");
    }

    const filePath = path.join(
      process.cwd(),
      "src",
      "data",
      "rankings.json"
    );

    const rankings = JSON.parse(fs.readFileSync(filePath, "utf8"));

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase
      .from("talentrank_data")
      .upsert(
        {
          id: "rankings",
          data: rankings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (error) throw error;

    console.log("Rankings successfully migrated to Supabase!");
    console.log("Total resumes:", rankings.totalResumes);
    console.log("Successfully processed:", rankings.successfullyProcessed);
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  }
}

migrateRankings();