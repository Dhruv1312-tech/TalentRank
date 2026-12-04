import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { extractCandidate, rankCandidates } from "@/lib/talent-ranker";



const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Please select a resume file." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".docx")) {
      return NextResponse.json(
        { error: "Currently only DOCX resumes can be processed." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables are missing.");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const safeName = `uploaded_${randomUUID()}.docx`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Save the resume in private Supabase Storage.
    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(safeName, buffer, {
        contentType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    // Extract the uploaded resume directly from memory.
    const candidate = await extractCandidate(
      buffer,
      `C-UP-${randomUUID().slice(0, 8)}`,
      safeName
    );

    if (candidate.extractionStatus !== "success") {
      return NextResponse.json(
        {
          success: false,
          error: "Resume uploaded, but text extraction failed.",
          candidate,
        },
        { status: 422 }
      );
    }

    // Load existing candidates from Supabase.
    const { data: existingData, error: readError } = await supabase
      .from("talentrank_data")
      .select("data")
      .eq("id", "candidates")
      .single();

    if (readError) throw readError;

    const dataset = existingData.data;

    dataset.candidates.push(candidate);
    dataset.totalFiles += 1;
    dataset.successfullyProcessed += 1;
    dataset.generatedAt = new Date().toISOString();

    // Recalculate rankings.
    const rankings = rankCandidates(dataset);

    // Save updated candidates.
    const { error: candidatesError } = await supabase
      .from("talentrank_data")
      .upsert(
        {
          id: "candidates",
          data: dataset,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (candidatesError) throw candidatesError;

    // Save updated rankings.
    const { error: rankingsError } = await supabase
      .from("talentrank_data")
      .upsert(
        {
          id: "rankings",
          data: rankings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (rankingsError) throw rankingsError;

    return NextResponse.json({
      success: true,
      message: "Resume uploaded, extracted and ranked successfully.",
      candidate,
      totalResumes: dataset.totalFiles,
      successfullyProcessed: dataset.successfullyProcessed,
      failed: dataset.failed,
      rankings,
    });
  } catch (error) {
    console.error("Resume upload error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Resume processing failed.",
      },
      { status: 500 }
    );
  }
}