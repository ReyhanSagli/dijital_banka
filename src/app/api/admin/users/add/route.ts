import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";

export async function POST(request: Request) {
  try {
    const body = await request.json(); // HATA BURADA OLABİLİR: await request.json() olmalı
    const { first_name, last_name, email, password, role_id } = body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const res = await query(
      "INSERT INTO Users (first_name, last_name, email, password, role_id) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [first_name, last_name, email, hashedPassword, role_id]
    );

    return NextResponse.json({ success: true, userId: res.rows[0].id });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}