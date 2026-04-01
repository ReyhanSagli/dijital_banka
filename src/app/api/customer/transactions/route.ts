import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { addLog } from "@/lib/log";

export async function POST(request: Request) {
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

    const { fromAccountId, toAccountId, amount, type } = await request.json();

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

    // Gönderen hesabı kontrol et
    const fromAccount = await query(
      `SELECT a.*, c.currency_code, c.exchange_rate 
       FROM accounts a
       JOIN currencies c ON a.currency_id = c.id
       WHERE a.id = $1 AND a.customer_id = $2 AND a.is_active = true`,
      [fromAccountId, userId]
    );

    if (fromAccount.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Hesap bulunamadı" },
        { status: 404 }
      );
    }

    const senderBalance = parseFloat(fromAccount.rows[0].balance);
    const senderCurrency = fromAccount.rows[0].currency_code;
    const senderRate = parseFloat(fromAccount.rows[0].exchange_rate);

    let newSenderBalance = senderBalance;
    let newReceiverBalance = 0;
    let transferAmount = amount;
    let conversionMessage = "";
    let targetAccountId = toAccountId;

    if (type === "transfer") {
      if (!toAccountId) {
        return NextResponse.json(
          { success: false, message: "Alıcı hesap belirtilmedi" },
          { status: 400 }
        );
      }

      const receiverAccount = await query(
        `SELECT a.*, c.currency_code, c.exchange_rate 
         FROM accounts a
         JOIN currencies c ON a.currency_id = c.id
         WHERE a.id = $1 AND a.is_active = true`,
        [toAccountId]
      );

      if (receiverAccount.rows.length === 0) {
        return NextResponse.json(
          { success: false, message: "Alıcı hesap bulunamadı" },
          { status: 404 }
        );
      }

      if (senderBalance < amount) {
        return NextResponse.json(
          { success: false, message: `Yetersiz bakiye! Mevcut: ${senderBalance} ${senderCurrency}` },
          { status: 400 }
        );
      }

      const receiverCurrency = receiverAccount.rows[0].currency_code;
      const receiverRate = parseFloat(receiverAccount.rows[0].exchange_rate);
      targetAccountId = receiverAccount.rows[0].id;

      if (senderCurrency !== receiverCurrency) {
        const amountInTRY = amount * senderRate;
        transferAmount = amountInTRY / receiverRate;
        conversionMessage = ` (${amount} ${senderCurrency} = ${transferAmount.toFixed(2)} ${receiverCurrency})`;
      }

      newSenderBalance = senderBalance - amount;
      newReceiverBalance = parseFloat(receiverAccount.rows[0].balance) + transferAmount;

      await query(
        "UPDATE accounts SET balance = $1 WHERE id = $2",
        [newReceiverBalance, toAccountId]
      );

      await query(
        `INSERT INTO transactions 
         (source_account_id, target_account_id, transaction_type, amount, 
          source_balance_after, target_balance_after, created_by, transaction_date) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [fromAccountId, targetAccountId, type, amount, newSenderBalance, newReceiverBalance, userId, transactionDateTime]
      );
      
      await addLog(
        `Hesap ${fromAccountId}`,
        `Hesap ${targetAccountId}`,
        'TRANSFER',
        amount,
        newSenderBalance,
        newReceiverBalance
      );
      
      await query(
        "UPDATE accounts SET balance = $1 WHERE id = $2",
        [newSenderBalance, fromAccountId]
      );
      
      return NextResponse.json({
        success: true,
        message: `${amount} ${senderCurrency} → ${transferAmount.toFixed(2)} ${receiverCurrency} transfer edildi.${conversionMessage}`,
        newBalance: newSenderBalance
      });
      
    } else if (type === "deposit") {
      newSenderBalance = senderBalance + amount;
      
      await query(
        `INSERT INTO transactions 
         (source_account_id, transaction_type, amount, source_balance_after, created_by, transaction_date) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [fromAccountId, type, amount, newSenderBalance, userId, transactionDateTime]
      );
      
      await addLog(
        `Hesap ${fromAccountId}`,
        'BANKA_KASASI',
        'DEPOSIT',
        amount,
        newSenderBalance,
        0
      );
      
      await query(
        "UPDATE accounts SET balance = $1 WHERE id = $2",
        [newSenderBalance, fromAccountId]
      );
      
      return NextResponse.json({
        success: true,
        message: `${amount} ${senderCurrency} yatırıldı. Yeni bakiye: ${newSenderBalance.toLocaleString()} ${senderCurrency}`,
        newBalance: newSenderBalance
      });
      
    } else if (type === "withdraw") {
      if (senderBalance < amount) {
        return NextResponse.json(
          { success: false, message: `Yetersiz bakiye! Mevcut: ${senderBalance} ${senderCurrency}` },
          { status: 400 }
        );
      }
      
      newSenderBalance = senderBalance - amount;
      
      await query(
        `INSERT INTO transactions 
         (source_account_id, transaction_type, amount, source_balance_after, created_by, transaction_date) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [fromAccountId, type, amount, newSenderBalance, userId, transactionDateTime]
      );
      
      await addLog(
        `Hesap ${fromAccountId}`,
        'BANKA_KASASI',
        'WITHDRAW',
        amount,
        newSenderBalance,
        0
      );
      
      await query(
        "UPDATE accounts SET balance = $1 WHERE id = $2",
        [newSenderBalance, fromAccountId]
      );
      
      return NextResponse.json({
        success: true,
        message: `${amount} ${senderCurrency} çekildi. Yeni bakiye: ${newSenderBalance.toLocaleString()} ${senderCurrency}`,
        newBalance: newSenderBalance
      });
    }

    return NextResponse.json({
      success: true,
      message: "İşlem başarılı",
      newBalance: newSenderBalance
    });
    
  } catch (error) {
    console.error("Transaction API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}