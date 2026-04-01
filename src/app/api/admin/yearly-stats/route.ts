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
        EXTRACT(YEAR FROM transaction_date) as year,
        SUM(CASE 
          WHEN transaction_type IN ('deposit', 'loan_disbursement') THEN amount 
          WHEN transaction_type = 'transfer' AND target_account_id IS NOT NULL THEN amount 
          ELSE 0 
        END) as income,
        SUM(CASE 
          WHEN transaction_type IN ('withdraw', 'loan_payment') THEN amount 
          WHEN transaction_type = 'transfer' AND source_account_id IS NOT NULL THEN amount 
          ELSE 0 
        END) as expense
      FROM transactions
      GROUP BY EXTRACT(YEAR FROM transaction_date)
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