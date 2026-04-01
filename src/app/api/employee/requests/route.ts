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

    console.log("Temsilci ID:", userId);

    const requests = await query(
      `SELECT r.id, r.type, r.amount, r.term_months, r.status, r.created_at,
              u.first_name, u.last_name
       FROM requests r
       JOIN users u ON r.user_id = u.id
       WHERE r.representative_id = $1 AND r.status = 'pending'
       ORDER BY r.created_at DESC`,
      [userId]
    );

    console.log("Bulunan talep sayısı:", requests.rows.length);
    console.log("Talepler:", requests.rows);

    const formatted = requests.rows.map(r => ({
      id: r.id,
      type: r.type,
      customer_name: `${r.first_name} ${r.last_name}`,
      amount: parseFloat(r.amount) || 0,
      term_months: r.term_months,
      status: r.status,
      created_at: r.created_at
    }));

    return NextResponse.json({
      success: true,
      data: formatted
    });
    
  } catch (error) {
    console.error("Requests API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}