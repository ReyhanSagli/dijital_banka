import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await query("SELECT id, currency_code, exchange_rate FROM Currencies ORDER BY id ASC");
    return NextResponse.json({ success: true, currencies: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}