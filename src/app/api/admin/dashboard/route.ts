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

    // Toplam bakiye - tüm hesaplar TL cinsinden
    const totalBalanceRes = await query(
      `SELECT COALESCE(SUM(a.balance * c.exchange_rate), 0) as total
       FROM accounts a
       JOIN currencies c ON a.currency_id = c.id
       WHERE a.is_active = true`
    );
    const totalBalance = parseFloat(totalBalanceRes.rows[0]?.total || 0);

    // Bankanın geliri (TL cinsinden): deposit + loan_payment
    const incomeRes = await query(`
      SELECT COALESCE(SUM(t.amount * c.exchange_rate), 0) as total
      FROM transactions t
      JOIN accounts a ON t.source_account_id = a.id
      JOIN currencies c ON a.currency_id = c.id
      WHERE t.transaction_type IN ('deposit', 'loan_payment')
    `);
    const totalIncome = parseFloat(incomeRes.rows[0]?.total || 0);

    // Bankanın gideri (TL cinsinden): withdraw + loan_disbursement
    const expenseRes = await query(`
      SELECT COALESCE(SUM(t.amount * c.exchange_rate), 0) as total
      FROM transactions t
      JOIN accounts a ON t.source_account_id = a.id
      JOIN currencies c ON a.currency_id = c.id
      WHERE t.transaction_type IN ('withdraw', 'loan_disbursement')
    `);
    const totalExpense = parseFloat(expenseRes.rows[0]?.total || 0);

    const profit = totalIncome - totalExpense;

    const customerCountRes = await query(
      "SELECT COUNT(*) as count FROM users WHERE role_id = 3"
    );
    const totalCustomers = parseInt(customerCountRes.rows[0]?.count || 0);

    const employeeCountRes = await query(
      "SELECT COUNT(*) as count FROM users WHERE role_id = 2"
    );
    const totalEmployees = parseInt(employeeCountRes.rows[0]?.count || 0);

    const activeLoanRes = await query(
      "SELECT COUNT(*) as count FROM loans WHERE loan_status = 'active'"
    );
    const activeLoans = parseInt(activeLoanRes.rows[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: {
        totalBalance,
        totalIncome,
        totalExpense,
        profit,
        totalCustomers,
        totalEmployees,
        activeLoans
      }
    });
  } catch (error) {
    console.error("Dashboard API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}