import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Sadece Müşteri Temsilcilerini (role_id = 2) getiriyoruz
    const res = await query(
      "SELECT id, first_name, last_name, email FROM Users WHERE role_id = 2 ORDER BY id DESC"
    );
    return NextResponse.json({ success: true, employees: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}