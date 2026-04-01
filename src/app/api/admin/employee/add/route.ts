import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { firstName, lastName, email, password, tcNo } = body; // tcNo'yu body'den al

    // tc_no sütununa gelen değeri gönderiyoruz (NOT NULL constraint hatasını çözer)
    const res = await query(
      "INSERT INTO Users (first_name, last_name, email, password, role_id, tc_no) VALUES ($1, $2, $3, $4, 2, $5) RETURNING id",
      [firstName, lastName, email, password, tcNo] 
    );

    return NextResponse.json({ success: true, id: res.rows[0].id });
  } catch (error: any) {
    console.error("DB Ekleme Hatası:", error.message);
    
    // Eğer aynı TC ile kayıt varsa hata dönebilir
    if (error.code === '23505' && error.constraint.includes('tc_no')) {
       return NextResponse.json({ success: false, error: "Bu TC zaten kullanımda." }, { status: 400 });
    }

    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}