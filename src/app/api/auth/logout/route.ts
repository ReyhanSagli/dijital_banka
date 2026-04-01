import { NextResponse } from "next/server";

export async function POST() {
  try {
    const response = NextResponse.json({ success: true });
    
    // JWT Token çerezini temizle
    response.cookies.set("auth_token", "", {
      httpOnly: true,
      expires: new Date(0), // Geçmiş bir tarih vererek tarayıcıdan sildiriyoruz
      path: "/",
    });

    // Varsa diğer rolleri de temizle
    response.cookies.set("user_role", "", { expires: new Date(0), path: "/" });
    
    return response;
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Logout hatası" },
      { status: 500 }
    );
  }
}