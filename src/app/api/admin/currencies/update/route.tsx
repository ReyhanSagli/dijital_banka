import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function PUT(request: Request) {
  try {
    const { id, rate } = await request.json();
    
    await query(
      "UPDATE Currencies SET exchange_rate = $1 WHERE id = $2",
      [rate, id]
    );

    return NextResponse.json({ success: true, message: "Kur güncellendi" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}