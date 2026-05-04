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

    // Toplam bakiye - TL cinsinden (güncel kurlarla)
    const balanceRes = await query(
      `SELECT SUM(a.balance * c.exchange_rate) as total
       FROM accounts a
       JOIN currencies c ON a.currency_id = c.id
       WHERE a.customer_id = $1 AND a.is_active = true`,
      [userId]
    );
    const totalBalance = parseFloat(balanceRes.rows[0]?.total || 0);

    // Aylık ödeme (ödenmemiş kredi taksitleri)
    const monthlyRes = await query(
      `SELECT COALESCE(SUM(li.amount_to_pay), 0) as total 
       FROM loan_installments li
       JOIN loans l ON li.loan_id = l.id
       WHERE l.customer_id = $1 AND li.is_paid = false`,
      [userId]
    );
    const monthlyPayment = parseFloat(monthlyRes.rows[0]?.total || 0);

    return NextResponse.json({
      success: true,
      data: {
        totalBalance,
        monthlyPayment
      }
    });
    
  } catch (error) {
    console.error("Stats API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}