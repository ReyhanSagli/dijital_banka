import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { code, rate } = body;

    // Boş veri kontrolü
    if (!code || !rate) {
      return NextResponse.json({ success: false, error: "Para kodu ve kur boş olamaz!" }, { status: 400 });
    }

    // Veritabanına ekleme (Senin sütun isimlerine göre: currency_code, exchange_rate)
    await query(
      "INSERT INTO Currencies (currency_code, exchange_rate) VALUES ($1, $2)",
      [code.toUpperCase().trim(), parseFloat(rate)]
    );

    return NextResponse.json({ success: true, message: "Yeni döviz türü başarıyla eklendi." });
  } catch (error: any) {
    console.error("Döviz Ekleme Hatası:", error.message);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}