import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const systemDate = cookieStore.get("system_date")?.value || new Date().toISOString();
    
    return NextResponse.json({
      success: true,
      system_date: systemDate
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Tarih alınamadı" },
      { status: 500 }
    );
  }
}