"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Transaction {
  id: number;
  source_account_id: number;
  transaction_type: string;
  amount: number;
  source_balance_after: number;
  transaction_date: string;
  customer_name: string;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const res = await fetch("/api/employee/transactions");
      const json = await res.json();
      if (json.success) {
        setTransactions(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case "deposit": return "Para Yatırma";
      case "withdraw": return "Para Çekme";
      case "transfer": return "Transfer";
      default: return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "deposit": return "text-green-600";
      case "withdraw": return "text-red-600";
      case "transfer": return "text-blue-600";
      default: return "text-gray-600";
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Yükleniyor...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Müşteri İşlemleri</h1>

      {transactions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl">
          <p className="text-gray-400">Müşterileriniz henüz işlem yapmamış.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-gray-500">Tarih</th>
                <th className="text-left p-4 text-sm font-medium text-gray-500">Müşteri</th>
                <th className="text-left p-4 text-sm font-medium text-gray-500">İşlem Tipi</th>
                <th className="text-right p-4 text-sm font-medium text-gray-500">Tutar</th>
                <th className="text-right p-4 text-sm font-medium text-gray-500">Bakiye</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b hover:bg-gray-50">
                  <td className="p-4 text-sm">
                    {new Date(t.transaction_date).toLocaleString("tr-TR")}
                  </td>
                  <td className="p-4 text-sm font-medium">{t.customer_name}</td>
                  <td className="p-4 text-sm">
                    <span className={getTypeColor(t.transaction_type)}>
                      {getTypeText(t.transaction_type)}
                    </span>
                  </td>
                  <td className={`p-4 text-sm text-right ${getTypeColor(t.transaction_type)}`}>
                    {t.amount.toLocaleString()} ₺
                  </td>
                  <td className="p-4 text-sm text-right">
                    {t.source_balance_after?.toLocaleString()} ₺
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button onClick={() => router.push("/employee")} className="mt-6 text-purple-600">
        ← Geri Dön
      </button>
    </div>
  );
}