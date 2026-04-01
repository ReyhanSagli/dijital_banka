import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email, password, firstName, lastName, tcNo, phone, address, roleId } = await request.json();
    
    console.log("Kayıt denemesi:", email);

    // Email kontrolü
    const existingUser = await query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { success: false, message: "Bu e-posta zaten kayıtlı!" },
        { status: 400 }
      );
    }

    let representativeId = null;
    
    // Eğer kayıt olan kişi müşteri ise (roleId = 3), otomatik temsilci ata
    if (roleId === 3) {
      // En az müşterisi olan temsilciyi bul
      const rep = await query(`
        SELECT u.id, COUNT(c.id) as customer_count
        FROM users u
        LEFT JOIN users c ON c.representative_id = u.id AND c.role_id = 3
        WHERE u.role_id = 2
        GROUP BY u.id
        ORDER BY customer_count ASC, u.first_name ASC
        LIMIT 1
      `);
      
      if (rep.rows.length > 0) {
        representativeId = rep.rows[0].id;
        console.log("Atanan temsilci ID:", representativeId);
      }
    }

    // Yeni kullanıcı ekle
    const result = await query(
      `INSERT INTO users (email, password, first_name, last_name, tc_no, phone, address, role_id, representative_id, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW()) 
       RETURNING id, email, first_name, role_id`,
      [email, password, firstName, lastName || "", tcNo || null, phone || null, address || null, roleId || 3, representativeId]
    );

    const newUser = result.rows[0];
    
    console.log("Yeni kullanıcı oluşturuldu:", newUser.email, "Temsilci ID:", representativeId);
    
    return NextResponse.json({ 
      success: true, 
      message: "Kayıt başarılı! Giriş yapabilirsiniz."
    });
    
  } catch (error) {
    console.error("Kayıt Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}