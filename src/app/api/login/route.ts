import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    const res = await query(
      "SELECT id, role_id, first_name FROM users WHERE email = $1 AND password = $2",
      [email, password]
    );

    if (res.rows.length > 0) {
      const user = res.rows[0];
      return NextResponse.json({ 
        success: true, 
        roleId: user.role_id, 
        name: user.first_name 
      });
    } else {
      return NextResponse.json(
        { success: false, message: "E-posta veya Şifre hatalı!" }, 
        { status: 401 }
      );
    }
  } catch (error) {
    console.error("Login Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası oluştu!" }, 
      { status: 500 }
    );
  }
}