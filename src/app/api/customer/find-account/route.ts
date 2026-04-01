import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { accountNumber } = await request.json();

    if (!accountNumber) {
      return NextResponse.json(
        { success: false, message: "Hesap numarası gerekli" },
        { status: 400 }
      );
    }

    console.log("Hesap sorgulanıyor:", accountNumber);

    const account = await query(
      `SELECT id, account_number, currency_id, is_active 
       FROM accounts 
       WHERE account_number = $1`,
      [accountNumber]
    );

    console.log("Sorgu sonucu:", account.rows);

    if (account.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Hesap numarası geçersiz" },
        { status: 404 }
      );
    }

    if (account.rows[0].is_active !== true) {
      return NextResponse.json(
        { success: false, message: "Hesap aktif değil" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      accountId: account.rows[0].id,
      message: "Hesap bulundu"
    });
    
  } catch (error) {
    console.error("Find Account Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}