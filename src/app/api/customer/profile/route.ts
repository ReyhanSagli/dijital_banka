import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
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

    const user = await query(
      "SELECT id, first_name, last_name, email, phone, address FROM users WHERE id = $1",
      [userId]
    );

    if (user.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Kullanıcı bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user.rows[0]
    });
    
  } catch (error) {
    console.error("Profile GET API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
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

    const { first_name, last_name, phone, address, password } = await request.json();

    // Şifre varsa güncelle, yoksa eski şifreyi koru
    let queryText = `UPDATE users SET first_name = $1, last_name = $2, phone = $3, address = $4`;
    let values: any[] = [first_name, last_name, phone || null, address || null];
    let paramIndex = 5;

    if (password && password.trim() !== "") {
      queryText += `, password = $${paramIndex}`;
      values.push(password);
      paramIndex++;
    }

    queryText += ` WHERE id = $${paramIndex}`;
    values.push(userId);

    await query(queryText, values);

    return NextResponse.json({
      success: true,
      message: "Bilgileriniz güncellendi"
    });
    
  } catch (error) {
    console.error("Profile PUT API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}