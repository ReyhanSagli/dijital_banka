import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await query(
      "SELECT loan_interest_rate, delay_interest_rate FROM system_settings LIMIT 1"
    );
    
    if (res.rows.length === 0) {
      return NextResponse.json({ 
        success: true, 
        settings: { loan_interest_rate: 0, delay_interest_rate: 0 } 
      });
    }

    return NextResponse.json({ success: true, settings: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { loan_interest_rate, delay_interest_rate } = await request.json();
    
    await query(
      "UPDATE system_settings SET loan_interest_rate = $1, delay_interest_rate = $2", 
      [loan_interest_rate, delay_interest_rate]
    );

    return NextResponse.json({ success: true, message: "Faizler güncellendi" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}