import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const userId = parseInt(token);
    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, message: "Geçersiz oturum" },
        { status: 401 }
      );
    }

    // Sadece aktif kredileri getir
    const loans = await query(
      `SELECT id, total_amount, term_months, interest_rate, loan_status, created_at
       FROM loans 
       WHERE customer_id = $1 AND loan_status = 'active'
       ORDER BY created_at DESC`,
      [userId]
    );

    return NextResponse.json({
      success: true,
      data: loans.rows
    });
    
  } catch (error) {
    console.error("Loans API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}