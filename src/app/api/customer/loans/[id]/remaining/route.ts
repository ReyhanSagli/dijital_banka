import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const loanId = parseInt(id);
    if (isNaN(loanId)) {
      return NextResponse.json(
        { success: false, message: "Geçersiz kredi ID" },
        { status: 400 }
      );
    }

    // Kredinin kullanıcıya ait olduğunu kontrol et
    const loanCheck = await query(
      "SELECT id FROM loans WHERE id = $1 AND customer_id = $2",
      [loanId, userId]
    );

    if (loanCheck.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Kredi bulunamadı" },
        { status: 404 }
      );
    }

    // Ödenmemiş taksitlerin toplamı
    const remainingRes = await query(
      `SELECT COALESCE(SUM(amount_to_pay), 0) as remaining
       FROM loan_installments 
       WHERE loan_id = $1 AND is_paid = false`,
      [loanId]
    );

    const remaining = parseFloat(remainingRes.rows[0]?.remaining || 0);

    return NextResponse.json({
      success: true,
      remaining: remaining
    });
    
  } catch (error) {
    console.error("Remaining API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}