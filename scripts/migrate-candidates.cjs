const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

dotenv.config({ path: path.join(process.cwd(), ".env.local") });

async function migrateCandidates() {
  try {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      throw new Error("Supabase credentials missing.");
    }

    const filePath = path.join(
      process.cwd(),
      "src",
      "data",
      "candidates.json"
    );

    const dataset = JSON.parse(fs.readFileSync(filePath, "utf8"));

    const supabase = createClient(url, key);

    const { error } = await supabase
      .from("talentrank_data")
      .upsert(
        {
          id: "candidates",
          data: dataset,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (error) throw error;

    console.log("Candidates successfully migrated!");
    console.log("Total resumes:", dataset.totalFiles);
    console.log("Successfully processed:", dataset.successfullyProcessed);
    console.log("Failed:", dataset.failed);
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  }
}

migrateCandidates();