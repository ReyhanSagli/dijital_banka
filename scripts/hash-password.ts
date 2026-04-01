import { query } from "../src/lib/db";
import bcrypt from "bcryptjs";

async function hashAllPasswords() {
  try {
    console.log("🔍 Kullanıcılar taranıyor...");
    
    // Tüm kullanıcıları getir
    const users = await query("SELECT id, email, password FROM users");
    
    console.log(`📊 Toplam ${users.rows.length} kullanıcı bulundu.`);
    
    for (const user of users.rows) {
      // Eğer şifre zaten hash'lenmemişse
      if (!user.password.startsWith("$2a$") && user.password.length < 60) {
        const hashedPassword = await bcrypt.hash(user.password, 10);
        await query("UPDATE users SET password = $1 WHERE id = $2", [
          hashedPassword,
          user.id
        ]);
        console.log(`✅ Hash'lendi: ${user.email}`);
      } else {
        console.log(`⏩ Zaten hash'li: ${user.email}`);
      }
    }
    
    console.log("🎉 Tüm şifreler başarıyla hash'lendi!");
  } catch (error) {
    console.error("❌ Hata:", error);
  }
}

// Script'i çalıştır
hashAllPasswords();