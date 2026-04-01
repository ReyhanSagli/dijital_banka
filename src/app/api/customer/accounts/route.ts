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

    // Önce accounts tablosundan verileri al
    const accounts = await query(
      `SELECT id, account_number, balance, is_active, created_at, currency_id
       FROM accounts 
       WHERE customer_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );

    // Her bir hesap için currency bilgisini ayrı al
    for (let account of accounts.rows) {
      const currency = await query(
        "SELECT currency_code FROM currencies WHERE id = $1",
        [account.currency_id]
      );
      account.currency_code = currency.rows[0]?.currency_code || "TRY";
    }

    return NextResponse.json({
      success: true,
      data: accounts.rows
    });
    
  } catch (error) {
    console.error("Accounts API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}