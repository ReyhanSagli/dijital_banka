import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const requests = await query(
      `SELECT r.id, r.type, r.amount, r.status, r.created_at,
              u.first_name, u.last_name
       FROM requests r
       JOIN users u ON r.user_id = u.id
       WHERE r.representative_id = $1 AND r.status = 'pending'
       ORDER BY r.created_at DESC`,
      [userId]
    );

    const formatted = requests.rows.map(r => ({
      id: r.id,
      type: r.type,
      customer_name: `${r.first_name} ${r.last_name}`,
      amount: parseFloat(r.amount) || 0,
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