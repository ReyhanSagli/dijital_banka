import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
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

    const yearlyStats = await query(`
      SELECT 
        EXTRACT(YEAR FROM t.transaction_date) as year,
        SUM(CASE 
          WHEN t.transaction_type IN ('deposit', 'loan_payment') THEN t.amount * c.exchange_rate
          ELSE 0 
        END) as income,
        SUM(CASE 
          WHEN t.transaction_type IN ('withdraw', 'loan_disbursement') THEN t.amount * c.exchange_rate
          ELSE 0 
        END) as expense
      FROM transactions t
      JOIN accounts a ON t.source_account_id = a.id
      JOIN currencies c ON a.currency_id = c.id
      GROUP BY EXTRACT(YEAR FROM t.transaction_date)
      ORDER BY year ASC
    `);

    const result = yearlyStats.rows.map(row => ({
      label: row.year.toString(),
      income: parseFloat(row.income || 0),
      expense: parseFloat(row.expense || 0)
    }));

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error("Yearly Stats API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}