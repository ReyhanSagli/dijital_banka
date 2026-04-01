"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Transaction {
  id: number;
  transaction_type: string;
  type_text: string;
  amount: number;
  source_balance_after: number | null;
  target_balance_after: number | null;
  description: string;
  transaction_date: string;
  currency_symbol: string;
  is_positive: boolean;
  principal_paid?: number;
  interest_paid?: number;
}

export default function StatementsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchStatements();
  }, []);

  const fetchStatements = async () => {
    try {
      const res = await fetch("/api/customer/statements");
      const json = await res.json();
      if (json.success) {
        setTransactions(json.data);
      } else {
        setError(json.message);
      }
    } catch (err) {
      setError("Veriler yüklenirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const getAmountSign = (isPositive: boolean) => {
    return isPositive ? "+" : "-";
  };

  const getAmountColor = (isPositive: boolean) => {
    return isPositive ? "text-green-600" : "text-red-600";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">İşlemler yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button onClick={() => router.push("/customer")} className="mt-4 text-purple-600">
            ← Geri Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Aylık Özet</h1>

      {transactions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <p className="text-gray-400">Bu ay henüz işlem yapılmamış.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-4 text-sm font-medium text-gray-500">Tarih</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-500">İşlem Tipi</th>
                  <th className="text-right p-4 text-sm font-medium text-gray-500">Tutar</th>
                  <th className="text-right p-4 text-sm font-medium text-gray-500">Bakiye</th>
                  <th className="text-left p-4 text-sm font-medium text-gray-500">Açıklama</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b hover:bg-gray-50">
                    <td className="p-4 text-sm">
                      {new Date(t.transaction_date).toLocaleString("tr-TR")}
                    </td>
                    <td className="p-4 text-sm">
                      <span className={getAmountColor(t.is_positive)}>
                        {t.type_text}
                      </span>
                      {/* Kredi ödemesi ise anapara ve faiz ayrı göster */}
                      {t.transaction_type === "loan_payment" && t.principal_paid && t.interest_paid && (
                        <div className="text-[10px] text-gray-400 mt-1">
                          Anapara: {t.principal_paid.toLocaleString()} ₺ | 
                          Faiz: {t.interest_paid.toLocaleString()} ₺
                        </div>
                      )}
                    </td>
                    <td className={`p-4 text-sm text-right font-semibold ${getAmountColor(t.is_positive)}`}>
                      {getAmountSign(t.is_positive)} {Math.abs(t.amount).toLocaleString()} {t.currency_symbol}
                    </td>
                    <td className="p-4 text-sm text-right">
                      {(t.source_balance_after || t.target_balance_after)?.toLocaleString()} {t.currency_symbol}
                    </td>
                    <td className="p-4 text-sm text-gray-500">
                      {t.description || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <button onClick={() => router.push("/customer")} className="mt-6 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}