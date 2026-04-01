import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ success: false, message: "ID eksik" });

  try {
    // Önce Users tablosundan silersek, tablolar arası foreign key varsa cascade siler.
    await query("DELETE FROM Users WHERE id = $1", [id]);
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}