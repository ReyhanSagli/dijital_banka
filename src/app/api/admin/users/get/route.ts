import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ success: false, message: "ID belirtilmedi" }, { status: 400 });
  }

  try {
    const res = await query("SELECT id, first_name, last_name, email, phone, tc_no, role_id FROM Users WHERE id = $1", [id]);
    
    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, message: "Kullanıcı bulunamadı" }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: res.rows[0] });
  } catch (error: any) {
    console.error("Veri getirme hatası:", error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}