import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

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

    const users = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.address, 
              u.tc_no, u.role_id, r.role_name, u.representative_id
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.id
       ORDER BY u.id`
    );

    return NextResponse.json({
      success: true,
      data: users.rows
    });
    
  } catch (error) {
    console.error("Users API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}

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

    const { first_name, last_name, email, password, phone, address, tc_no, role_id, representative_id } = await request.json();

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

    const result = await query(
      `INSERT INTO users (first_name, last_name, email, password, phone, address, tc_no, role_id, representative_id, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW()) 
       RETURNING id`,
      [first_name, last_name, email, password, phone || null, address || null, tc_no || null, role_id, representative_id || null]
    );

    return NextResponse.json({
      success: true,
      message: "Kullanıcı başarıyla eklendi",
      id: result.rows[0].id
    });
    
  } catch (error) {
    console.error("User Create API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}