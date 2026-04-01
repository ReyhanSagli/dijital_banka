import { query } from "./db";

export async function addLog(
  sourceAccount: string,
  targetAccount: string,
  actionType: string,
  amount: number,
  sourceBalanceAfter?: number,
  targetBalanceAfter?: number
) {
  try {
    await query(
      `INSERT INTO logs (source_account, target_account, action_type, amount, source_balance_after, target_balance_after, created_at) 
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [sourceAccount, targetAccount, actionType, amount, sourceBalanceAfter || 0, targetBalanceAfter || 0]
    );
  } catch (error) {
    console.error("Log ekleme hatası:", error);
  }
}