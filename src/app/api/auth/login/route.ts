import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    
    console.log("Login denemesi:", email);

    const res = await query(
      "SELECT id, role_id, first_name FROM users WHERE email = $1 AND password = $2",
      [email, password]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "E-posta veya Şifre hatalı!" },
        { status: 401 }
      );
    }

    const user = res.rows[0];
    const cookieStore = await cookies();
    
    // Önce eski cookie'leri sil
    cookieStore.delete("auth_token");
    cookieStore.delete("user_role");
    
    // Yeni cookie'leri set et - DÜZ ID OLARAK
    cookieStore.set("auth_token", String(user.id), { 
      path: "/", 
      httpOnly: true,
      maxAge: 60 * 60 * 24,
      sameSite: "lax"
    });
    
    cookieStore.set("user_role", String(user.role_id), { 
      path: "/", 
      httpOnly: true,
      maxAge: 60 * 60 * 24,
      sameSite: "lax"
    });
    
    console.log("✅ Cookie set edildi - userId:", user.id, "roleId:", user.role_id);
    
    return NextResponse.json({ 
      success: true, 
      roleId: user.role_id, 
      name: user.first_name,
      userId: user.id
    });
    
  } catch (error: any) {
    console.error("Login Hatası:", error);
    return NextResponse.json({ success: false, message: "Sunucu hatası!" }, { status: 500 });
  }
}