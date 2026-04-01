import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const customerId = parseInt(id);
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, message: "Geçersiz müşteri ID" },
        { status: 400 }
      );
    }

    // Müşterinin bu temsilciye ait olduğunu kontrol et
    const check = await query(
      "SELECT id FROM users WHERE id = $1 AND representative_id = $2 AND role_id = 3",
      [customerId, userId]
    );

    if (check.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 403 }
      );
    }

    // Talepleri getir - type alanı kullan
    const requests = await query(
      `SELECT id, type, amount, term_months, status, created_at, approved_at
       FROM requests 
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [customerId]
    );

    console.log("Müşteri talepleri:", requests.rows);

    return NextResponse.json({
      success: true,
      data: requests.rows
    });
    
  } catch (error) {
    console.error("Customer requests API hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}