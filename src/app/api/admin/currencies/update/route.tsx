import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { updateExchangeRates } from "@/lib/exchangeRate";

export async function POST() {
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

    const result = await updateExchangeRates();
    
    return NextResponse.json(result);
  } catch (error) {
    console.error("Kur güncelleme API hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}