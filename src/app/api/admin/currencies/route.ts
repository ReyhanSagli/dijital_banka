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

    const currencies = await query(
      "SELECT id, currency_code, exchange_rate, last_updated_at FROM currencies ORDER BY id"
    );

    return NextResponse.json({
      success: true,
      data: currencies.rows
    });
  } catch (error) {
    console.error("Currencies API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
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

    const { currencyCode, exchangeRate } = await request.json();

    await query(
      "UPDATE currencies SET exchange_rate = $1, last_updated_at = NOW() WHERE currency_code = $2",
      [exchangeRate, currencyCode]
    );

    return NextResponse.json({
      success: true,
      message: "Kur güncellendi"
    });
  } catch (error) {
    console.error("Currency Update API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}