import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const settings = await query(
      "SELECT loan_interest_rate, delay_interest_rate FROM system_settings LIMIT 1"
    );
    
    if (settings.rows.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          loan_interest_rate: 1.5,
          delay_interest_rate: 2.5
        }
      });
    }
    
    return NextResponse.json({
      success: true,
      data: {
        loan_interest_rate: parseFloat(settings.rows[0].loan_interest_rate),
        delay_interest_rate: parseFloat(settings.rows[0].delay_interest_rate)
      }
    });
    
  } catch (error) {
    console.error("Settings API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}