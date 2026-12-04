import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase environment variables are missing.");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data, error } = await supabase
      .from("talentrank_data")
      .select("data")
      .eq("id", "rankings")
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(data.data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Ranking API error:", error);

    return NextResponse.json(
      { error: "Unable to load candidate rankings." },
      { status: 500 }
    );
  }
}