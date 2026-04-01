import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

// Yeni müşteri kaydolduğunda otomatik temsilci ata
export async function POST(request: Request) {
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

    const { customerId } = await request.json();

    // En az müşterisi olan temsilciyi bul
    const representative = await query(`
      SELECT u.id, u.first_name, COUNT(c.id) as customer_count
      FROM users u
      LEFT JOIN users c ON c.representative_id = u.id AND c.role_id = 3
      WHERE u.role_id = 2
      GROUP BY u.id
      ORDER BY customer_count ASC, u.first_name ASC
      LIMIT 1
    `);

    if (representative.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Aktif temsilci bulunamadı" },
        { status: 404 }
      );
    }

    const repId = representative.rows[0].id;

    // Müşteriyi temsilciye ata
    await query(
      "UPDATE users SET representative_id = $1 WHERE id = $2",
      [repId, customerId]
    );

    return NextResponse.json({
      success: true,
      message: `Müşteri ${representative.rows[0].first_name} adlı temsilciye atandı`
    });
    
  } catch (error) {
    console.error("Temsilci atama hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}

// Tüm müşterileri dengeli dağıt
export async function GET() {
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

    // Tüm temsilcileri ve müşteri sayılarını getir
    const reps = await query(`
      SELECT u.id, u.first_name, u.last_name, COUNT(c.id) as customer_count
      FROM users u
      LEFT JOIN users c ON c.representative_id = u.id AND c.role_id = 3
      WHERE u.role_id = 2
      GROUP BY u.id
      ORDER BY customer_count ASC
    `);

    return NextResponse.json({
      success: true,
      data: reps.rows
    });
    
  } catch (error) {
    console.error("Temsilci listesi hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}