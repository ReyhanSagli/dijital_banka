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

    // SADECE type değişti (request_type yerine type)
    const requests = await query(
      `SELECT id, type, amount, term_months, status, created_at, approved_at
       FROM requests 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );

    return NextResponse.json({
      success: true,
      data: requests.rows
    });
    
  } catch (error) {
    console.error("Customer Requests API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}