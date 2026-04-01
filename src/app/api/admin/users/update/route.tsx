import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, firstName, lastName, email, phone, tcNo } = body;

    if (!id) {
      return NextResponse.json({ success: false, message: "ID eksik" }, { status: 400 });
    }

    // Veritabanında güncelleme yapıyoruz
    await query(
      `UPDATE Users 
       SET first_name = $1, last_name = $2, email = $3, phone = $4, tc_no = $5 
       WHERE id = $6`,
      [firstName, lastName, email, phone, tcNo, id]
    );

    return NextResponse.json({ success: true, message: "Kullanıcı başarıyla güncellendi" });
  } catch (error: any) {
    console.error("Güncelleme API Hatası:", error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}