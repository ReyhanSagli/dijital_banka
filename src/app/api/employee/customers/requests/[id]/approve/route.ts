import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

// Faiz oranı (müdür tarafından belirlenecek)
const DEFAULT_INTEREST_RATE = 1.5; // %1.5 aylık faiz

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "2") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const requestId = parseInt(id);

    // Talebi getir - user_id kullan
    const requestRes = await query(
      "SELECT * FROM requests WHERE id = $1 AND status = 'pending'",
      [requestId]
    );

    if (requestRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Talep bulunamadı veya zaten işleme alınmış" },
        { status: 404 }
      );
    }

    const loanRequest = requestRes.rows[0];
    const customerId = loanRequest.user_id; // user_id olarak geliyor
    const amount = parseFloat(loanRequest.amount);
    const termMonths = loanRequest.term_months;

    // Aylık ödeme hesaplama (basit faiz)
    const monthlyInterestRate = DEFAULT_INTEREST_RATE / 100;
    const monthlyPayment = (amount * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, termMonths)) / 
                           (Math.pow(1 + monthlyInterestRate, termMonths) - 1);
    
    // Krediyi oluştur
    const loanRes = await query(
      `INSERT INTO loans (customer_id, total_amount, term_month, interest_rate, loan_status, created_at) 
       VALUES ($1, $2, $3, $4, 'active', NOW()) 
       RETURNING id`,
      [customerId, amount, termMonths, DEFAULT_INTEREST_RATE]
    );

    const loanId = loanRes.rows[0].id;

    // Taksitleri oluştur
    const dueDate = new Date();
    for (let i = 1; i <= termMonths; i++) {
      dueDate.setMonth(dueDate.getMonth() + 1);
      
      await query(
        `INSERT INTO loan_installments 
         (loan_id, installment_number, amount_to_pay, due_date, is_paid) 
         VALUES ($1, $2, $3, $4, false)`,
        [loanId, i, monthlyPayment, new Date(dueDate)]
      );
    }

    // Talebi onayla
    await query(
      `UPDATE requests 
       SET status = 'approved', approved_by = $1, approved_at = NOW() 
       WHERE id = $2`,
      [userId, requestId]
    );

    // Kredi tutarını müşterinin TL hesabına aktar
    const accountRes = await query(
      "SELECT id FROM accounts WHERE customer_id = $1 AND currency_id = 1 AND is_active = true LIMIT 1",
      [customerId]
    );

    if (accountRes.rows.length > 0) {
      const accountId = accountRes.rows[0].id;
      const currentBalance = await query(
        "SELECT balance FROM accounts WHERE id = $1",
        [accountId]
      );
      const newBalance = parseFloat(currentBalance.rows[0].balance) + amount;
      
      await query(
        "UPDATE accounts SET balance = $1 WHERE id = $2",
        [newBalance, accountId]
      );
      
      // İşlem kaydı oluştur
      await query(
        `INSERT INTO transactions 
         (source_account_id, transaction_type, amount, source_balance_after, transaction_date) 
         VALUES ($1, 'loan_disbursement', $2, $3, NOW())`,
        [accountId, amount, newBalance]
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: `Kredi onaylandı. ${amount} ₺ müşteri hesabına aktarıldı. Aylık taksit: ${monthlyPayment.toFixed(2)} ₺` 
    });
    
  } catch (error) {
    console.error("Kredi Onaylama Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}