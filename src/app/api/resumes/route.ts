
import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";



const ROOT = process.cwd();
const RESUME_DIR = path.join(ROOT, "resumes");
const DATA_DIR = path.join(ROOT, "src", "data");

function runScript(script: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [path.join(ROOT, "scripts", script)],
      {
        cwd: ROOT,
        windowsHide: true,
        maxBuffer: 10 * 1024 * 1024,
      },
      (error) => {
        if (error) reject(error);
        else resolve();
      }
    );
  });
}

export async function POST(request: NextRequest) {
  let uploadedPath = "";

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Please select a resume file." },
        { status: 400 }
      );
    }

    const extension = path.extname(file.name).toLowerCase();

    if (extension !== ".docx") {
      return NextResponse.json(
        { error: "Currently only DOCX resumes can be processed. PDF support is coming next." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    await fs.mkdir(RESUME_DIR, { recursive: true });
    await fs.mkdir(DATA_DIR, { recursive: true });

    const safeName = `uploaded_${randomUUID()}.docx`;
    uploadedPath = path.join(RESUME_DIR, safeName);

    const buffer = Buffer.from(await file.arrayBuffer());

    await fs.writeFile(uploadedPath, buffer, { flag: "wx" });

    // Extract all resumes, including the newly uploaded resume.
    await runScript("process-resumes.cjs");

    // Generate updated LCA and UI/UX rankings.
    await runScript("rank-candidates.cjs");

    // Read updated candidate data.
    const candidatesData = JSON.parse(
      await fs.readFile(
        path.join(DATA_DIR, "candidates.json"),
        "utf8"
      )
    );

    const rankingsData = JSON.parse(
      await fs.readFile(
        path.join(DATA_DIR, "rankings.json"),
        "utf8"
      )
    );

    const candidate = candidatesData.candidates.find(
      (item: { sourceFile: string }) =>
        item.sourceFile === safeName
    );

    return NextResponse.json({
      success: true,
      message: "Resume uploaded, extracted and ranked successfully.",
      candidate,
      totalResumes: candidatesData.totalFiles,
      successfullyProcessed:
        candidatesData.successfullyProcessed,
      failed: candidatesData.failed,
      rankings: rankingsData,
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
