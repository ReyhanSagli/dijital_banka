import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { addLog } from "@/lib/log";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const { installmentId } = await request.json();

    // Sistem tarihini al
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

    const installmentRes = await query(
      `SELECT li.*, l.customer_id
       FROM loan_installments li
       JOIN loans l ON li.loan_id = l.id
       WHERE li.id = $1`,
      [installmentId]
    );

    if (installmentRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Taksit bulunamadı" },
        { status: 404 }
      );
    }

    const installment = installmentRes.rows[0];

    if (installment.customer_id !== parseInt(userId)) {
      return NextResponse.json(
        { success: false, message: "Bu taksit size ait değil" },
        { status: 403 }
      );
    }

    if (installment.is_paid) {
      return NextResponse.json(
        { success: false, message: "Bu taksit zaten ödenmiş" },
        { status: 400 }
      );
    }

    const dueDate = new Date(installment.due_date);
    const today = transactionDateTime;
    let totalAmount = parseFloat(installment.amount_to_pay);
    let lateFee = 0;
    
    if (today > dueDate) {
      const daysLate = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      const lateFeeRes = await query(
        "SELECT delay_interest_rate FROM system_settings LIMIT 1"
      );
      
      let lateFeeRate = 2.5;
      if (lateFeeRes.rows.length > 0 && lateFeeRes.rows[0].delay_interest_rate) {
        lateFeeRate = parseFloat(lateFeeRes.rows[0].delay_interest_rate);
      }
      
      lateFee = totalAmount * (lateFeeRate / 100) * (daysLate / 30);
      totalAmount += lateFee;
    }

    const accountRes = await query(
      "SELECT id, balance FROM accounts WHERE customer_id = $1 AND currency_id = 1 AND is_active = true LIMIT 1",
      [userId]
    );

    if (accountRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "TL hesabınız bulunamadı" },
        { status: 404 }
      );
    }

    const account = accountRes.rows[0];
    const currentBalance = parseFloat(account.balance);

    if (currentBalance < totalAmount) {
      return NextResponse.json(
        { success: false, message: `Yetersiz bakiye! Gerekli: ${totalAmount.toFixed(2)} ₺ (Gecikme faizi: ${lateFee.toFixed(2)} ₺)` },
        { status: 400 }
      );
    }

    const newBalance = currentBalance - totalAmount;
    await query(
      "UPDATE accounts SET balance = $1 WHERE id = $2",
      [newBalance, account.id]
    );

    await query(
      `UPDATE loan_installments 
       SET is_paid = true, payment_date = $1 
       WHERE id = $2`,
      [transactionDateTime, installmentId]
    );

    await query(
      `INSERT INTO transactions 
       (source_account_id, transaction_type, amount, source_balance_after, created_by, description, transaction_date) 
       VALUES ($1, 'loan_payment', $2, $3, $4, $5, $6)`,
      [account.id, totalAmount, newBalance, userId, `Kredi taksit ${installment.installment_number} ödemesi`, transactionDateTime]
    );
    
    await addLog(
      `Hesap ${account.id}`,
      `Kredi ${installment.loan_id}`,
      'LOAN_PAYMENT',
      totalAmount,
      newBalance,
      0
    );

    let message = `Ödeme başarılı! ${installment.amount_to_pay.toLocaleString()} ₺ ödendi.`;
    if (lateFee > 0) {
      message += ` (Gecikme faizi: ${lateFee.toLocaleString()} ₺)`;
    }

    return NextResponse.json({
      success: true,
      message: message,
      newBalance
    });
    
  } catch (error) {
    console.error("Loan Payment API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}