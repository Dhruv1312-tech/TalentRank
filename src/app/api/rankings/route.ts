
import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";



export async function GET() {
  try {
    const filePath = path.join(
      process.cwd(),
      "src",
      "data",
      "rankings.json"
    );

    const file = await readFile(filePath, "utf8");
    const rankings = JSON.parse(file);

    return NextResponse.json(rankings);
  } catch (error) {
    console.error("Ranking API error:", error);

    return NextResponse.json(
      { error: "Unable to load candidate rankings." },
      { status: 500 }
    );
  }
}
