import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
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

    // Mevcut sistem tarihini al
    const dateRes = await query(
      "SELECT system_date FROM system_settings LIMIT 1"
    );
    
    let systemDate = new Date();
    if (dateRes.rows.length > 0 && dateRes.rows[0].system_date) {
      systemDate = new Date(dateRes.rows[0].system_date);
    }
    
    // SADECE TARİH KISMINI GÜNCELLE (saat 00:00 olarak kalır)
    systemDate.setMonth(systemDate.getMonth() + 1);
    systemDate.setHours(0, 0, 0, 0);
    
    // Sistem tarihini güncelle
    await query(
      "UPDATE system_settings SET system_date = $1",
      [systemDate]
    );
    
    // Gecikme faiz oranını al
    const delayRateRes = await query(
      "SELECT delay_interest_rate FROM system_settings LIMIT 1"
    );
    const delayRate = parseFloat(delayRateRes.rows[0]?.delay_interest_rate || "2.5");
    const monthlyDelayRate = delayRate / 100;
    
    // Aktif kredileri getir
    const activeLoans = await query(
      "SELECT id, customer_id FROM loans WHERE loan_status = 'active'"
    );
    
    let totalLateFee = 0;
    let affectedInstallments = 0;
    
    for (const loan of activeLoans.rows) {
      // Ödenmemiş ve vadesi geçmiş taksitleri getir
      const overdueInstallments = await query(
        `SELECT id, installment_number, amount_to_pay, due_date, is_paid
         FROM loan_installments 
         WHERE loan_id = $1 AND is_paid = false AND due_date < $2
         ORDER BY installment_number`,
        [loan.id, systemDate]
      );
      
      for (const installment of overdueInstallments.rows) {
        const dueDate = new Date(installment.due_date);
        
        // Kaç ay gecikti?
        let monthsLate = (systemDate.getFullYear() - dueDate.getFullYear()) * 12;
        monthsLate += systemDate.getMonth() - dueDate.getMonth();
        if (monthsLate < 0) monthsLate = 0;
        
        if (monthsLate > 0) {
          const currentAmount = parseFloat(installment.amount_to_pay);
          // Gecikme faizi: her ay için ayrı ayrı eklenir (basit faiz)
          const lateFee = currentAmount * monthlyDelayRate * monthsLate;
          const newAmount = currentAmount + lateFee;
          
          if (lateFee > 0) {
            await query(
              `UPDATE loan_installments 
               SET amount_to_pay = $1
               WHERE id = $2`,
              [newAmount, installment.id]
            );
            
            totalLateFee += lateFee;
            affectedInstallments++;
            
            console.log(`Kredi ${loan.id} - Taksit ${installment.installment_number}: ${monthsLate} ay gecikme, ${lateFee.toFixed(2)} ₺ gecikme faizi eklendi`);
          }
        }
      }
    }
    
    // Maaş ödemesi
    const salaryRes = await query(
      "SELECT employee_salary FROM system_settings LIMIT 1"
    );
    const empCount = await query("SELECT COUNT(*) FROM users WHERE role_id = 2");
    const salary = parseFloat(salaryRes.rows[0]?.employee_salary || "17002");
    const count = parseInt(empCount.rows[0].count) || 0;
    const totalExpense = salary * count;
    
    if (totalExpense > 0) {
      // Gerçek saat ile birleştir
      const now = new Date();
      const transactionDateTime = new Date(systemDate);
      transactionDateTime.setHours(now.getHours(), now.getMinutes(), now.getSeconds());
      
      await query(
        `INSERT INTO transactions 
         (transaction_type, amount, description, transaction_date) 
         VALUES ('salary_payment', $1, $2, $3)`,
        [totalExpense, `${count} personel için maaş ödemesi (${salary.toLocaleString()} ₺/kişi)`, transactionDateTime]
      );
    }
    
    return NextResponse.json({ 
      success: true, 
      message: `Sistem tarihi başarıyla 1 ay ilerletildi. Yeni tarih: ${systemDate.toLocaleDateString('tr-TR')}`,
      data: {
        newDate: systemDate.toISOString(),
        totalLateFee: totalLateFee,
        affectedInstallments: affectedInstallments,
        salaryExpense: totalExpense
      }
    });
    
  } catch (error: any) {
    console.error("Next Month API Hatası:", error.message);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}