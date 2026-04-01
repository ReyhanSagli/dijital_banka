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

    // Temsilcinin müşterilerini getir
    const customers = await query(
      `SELECT id FROM users WHERE representative_id = $1 AND role_id = 3`,
      [userId]
    );
    
    const customerIds = customers.rows.map(c => c.id);
    
    let totalBalance = 0;
    let totalIncome = 0;
    let totalExpense = 0;
    
    if (customerIds.length > 0) {
      // Toplam bakiye
      const balanceRes = await query(
        `SELECT SUM(a.balance * c.exchange_rate) as total 
         FROM accounts a
         JOIN currencies c ON a.currency_id = c.id
         WHERE a.customer_id = ANY($1::int[]) AND a.is_active = true`,
        [customerIds]
      );
      totalBalance = parseFloat(balanceRes.rows[0]?.total || 0);
      
      // Toplam gelir (para yatırma ve transfer alma)
      const incomeRes = await query(
        `SELECT SUM(t.amount) as total 
         FROM transactions t
         WHERE t.target_account_id IN (
           SELECT id FROM accounts WHERE customer_id = ANY($1::int[])
         ) AND t.transaction_type IN ('deposit', 'transfer')`,
        [customerIds]
      );
      totalIncome = parseFloat(incomeRes.rows[0]?.total || 0);
      
      // Toplam gider (para çekme ve transfer gönderme)
      const expenseRes = await query(
        `SELECT SUM(t.amount) as total 
         FROM transactions t
         WHERE t.source_account_id IN (
           SELECT id FROM accounts WHERE customer_id = ANY($1::int[])
         ) AND t.transaction_type IN ('withdraw', 'transfer')`,
        [customerIds]
      );
      totalExpense = parseFloat(expenseRes.rows[0]?.total || 0);
    }
    
    // Bekleyen talepler
    const requestsRes = await query(
      `SELECT COUNT(*) as count FROM requests 
       WHERE representative_id = $1 AND status = 'pending'`,
      [userId]
    );
    const pendingRequests = parseInt(requestsRes.rows[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: {
        totalCustomers: customerIds.length,
        totalBalance,
        totalIncome,
        totalExpense,
        pendingRequests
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