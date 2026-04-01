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

    console.log("Accounts API - Temsilci ID:", userId, "Müşteri ID:", id);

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

    const accounts = await query(
      `SELECT a.id, a.account_number, a.balance, a.is_active, c.currency_code
       FROM accounts a
       JOIN currencies c ON a.currency_id = c.id
       WHERE a.customer_id = $1
       ORDER BY a.created_at DESC`,
      [customerId]
    );

    console.log("Accounts API - Bulunan hesap sayısı:", accounts.rows.length);

    return NextResponse.json({
      success: true,
      data: accounts.rows
    });
    
  } catch (error) {
    console.error("Customer accounts API hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}