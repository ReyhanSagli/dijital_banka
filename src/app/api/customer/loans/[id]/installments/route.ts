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

    const installments = await query(
      `SELECT id, installment_number, amount_to_pay, principal_paid, interest_paid, 
              due_date, payment_date, is_paid
       FROM loan_installments 
       WHERE loan_id = $1 
       ORDER BY installment_number`,
      [loanId]
    );

    console.log("Taksitler bulundu:", installments.rows.length);

    return NextResponse.json({
      success: true,
      data: installments.rows
    });
    
  } catch (error) {
    console.error("Installments API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}