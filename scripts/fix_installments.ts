import { config } from "dotenv";
import { query } from "../src/lib/db";

// .env.local dosyasını yükle
config({ path: ".env.local" });

async function fixInstallments() {
  try {
    console.log("Kredi taksitleri güncelleniyor...");
    
    // Tüm aktif kredileri al
    const loans = await query(
      "SELECT id, total_amount, term_months, interest_rate FROM loans WHERE loan_status = 'active'"
    );
    
    console.log(`Bulunan aktif kredi sayısı: ${loans.rows.length}`);
    
    for (const loan of loans.rows) {
      const amount = parseFloat(loan.total_amount);
      const termMonths = loan.term_months;
      const interestRate = parseFloat(loan.interest_rate);
      const monthlyInterestRate = interestRate / 100;
      
      // Aylık ödeme hesapla
      const monthlyPayment = (amount * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, termMonths)) / 
                             (Math.pow(1 + monthlyInterestRate, termMonths) - 1);
      
      // Kredinin taksitlerini al
      const installments = await query(
        "SELECT id, installment_number FROM loan_installments WHERE loan_id = $1 ORDER BY installment_number",
        [loan.id]
      );
      
      console.log(`Kredi ${loan.id} - ${installments.rows.length} taksit bulundu`);
      
      let remainingBalance = amount;
      
      for (let i = 0; i < installments.rows.length; i++) {
        const installment = installments.rows[i];
        const installmentNumber = installment.installment_number;
        
        // Bu taksitin faizini hesapla
        const interestForMonth = remainingBalance * monthlyInterestRate;
        // Bu taksitin anapara ödemesi
        const principalForMonth = monthlyPayment - interestForMonth;
        // Kalan anaparayı güncelle
        remainingBalance -= principalForMonth;
        
        await query(
          `UPDATE loan_installments 
           SET amount_to_pay = $1, principal_paid = $2, interest_paid = $3 
           WHERE id = $4`,
          [monthlyPayment, principalForMonth, interestForMonth, installment.id]
        );
        
        console.log(`  Taksit ${installmentNumber}: Anapara: ${principalForMonth.toFixed(2)} ₺, Faiz: ${interestForMonth.toFixed(2)} ₺`);
      }
    }
    
    console.log("✅ Tüm kredi taksitleri güncellendi!");
    
  } catch (error) {
    console.error("Hata:", error);
  }
}

fixInstallments();