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

    // Kullanıcının tüm işlemlerini getir
    const transactions = await query(
      `SELECT t.id, t.transaction_type, t.amount, t.source_balance_after, 
              t.target_balance_after, t.transaction_date, t.description,
              a1.account_number as source_account,
              a2.account_number as target_account,
              c1.currency_code as source_currency,
              c2.currency_code as target_currency,
              li.principal_paid, li.interest_paid
       FROM transactions t
       LEFT JOIN accounts a1 ON t.source_account_id = a1.id
       LEFT JOIN accounts a2 ON t.target_account_id = a2.id
       LEFT JOIN currencies c1 ON a1.currency_id = c1.id
       LEFT JOIN currencies c2 ON a2.currency_id = c2.id
       LEFT JOIN loan_installments li ON t.description LIKE '%taksit%' AND li.id = (SELECT id FROM loan_installments WHERE loan_id IN (SELECT id FROM loans WHERE customer_id = $1) LIMIT 1)
       WHERE t.created_by = $1
       ORDER BY t.transaction_date DESC
       LIMIT 100`,
      [userId]
    );

    const getTypeText = (type: string) => {
      switch (type) {
        case "deposit": return "Para Yatırma";
        case "withdraw": return "Para Çekme";
        case "transfer": return "Para Transferi";
        case "loan_disbursement": return "Kredi Çekimi";
        case "loan_payment": return "Kredi Ödemesi";
        default: return type;
      }
    };

    const getCurrencySymbol = (code: string) => {
      switch (code) {
        case "TRY": return "₺";
        case "USD": return "$";
        case "EUR": return "€";
        case "GBP": return "£";
        default: return "₺";
      }
    };

    const formatted = transactions.rows.map(t => {
      const isPositive = t.transaction_type === 'deposit' || 
                         t.transaction_type === 'loan_disbursement';
      
      return {
        id: t.id,
        transaction_type: t.transaction_type,
        type_text: getTypeText(t.transaction_type),
        amount: parseFloat(t.amount),
        is_positive: isPositive,
        source_balance_after: t.source_balance_after ? parseFloat(t.source_balance_after) : null,
        target_balance_after: t.target_balance_after ? parseFloat(t.target_balance_after) : null,
        description: t.description,
        transaction_date: t.transaction_date,
        currency_symbol: getCurrencySymbol(t.source_currency || "TRY"),
        principal_paid: t.principal_paid ? parseFloat(t.principal_paid) : null,
        interest_paid: t.interest_paid ? parseFloat(t.interest_paid) : null
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted
    });
    
  } catch (error) {
    console.error("Customer Statements API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}