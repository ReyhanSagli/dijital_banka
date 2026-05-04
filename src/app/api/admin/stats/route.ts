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

    // Toplam bakiye - TL cinsinden (kurlarla çarp)
    const balanceRes = await query(`
      SELECT COALESCE(SUM(a.balance * c.exchange_rate), 0) as total
      FROM accounts a
      JOIN currencies c ON a.currency_id = c.id
      WHERE a.is_active = true
    `);
    const totalBalance = parseFloat(balanceRes.rows[0]?.total || 0);

    // Toplam müşteri sayısı
    const customerRes = await query(
      "SELECT COUNT(*) as count FROM users WHERE role_id = 3"
    );
    const totalCustomers = parseInt(customerRes.rows[0]?.count || 0);

    // Toplam temsilci sayısı
    const employeeRes = await query(
      "SELECT COUNT(*) as count FROM users WHERE role_id = 2"
    );
    const totalEmployees = parseInt(employeeRes.rows[0]?.count || 0);

    // Döviz kurları
    const currencyRes = await query(
      "SELECT id, currency_code, exchange_rate, last_updated_at FROM currencies"
    );

    return NextResponse.json({
      success: true,
      totalBalance: totalBalance.toLocaleString('tr-TR', { minimumFractionDigits: 2 }),
      customerCount: totalCustomers,
      employeeCount: totalEmployees,
      rates: currencyRes.rows
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}