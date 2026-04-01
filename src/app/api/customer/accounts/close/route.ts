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

    const { accountId } = await request.json();

    // Hesap bakiyesini kontrol et
    const accountRes = await query(
      "SELECT balance, customer_id FROM accounts WHERE id = $1",
      [accountId]
    );

    if (accountRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Hesap bulunamadı" },
        { status: 404 }
      );
    }

    if (accountRes.rows[0].customer_id !== parseInt(userId)) {
      return NextResponse.json(
        { success: false, message: "Bu hesap size ait değil" },
        { status: 403 }
      );
    }

    if (parseFloat(accountRes.rows[0].balance) !== 0) {
      return NextResponse.json(
        { success: false, message: "Bakiyesi sıfır olmayan hesap kapatılamaz!" },
        { status: 400 }
      );
    }

    // Kullanıcının temsilcisini bul
    const userRes = await query(
      "SELECT representative_id FROM users WHERE id = $1",
      [userId]
    );
    const representativeId = userRes.rows[0]?.representative_id;

    // Talep oluştur
    await query(
      `INSERT INTO requests (customer_id, representative_id, request_type, status) 
       VALUES ($1, $2, 'account_close', 'pending')`,
      [userId, representativeId]
    );

    return NextResponse.json({
      success: true,
      message: "Hesap kapatma talebiniz iletildi"
    });
  } catch (error) {
    console.error("Account Close API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}