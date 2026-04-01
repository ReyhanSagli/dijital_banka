import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import * as XLSX from "xlsx";
import { cookies } from "next/headers";

function getTransactionTypeTR(type: string, isSender: boolean) {
  switch (type) {
    case "deposit": return "Para Yatırma";
    case "withdraw": return "Para Çekme";
    case "transfer": return isSender ? "Para Gönderimi" : "Para Alımı";
    default: return type;
  }
}

function getCurrencySymbol(currencyCode: string) {
  switch (currencyCode) {
    case "TRY": return "₺";
    case "USD": return "$";
    case "EUR": return "€";
    case "GBP": return "£";
    default: return "₺";
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json({ success: false, error: "Oturum bulunamadı." }, { status: 401 });
    }

    const userId = parseInt(token);
    if (isNaN(userId)) {
      return NextResponse.json({ success: false, error: "Geçersiz oturum." }, { status: 401 });
    }

    const { filterType, filterValue } = await request.json();

    // Sistem tarihini al
    let systemDate = new Date();
    try {
      const systemDateRes = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/system/date`);
      const systemDateData = await systemDateRes.json();
      if (systemDateData.success) {
        systemDate = new Date(systemDateData.system_date);
      }
    } catch (err) {
      console.log("Sistem tarihi alınamadı, bugünün tarihi kullanılıyor");
    }
    
    const formattedSystemDate = systemDate.toLocaleDateString('tr-TR', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });

    // Kullanıcı bilgilerini al
    const userRes = await query(
      "SELECT email, first_name FROM users WHERE id = $1",
      [userId]
    );
    
    if (userRes.rows.length === 0) {
      return NextResponse.json({ success: false, error: "Kullanıcı bulunamadı." });
    }
    
    const user = userRes.rows[0];

    // Kullanıcının hesaplarını bul
    const accounts = await query(
      `SELECT a.id, a.customer_id, a.currency_id, c.currency_code, c.exchange_rate
       FROM accounts a
       JOIN currencies c ON a.currency_id = c.id
       WHERE a.customer_id = $1 AND a.is_active = true`,
      [userId]
    );

    const accountIds = accounts.rows.map(a => a.id);
    const accountCurrencyMap = new Map();
    accounts.rows.forEach(a => {
      accountCurrencyMap.set(a.id, a.currency_code);
    });

    // Hesap ID'den kullanıcı bilgisi almak için map oluştur
    const accountUserMap = new Map();
    for (const account of accounts.rows) {
      const userInfo = await query(
        "SELECT first_name, last_name FROM users WHERE id = $1",
        [account.customer_id]
      );
      if (userInfo.rows.length > 0) {
        accountUserMap.set(account.id, {
          first_name: userInfo.rows[0].first_name,
          last_name: userInfo.rows[0].last_name
        });
      }
    }

    // Diğer hesapların sahiplerini bulmak için (karşı taraf)
    const allAccounts = await query(
      `SELECT a.id, a.customer_id, u.first_name, u.last_name
       FROM accounts a
       JOIN users u ON a.customer_id = u.id
       WHERE a.is_active = true`
    );
    
    const allAccountsMap = new Map();
    allAccounts.rows.forEach(a => {
      allAccountsMap.set(a.id, {
        first_name: a.first_name,
        last_name: a.last_name
      });
    });

    if (accountIds.length === 0) {
      return NextResponse.json({ success: false, error: "Hesabınız bulunamadı." });
    }

    // Filtre koşulunu oluştur
    let filterCondition = "";
    let filterText = "";
    let queryText = "";
    
    if (filterType === "month" && filterValue !== "all") {
      const months = parseInt(filterValue);
      filterCondition = `AND t.transaction_date >= NOW() - INTERVAL '${months} months'`;
      filterText = `Son ${months} Ay`;
      queryText = `
        SELECT t.id, t.amount, t.transaction_type, t.transaction_date,
               t.source_account_id, t.target_account_id,
               t.source_balance_after, t.target_balance_after
        FROM transactions t
        WHERE (t.source_account_id = ANY($1::int[]) OR t.target_account_id = ANY($1::int[]))
        ${filterCondition}
        ORDER BY t.transaction_date DESC
      `;
    } else if (filterType === "transaction" && filterValue !== "all") {
      const limit = parseInt(filterValue);
      filterText = `Son ${limit} İşlem`;
      queryText = `
        SELECT t.id, t.amount, t.transaction_type, t.transaction_date,
               t.source_account_id, t.target_account_id,
               t.source_balance_after, t.target_balance_after
        FROM transactions t
        WHERE (t.source_account_id = ANY($1::int[]) OR t.target_account_id = ANY($1::int[]))
        ORDER BY t.transaction_date DESC
        LIMIT ${limit}
      `;
    } else {
      filterText = "Tüm Zamanlar";
      queryText = `
        SELECT t.id, t.amount, t.transaction_type, t.transaction_date,
               t.source_account_id, t.target_account_id,
               t.source_balance_after, t.target_balance_after
        FROM transactions t
        WHERE (t.source_account_id = ANY($1::int[]) OR t.target_account_id = ANY($1::int[]))
        ORDER BY t.transaction_date DESC
      `;
    }

    const transRes = await query(queryText, [accountIds]);

    if (transRes.rows.length === 0) {
      return NextResponse.json({ success: false, error: `${filterText} için işlem kaydınız yok.` });
    }

    // Excel verilerini hazırla
    const excelData = transRes.rows.map(t => {
      const isSender = accountIds.includes(t.source_account_id);
      const transactionType = getTransactionTypeTR(t.transaction_type, isSender);
      
      let accountCurrency = "TRY";
      if (isSender) {
        accountCurrency = accountCurrencyMap.get(t.source_account_id) || "TRY";
      } else {
        accountCurrency = accountCurrencyMap.get(t.target_account_id) || "TRY";
      }
      
      const currencySymbol = getCurrencySymbol(accountCurrency);
      const accountName = `${accountCurrency} Hesabı`;
      
      const amount = parseFloat(t.amount) || 0;
      const sourceBalanceAfter = t.source_balance_after !== null ? parseFloat(t.source_balance_after) : 0;
      const targetBalanceAfter = t.target_balance_after !== null ? parseFloat(t.target_balance_after) : 0;
      
      let beforeBalance = 0;
      let afterBalance = 0;
      
      if (isSender) {
        if (t.transaction_type === 'transfer') {
          beforeBalance = sourceBalanceAfter + amount;
          afterBalance = sourceBalanceAfter;
        } else {
          beforeBalance = sourceBalanceAfter - amount;
          afterBalance = sourceBalanceAfter;
        }
      } else if (t.target_account_id && accountIds.includes(t.target_account_id)) {
        beforeBalance = targetBalanceAfter - amount;
        afterBalance = targetBalanceAfter;
      }

      const transactionDate = new Date(t.transaction_date);
      const formattedDate = transactionDate.toLocaleDateString('tr-TR');
      const formattedTime = transactionDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

      // Karşı Taraf - KULLANICI ADI SOYADI
      let counterparty = "-";
      if (t.transaction_type === 'transfer') {
        if (isSender) {
          const targetUser = allAccountsMap.get(t.target_account_id);
          if (targetUser) {
            counterparty = `${targetUser.first_name} ${targetUser.last_name}`;
          } else {
            counterparty = `Hesap ${t.target_account_id}`;
          }
        } else {
          const sourceUser = allAccountsMap.get(t.source_account_id);
          if (sourceUser) {
            counterparty = `${sourceUser.first_name} ${sourceUser.last_name}`;
          } else {
            counterparty = `Hesap ${t.source_account_id}`;
          }
        }
      }

      return {
        "Tarih": `${formattedDate} ${formattedTime}`,
        "İşlem Tipi": transactionType,
        "Hesap": accountName,
        "Karşı Taraf": counterparty,
        [`Tutar (${accountCurrency})`]: amount.toFixed(2),
        [`İşlem Öncesi Bakiye (${accountCurrency})`]: beforeBalance.toFixed(2),
        [`İşlem Sonrası Bakiye (${accountCurrency})`]: afterBalance.toFixed(2)
      };
    });

    // Excel dosyası oluştur - SÜTUN GENİŞLİKLERİ AYARLANDI
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 22 }, // Tarih
      { wch: 20 }, // İşlem Tipi
      { wch: 18 }, // Hesap
      { wch: 25 }, // Karşı Taraf
      { wch: 18 }, // Tutar
      { wch: 25 }, // İşlem Öncesi Bakiye
      { wch: 25 }  // İşlem Sonrası Bakiye
    ];
    
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Hesap Hareketlerim");
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    const totalAmount = transRes.rows.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: "niyesenkaykaymisin@gmail.com",
        pass: "ktsvntmllkkhxwom"
      },
    });

    await transporter.sendMail({
      from: '"Basil Bank" <niyesenkaykaymisin@gmail.com>',
      to: user.email,
      subject: `📊 Basil Bank - Hesap Hareketleri Dökümü (${filterText})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #4c1d95; padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">Basil Bank</h1>
            <p style="color: #e9d5ff; margin: 5px 0 0;">Premium Banking</p>
          </div>
          <div style="padding: 20px; border: 1px solid #e5e7eb;">
            <h2 style="color: #4c1d95;">Sayın ${user.first_name},</h2>
            <p>Talep ettiğiniz hesap hareketleri dökümü ekte sunulmuştur.</p>
            <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>📅 Rapor Tarihi:</strong> ${formattedSystemDate}</p>
              <p><strong>📊 Filtre:</strong> ${filterText}</p>
              <p><strong>📊 İşlem Sayısı:</strong> ${excelData.length}</p>
              <p><strong>💰 Toplam İşlem Tutarı:</strong> ${totalAmount.toLocaleString()} ₺</p>
            </div>
            <hr>
            <p style="color: #6b7280; font-size: 12px;">Bu e-posta Basil Bank tarafından otomatik gönderilmiştir.</p>
          </div>
        </div>
      `,
      attachments: [{
        filename: `Basil_Bank_Hesap_Hareketleri_${filterText.replace(/ /g, '_')}_${formattedSystemDate.replace(/ /g, '_')}.xlsx`,
        content: excelBuffer,
      }],
    });

    return NextResponse.json({ 
      success: true, 
      message: `${filterText} dönemine ait ${excelData.length} işlem ${user.email} adresine gönderildi!` 
    });

  } catch (error: any) {
    console.error("Export Hatası:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Hata: " + error.message 
    }, { status: 500 });
  }
}