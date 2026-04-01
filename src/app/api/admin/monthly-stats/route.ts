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

    // Aylık istatistikler - BANKAYA GÖRE
    // Gelir: deposit (para yatırma) + loan_payment (kredi ödemesi)
    // Gider: withdraw (para çekme) + loan_disbursement (kredi çekimi)
    const monthlyStats = await query(`
      SELECT 
        EXTRACT(MONTH FROM transaction_date) as month_num,
        SUM(CASE 
          WHEN transaction_type IN ('deposit', 'loan_payment') THEN amount 
          ELSE 0 
        END) as income,
        SUM(CASE 
          WHEN transaction_type IN ('withdraw', 'loan_disbursement') THEN amount 
          ELSE 0 
        END) as expense
      FROM transactions
      WHERE EXTRACT(YEAR FROM transaction_date) = 2026
      GROUP BY EXTRACT(MONTH FROM transaction_date)
      ORDER BY month_num ASC
    `);

    const months = [
      { num: 1, name: "Oca" }, { num: 2, name: "Şub" }, { num: 3, name: "Mar" },
      { num: 4, name: "Nis" }, { num: 5, name: "May" }, { num: 6, name: "Haz" },
      { num: 7, name: "Tem" }, { num: 8, name: "Ağu" }, { num: 9, name: "Eyl" },
      { num: 10, name: "Eki" }, { num: 11, name: "Kas" }, { num: 12, name: "Ara" }
    ];

    const result = months.map(month => {
      const stats = monthlyStats.rows.find(row => Number(row.month_num) === month.num);
      return {
        label: month.name,
        income: stats ? parseFloat(stats.income || 0) : 0,
        expense: stats ? parseFloat(stats.expense || 0) : 0
      };
    });

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error("Monthly Stats API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}