import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Oturum bulunamadı" },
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

    const { amount, termMonths } = await request.json();

    if (!amount || amount < 1000) {
      return NextResponse.json(
        { success: false, message: "Kredi tutarı en az 1.000 TL olmalıdır." },
        { status: 400 }
      );
    }

    if (!termMonths || termMonths < 6) {
      return NextResponse.json(
        { success: false, message: "Vade en az 6 ay olmalıdır." },
        { status: 400 }
      );
    }

    // Kullanıcının temsilcisini bul
    let representativeId = null;
    try {
      const userRes = await query(
        "SELECT representative_id FROM users WHERE id = $1",
        [userId]
      );
      representativeId = userRes.rows[0]?.representative_id || null;
    } catch (err) {
      console.log("representative_id sütunu yok");
    }

    // SADECE TALEP KAYDI - İŞLEM KAYDI YOK
    const result = await query(
      `INSERT INTO requests (user_id, representative_id, type, amount, term_months, status, created_at) 
       VALUES ($1, $2, 'loan', $3, $4, 'pending', NOW()) 
       RETURNING id`,
      [userId, representativeId, amount, termMonths]
    );

    console.log("Kredi talebi oluşturuldu, ID:", result.rows[0]?.id);

    return NextResponse.json({
      success: true,
      message: `Kredi talebiniz iletildi. Tutar: ${amount.toLocaleString()} ₺, Vade: ${termMonths} ay.`
    });
    
  } catch (error: any) {
    console.error("Kredi Talep Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + error.message },
      { status: 500 }
    );
  }
}