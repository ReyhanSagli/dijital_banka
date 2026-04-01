"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Transaction {
  id: number;
  type: string;
  amount: number;
  balance_after: number | null;
  customer_name: string;
  customer_email: string;
  source_account: string;
  target_account: string;
  source_currency: string;
  target_currency: string;
  description: string;
  date: string;
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(20);
  const router = useRouter();

  useEffect(() => {
    fetchTransactions();
  }, [limit]);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/transactions?limit=${limit}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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

  const getTypeColor = (type: string) => {
    switch (type) {
      case "Para Yatırma": return "bg-green-100 text-green-700";
      case "Para Çekme": return "bg-red-100 text-red-700";
      case "Para Transferi": return "bg-blue-100 text-blue-700";
      case "Kredi Çekimi": return "bg-purple-100 text-purple-700";
      case "Kredi Ödemesi": return "bg-orange-100 text-orange-700";
      case "Maaş Ödemesi": return "bg-gray-100 text-gray-700";
      default: return "bg-gray-100 text-gray-700";
    }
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
      <div className="p-8 max-w-6xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button onClick={() => router.push("/admin")} className="mt-4 text-purple-600">
            ← Geri Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-bold text-purple-900 mb-1">Tüm Banka İşlemleri</h1>
          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Toplam {transactions.length} işlem</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Göster:</span>
          <select
            className="px-3 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          >
            <option value={5}>Son 5 İşlem</option>
            <option value={10}>Son 10 İşlem</option>
            <option value={20}>Son 20 İşlem</option>
            <option value={50}>Son 50 İşlem</option>
            <option value={100}>Son 100 İşlem</option>
          </select>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <p className="text-gray-400">Henüz işlem yapılmamış.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tarih</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">İşlem Tipi</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Müşteri</th>
                  <th className="text-right p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tutar</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Hesap No</th>
                  <th className="text-right p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Bakiye</th>
                 </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 text-[11px] text-gray-600 whitespace-nowrap">
                      {new Date(t.date).toLocaleString("tr-TR")}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${getTypeColor(t.type)}`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-gray-800 text-[11px]">{t.customer_name}</div>
                      <div className="text-[9px] text-gray-400">{t.customer_email}</div>
                    </td>
                    <td className="p-3 text-right font-semibold text-[11px]">
                      {t.amount.toLocaleString()} ₺
                    </td>
                    <td className="p-3">
                      {t.source_account && (
                        <div className="text-[10px] font-mono text-gray-600">
                          {t.source_account}
                          {t.source_currency && <span className="text-gray-400 ml-1">({t.source_currency})</span>}
                        </div>
                      )}
                      {t.target_account && t.target_account !== t.source_account && (
                        <div className="text-[10px] font-mono text-gray-400 mt-0.5">
                          → {t.target_account}
                          {t.target_currency && <span className="text-gray-400 ml-1">({t.target_currency})</span>}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-right text-[11px]">
                      {t.balance_after?.toLocaleString() || "-"} ₺
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <button onClick={() => router.push("/admin")} className="mt-6 text-purple-600 text-xs">
        ← Geri Dön
      </button>
    </div>
  );
}