import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const { currency } = await request.json();

    // Currency ID'sini bul
    const currencyRes = await query(
      "SELECT id FROM currencies WHERE currency_code = $1",
      [currency]
    );

    if (currencyRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Geçersiz para birimi" },
        { status: 400 }
      );
    }

    const currencyId = currencyRes.rows[0].id;

    // Hesabı oluştur ve hesap numarası ata
    const result = await query(
      `INSERT INTO accounts (customer_id, currency_id, balance, is_active, created_at) 
       VALUES ($1, $2, 0, true, NOW()) 
       RETURNING id`,
      [userId, currencyId]
    );

    const newAccountId = result.rows[0].id;
    
    // Hesap numarası oluştur (TR + 16 haneli benzersiz numara)
    const accountNumber = "TR" + newAccountId.toString().padStart(16, '0');
    
    await query(
      "UPDATE accounts SET account_number = $1 WHERE id = $2",
      [accountNumber, newAccountId]
    );

    return NextResponse.json({
      success: true,
      message: `${currency} hesabınız başarıyla açıldı! Hesap No: ${accountNumber}`
    });
    
  } catch (error: any) {
    console.error("Hesap Açma Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Hesap açılırken hata oluştu: " + error.message },
      { status: 500 }
    );
  }
}