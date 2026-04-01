import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    console.log("Customers API - Token:", token);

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

    console.log("Customers API - Temsilci ID:", userId);

    // Temsilcinin müşterilerini getir
    const customers = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.address, u.tc_no,
              COALESCE(SUM(a.balance * c.exchange_rate), 0) as total_balance
       FROM users u
       LEFT JOIN accounts a ON u.id = a.customer_id
       LEFT JOIN currencies c ON a.currency_id = c.id
       WHERE u.representative_id = $1 AND u.role_id = 3
       GROUP BY u.id
       ORDER BY u.first_name`,
      [userId]
    );

    console.log("Customers API - Bulunan müşteri sayısı:", customers.rows.length);

    return NextResponse.json({
      success: true,
      data: customers.rows
    });
    
  } catch (error) {
    console.error("Customers API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}