import { query } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const balanceRes = await query("SELECT SUM(balance) as total FROM Accounts WHERE is_active = true");
    const customerRes = await query("SELECT COUNT(*) as count FROM Users WHERE role_id = 3");
    const employeeRes = await query("SELECT COUNT(*) as count FROM Users WHERE role_id = 2");

    // DÖVİZ ÇÖZÜMÜ: Sütun ismi ne olursa olsun tüm tabloyu çekiyoruz
    const currencyRes = await query("SELECT * FROM Currencies");

    return NextResponse.json({
      success: true,
      totalBalance: parseFloat(balanceRes.rows[0]?.total || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 }),
      customerCount: parseInt(customerRes.rows[0]?.count || 0),
      employeeCount: parseInt(employeeRes.rows[0]?.count || 0),
      rates: currencyRes.rows // Ham satırları direkt gönder
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}