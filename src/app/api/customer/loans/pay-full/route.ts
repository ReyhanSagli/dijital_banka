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

    const { loanId } = await request.json();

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

    // Kredinin kullanıcıya ait olduğunu kontrol et
    const loanCheck = await query(
      "SELECT id FROM loans WHERE id = $1 AND customer_id = $2 AND loan_status = 'active'",
      [loanId, userId]
    );

    if (loanCheck.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Kredi bulunamadı" },
        { status: 404 }
      );
    }

    // Ödenmemiş taksitleri bul
    const installments = await query(
      `SELECT id, amount_to_pay 
       FROM loan_installments 
       WHERE loan_id = $1 AND is_paid = false
       ORDER BY installment_number`,
      [loanId]
    );

    if (installments.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Ödenecek taksit bulunmuyor" },
        { status: 400 }
      );
    }

    const totalAmount = installments.rows.reduce((sum, inst) => sum + parseFloat(inst.amount_to_pay), 0);

    // Kullanıcının TL hesabını bul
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
        { success: false, message: `Yetersiz bakiye! Gerekli: ${totalAmount.toFixed(2)} ₺` },
        { status: 400 }
      );
    }

    const newBalance = currentBalance - totalAmount;
    await query(
      "UPDATE accounts SET balance = $1 WHERE id = $2",
      [newBalance, account.id]
    );

    // Tüm taksitleri ödenmiş olarak işaretle
    for (const inst of installments.rows) {
      await query(
        `UPDATE loan_installments 
         SET is_paid = true, payment_date = $1 
         WHERE id = $2`,
        [transactionDateTime, inst.id]
      );
    }

    // Kredi durumunu güncelle
    await query(
      "UPDATE loans SET loan_status = 'paid' WHERE id = $1",
      [loanId]
    );

    // İşlem kaydı oluştur
    await query(
      `INSERT INTO transactions 
       (source_account_id, transaction_type, amount, source_balance_after, created_by, description, transaction_date) 
       VALUES ($1, 'loan_full_payment', $2, $3, $4, $5, $6)`,
      [account.id, totalAmount, newBalance, userId, `Kredi ${loanId} tamamen ödendi`, transactionDateTime]
    );
    
    await addLog(
      `Hesap ${account.id}`,
      `Kredi ${loanId}`,
      'LOAN_FULL_PAYMENT',
      totalAmount,
      newBalance,
      0
    );

    return NextResponse.json({
      success: true,
      message: `Kredi borcunuz tamamen ödendi! Toplam: ${totalAmount.toLocaleString()} ₺`,
      newBalance
    });
    
  } catch (error) {
    console.error("Full Loan Payment API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}