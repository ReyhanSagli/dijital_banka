import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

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

    // Sistem tarihini al (sadece gün/ay/yıl)
    const systemDateRes = await query(
      "SELECT system_date FROM system_settings LIMIT 1"
    );
    const systemDateOnly = systemDateRes.rows[0]?.system_date 
      ? new Date(systemDateRes.rows[0].system_date) 
      : new Date();

    // Gerçek saat ile birleştir
    const now = new Date();
    const transactionDateTime = new Date(systemDateOnly);
    transactionDateTime.setHours(now.getHours(), now.getMinutes(), now.getSeconds());

    const requestRes = await query(
      "SELECT * FROM requests WHERE id = $1 AND status = 'pending'",
      [requestId]
    );

    if (requestRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Talep bulunamadı" },
        { status: 404 }
      );
    }

    const loanRequest = requestRes.rows[0];
    const customerId = loanRequest.user_id;
    const amount = parseFloat(loanRequest.amount);
    const termMonths = loanRequest.term_months;

    // Faiz oranını system_settings'ten al
    const rateRes = await query(
      "SELECT loan_interest_rate FROM system_settings LIMIT 1"
    );
    
    let interestRate = 1.5;
    if (rateRes.rows.length > 0 && rateRes.rows[0].loan_interest_rate !== null) {
      interestRate = parseFloat(rateRes.rows[0].loan_interest_rate);
    }

    const monthlyInterestRate = interestRate / 100;
    const monthlyPayment = (amount * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, termMonths)) / 
                           (Math.pow(1 + monthlyInterestRate, termMonths) - 1);
    
    const loanRes = await query(
      `INSERT INTO loans (customer_id, total_amount, term_months, interest_rate, loan_status, created_at) 
       VALUES ($1, $2, $3, $4, 'active', $5) 
       RETURNING id`,
      [customerId, amount, termMonths, interestRate, transactionDateTime]
    );

    const loanId = loanRes.rows[0].id;

    // Taksitleri oluştur
    const dueDate = new Date(systemDateOnly);
    let remainingBalance = amount;

    for (let i = 1; i <= termMonths; i++) {
      dueDate.setMonth(dueDate.getMonth() + 1);
      
      const interestForMonth = remainingBalance * monthlyInterestRate;
      const principalForMonth = monthlyPayment - interestForMonth;
      remainingBalance -= principalForMonth;
      
      await query(
        `INSERT INTO loan_installments 
         (loan_id, installment_number, amount_to_pay, principal_paid, interest_paid, due_date, is_paid) 
         VALUES ($1, $2, $3, $4, $5, $6, false)`,
        [loanId, i, monthlyPayment, principalForMonth, interestForMonth, new Date(dueDate)]
      );
    }

    // Kredi tutarını müşterinin TL hesabına aktar - BURASI ÖNEMLİ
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
      
      // İŞLEM KAYDI - ONAYDAN SONRA EKLENİYOR
      await query(
        `INSERT INTO transactions 
         (source_account_id, transaction_type, amount, source_balance_after, created_by, description, transaction_date) 
         VALUES ($1, 'loan_disbursement', $2, $3, $4, $5, $6)`,
        [accountId, amount, newBalance, userId, `${amount.toLocaleString()} ₺ kredi çekildi (Faiz: ${interestRate}%)`, transactionDateTime]
      );
    }

    // Talebi onayla
    await query(
      `UPDATE requests 
       SET status = 'approved', approved_at = $1 
       WHERE id = $2`,
      [transactionDateTime, requestId]
    );

    return NextResponse.json({ 
      success: true, 
      message: `Kredi onaylandı. Tutar: ${amount.toLocaleString()} ₺, Faiz: ${interestRate}%, Aylık Taksit: ${monthlyPayment.toFixed(2)} ₺` 
    });
    
  } catch (error) {
    console.error("Onaylama Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}