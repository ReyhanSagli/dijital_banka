import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const logs = await query(
      `SELECT * FROM logs ORDER BY created_at DESC LIMIT 200`
    );

    return NextResponse.json({
      success: true,
      data: logs.rows
    });
    
  } catch (error) {
    console.error("Logs API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}