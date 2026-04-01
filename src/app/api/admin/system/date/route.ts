import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // system_settings tablosundan system_date'i al
    const res = await query(
      "SELECT system_date FROM system_settings LIMIT 1"
    );
    
    if (res.rows.length === 0) {
      return NextResponse.json({ 
        success: true, 
        system_date: new Date().toISOString() 
      });
    }
    
    return NextResponse.json({ 
      success: true, 
      system_date: res.rows[0].system_date 
    });
  } catch (error: any) {
    console.error("Tarih API hatası:", error);
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}