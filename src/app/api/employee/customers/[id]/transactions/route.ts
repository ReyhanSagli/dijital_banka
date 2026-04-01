import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const customerId = parseInt(id);
    if (isNaN(customerId)) {
      return NextResponse.json(
        { success: false, message: "Geçersiz müşteri ID" },
        { status: 400 }
      );
    }

    // Müşterinin bu temsilciye ait olduğunu kontrol et
    const check = await query(
      "SELECT id FROM users WHERE id = $1 AND representative_id = $2 AND role_id = 3",
      [customerId, userId]
    );

    if (check.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 403 }
      );
    }

    // Müşterinin hesaplarını bul
    const accounts = await query(
      "SELECT id FROM accounts WHERE customer_id = $1",
      [customerId]
    );

    const accountIds = accounts.rows.map(a => a.id);

    if (accountIds.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    const transactions = await query(
      `SELECT t.id, t.transaction_type, t.amount, t.transaction_date,
              t.source_account_id, t.target_account_id,
              t.source_balance_after, t.target_balance_after,
              CASE 
                WHEN t.transaction_type = 'deposit' THEN 'Para Yatırma'
                WHEN t.transaction_type = 'withdraw' THEN 'Para Çekme'
                WHEN t.transaction_type = 'transfer' AND t.source_account_id = ANY($1::int[]) THEN 'Para Gönderimi'
                WHEN t.transaction_type = 'transfer' AND t.target_account_id = ANY($1::int[]) THEN 'Para Alımı'
                WHEN t.transaction_type = 'loan_disbursement' THEN 'Kredi Çekimi'
                WHEN t.transaction_type = 'loan_payment' THEN 'Kredi Ödemesi'
                WHEN t.transaction_type = 'late_fee' THEN 'Gecikme Faizi'
                ELSE t.transaction_type
              END as display_type,
              CASE 
                WHEN t.source_account_id = ANY($1::int[]) THEN true
                ELSE false
              END as is_sender,
              CASE 
                WHEN c.currency_code = 'TRY' THEN '₺'
                WHEN c.currency_code = 'USD' THEN '$'
                WHEN c.currency_code = 'EUR' THEN '€'
                ELSE '₺'
              END as currency_symbol
       FROM transactions t
       JOIN accounts a ON (t.source_account_id = a.id OR t.target_account_id = a.id)
       JOIN currencies c ON a.currency_id = c.id
       WHERE t.source_account_id = ANY($1::int[]) OR t.target_account_id = ANY($1::int[])
       ORDER BY t.transaction_date DESC
       LIMIT 100`,
      [accountIds]
    );

    const formatted = transactions.rows.map(t => {
      const isSender = t.is_sender;
      const isPositive = (t.transaction_type === 'deposit') || 
                         (t.transaction_type === 'transfer' && !isSender) ||
                         (t.transaction_type === 'loan_disbursement');
      
      return {
        id: t.id,
        transaction_type: t.transaction_type,
        display_type: t.display_type,
        amount: parseFloat(t.amount),
        amount_display: isPositive ? `+ ${t.amount.toLocaleString()}` : `- ${Math.abs(t.amount).toLocaleString()}`,
        is_positive: isPositive,
        transaction_date: t.transaction_date,
        source_balance_after: t.source_balance_after ? parseFloat(t.source_balance_after) : null,
        target_balance_after: t.target_balance_after ? parseFloat(t.target_balance_after) : null,
        currency_symbol: t.currency_symbol
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted
    });
    
  } catch (error) {
    console.error("Customer transactions API hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}