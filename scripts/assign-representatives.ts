import { config } from "dotenv";
import { query } from "../src/lib/db";

// .env.local dosyasını yükle
config({ path: ".env.local" });

async function assignRepresentatives() {
  try {
    console.log("📌 Mevcut müşterilere temsilci atanıyor...");

    // Önce temsilcileri kontrol et
    const repsCheck = await query(`
      SELECT id, first_name FROM users WHERE role_id = 2
    `);

    console.log("Temsilci sorgusu sonucu:", repsCheck.rows);

    if (repsCheck.rows.length === 0) {
      console.log("❌ Temsilci bulunamadı! Önce temsilci oluşturun.");
      return;
    }

    // Tüm temsilcileri al
    const reps = await query(`
      SELECT id, first_name FROM users WHERE role_id = 2
    `);

    console.log(`📊 ${reps.rows.length} temsilci bulundu:`);
    reps.rows.forEach((r: any) => console.log(`   - ${r.first_name} (ID: ${r.id})`));

    // Tüm müşterileri al (temsilcisi olmayanlar)
    const customers = await query(`
      SELECT id, first_name FROM users WHERE role_id = 3 AND representative_id IS NULL
    `);

    console.log(`\n📊 ${customers.rows.length} müşteri bulundu (temsilcisiz).`);

    if (customers.rows.length === 0) {
      console.log("✅ Tüm müşterilerin zaten temsilcisi var!");
      return;
    }

    // Müşterileri sırayla temsilcilere dağıt
    let repIndex = 0;
    for (const customer of customers.rows) {
      const repId = reps.rows[repIndex % reps.rows.length].id;
      const repName = reps.rows[repIndex % reps.rows.length].first_name;
      
      await query(
        "UPDATE users SET representative_id = $1 WHERE id = $2",
        [repId, customer.id]
      );
      console.log(`   Müşteri ${customer.first_name} (ID: ${customer.id}) → Temsilci ${repName} (ID: ${repId})`);
      repIndex++;
    }

    // Her temsilcinin kaç müşterisi olduğunu göster
    const stats = await query(`
      SELECT u.id, u.first_name, COUNT(c.id) as customer_count
      FROM users u
      LEFT JOIN users c ON c.representative_id = u.id AND c.role_id = 3
      WHERE u.role_id = 2
      GROUP BY u.id
      ORDER BY u.first_name
    `);

    console.log("\n=== 📊 Temsilci Müşteri Dağılımı ===");
    for (const rep of stats.rows) {
      console.log(`   ${rep.first_name}: ${rep.customer_count} müşteri`);
    }

    console.log("\n✅ Temsilci atama işlemi tamamlandı!");
    
  } catch (error) {
    console.error("❌ Hata:", error);
  }
}

assignRepresentatives();