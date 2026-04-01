import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit") || "50";

    console.log("Deadlock API çağrıldı, limit:", limit);

    // Son transfer işlemlerini getir
    const transactions = await query(
      `SELECT 
        t.id, 
        t.source_account_id, 
        t.target_account_id, 
        t.transaction_type, 
        t.amount, 
        t.transaction_date,
        a1.account_number as source_account,
        a2.account_number as target_account,
        u1.first_name as source_customer,
        u2.first_name as target_customer
       FROM transactions t
       LEFT JOIN accounts a1 ON t.source_account_id = a1.id
       LEFT JOIN accounts a2 ON t.target_account_id = a2.id
       LEFT JOIN users u1 ON a1.customer_id = u1.id
       LEFT JOIN users u2 ON a2.customer_id = u2.id
       WHERE t.transaction_type = 'transfer'
       ORDER BY t.transaction_date DESC
       LIMIT $1`,
      [limit]
    );

    console.log("Bulunan işlem sayısı:", transactions.rows.length);

    // Deadlock analizi
    let deadlocks: any[] = [];
    const rows = transactions.rows;

    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const t1 = rows[i];
        const t2 = rows[j];

        if (
          t1.source_account_id === t2.target_account_id &&
          t1.target_account_id === t2.source_account_id
        ) {
          deadlocks.push({
            transaction1: t1.id,
            transaction2: t2.id,
            account1: t1.source_account,
            account2: t1.target_account,
            amount1: parseFloat(t1.amount),
            amount2: parseFloat(t2.amount),
            date1: t1.transaction_date,
            date2: t2.transaction_date
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      transactions: rows,
      deadlockCount: deadlocks.length,
      deadlocks: deadlocks,
      message: deadlocks.length > 0 ? "⚠️ Deadlock riski tespit edildi!" : "✅ Deadlock riski bulunmuyor."
    });
    
  } catch (error: any) {
    console.error("Deadlock API Hatası:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}