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

    const { customerId, type, amount } = await request.json();

    // Müşterinin bu temsilciye ait olduğunu kontrol et
    const check = await query(
      "SELECT id FROM users WHERE id = $1 AND representative_id = $2",
      [customerId, userId]
    );

    if (check.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Bu müşteri size ait değil!" },
        { status: 403 }
      );
    }

    // Müşterinin hesabını bul
    const account = await query(
      "SELECT id, balance FROM accounts WHERE user_id = $1 LIMIT 1",
      [customerId]
    );

    if (account.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Müşterinin hesabı yok!" },
        { status: 404 }
      );
    }

    const accountId = account.rows[0].id;
    let currentBalance = parseFloat(account.rows[0].balance);
    let newBalance = currentBalance;

    // İşlem tipine göre bakiye güncelle
    if (type === "deposit") {
      newBalance = currentBalance + amount;
    } else if (type === "withdraw") {
      if (currentBalance < amount) {
        return NextResponse.json(
          { success: false, message: "Yetersiz bakiye!" },
          { status: 400 }
        );
      }
      newBalance = currentBalance - amount;
    } else if (type === "transfer") {
      // Transfer işlemi için ayrı bir endpoint gerekebilir
      return NextResponse.json(
        { success: false, message: "Transfer işlemi için hedef hesap gerekli" },
        { status: 400 }
      );
    }

    // Bakiyeyi güncelle
    await query(
      "UPDATE accounts SET balance = $1 WHERE id = $2",
      [newBalance, accountId]
    );

    // İşlem kaydı oluştur
    await query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, created_by) 
       VALUES ($1, $2, $3, $4, $5)`,
      [accountId, type, amount, newBalance, userId]
    );

    return NextResponse.json({ 
      success: true, 
      message: "İşlem başarılı",
      newBalance 
    });
    
  } catch (error) {
    console.error("Transaction API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}