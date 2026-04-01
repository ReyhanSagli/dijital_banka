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
    const limit = searchParams.get("limit") || "20";

    const transactions = await query(
      `SELECT t.id, t.transaction_type, t.amount, t.source_balance_after, 
              t.target_balance_after, t.transaction_date, t.description,
              u.first_name, u.last_name, u.email,
              a1.account_number as source_account,
              a2.account_number as target_account,
              c1.currency_code as source_currency,
              c2.currency_code as target_currency
       FROM transactions t
       LEFT JOIN users u ON t.created_by = u.id
       LEFT JOIN accounts a1 ON t.source_account_id = a1.id
       LEFT JOIN accounts a2 ON t.target_account_id = a2.id
       LEFT JOIN currencies c1 ON a1.currency_id = c1.id
       LEFT JOIN currencies c2 ON a2.currency_id = c2.id
       WHERE t.transaction_type NOT IN ('late_fee')
       ORDER BY t.transaction_date DESC
       LIMIT $1`,
      [limit]
    );

    const getTypeText = (type: string) => {
      switch (type) {
        case "deposit": return "Para Yatırma";
        case "withdraw": return "Para Çekme";
        case "transfer": return "Para Transferi";
        case "loan_disbursement": return "Kredi Çekimi";
        case "loan_payment": return "Kredi Ödemesi";
        case "salary_payment": return "Maaş Ödemesi";
        default: return type;
      }
    };

    const formatted = transactions.rows.map(t => ({
      id: t.id,
      type: getTypeText(t.transaction_type),
      amount: parseFloat(t.amount),
      balance_after: t.source_balance_after ? parseFloat(t.source_balance_after) : (t.target_balance_after ? parseFloat(t.target_balance_after) : null),
      customer_name: t.first_name ? `${t.first_name} ${t.last_name}` : "Sistem",
      customer_email: t.email || "-",
      source_account: t.source_account,
      target_account: t.target_account,
      source_currency: t.source_currency,
      target_currency: t.target_currency,
      description: t.description,
      date: t.transaction_date
    }));

    return NextResponse.json({
      success: true,
      data: formatted
    });
    
  } catch (error) {
    console.error("Admin Transactions API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}