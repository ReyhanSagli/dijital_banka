"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Transaction {
  id: number;
  source_account_id: number;
  target_account_id: number;
  transaction_type: string;
  amount: number;
  transaction_date: string;
  source_account: string;
  target_account: string;
  source_customer: string;
  target_customer: string;
}

interface Deadlock {
  transaction1: number;
  transaction2: number;
  account1: string;
  account2: string;
  amount1: number;
  amount2: number;
  date1: string;
  date2: string;
}

export default function DeadlockPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [deadlocks, setDeadlocks] = useState<Deadlock[]>([]);
  const [deadlockCount, setDeadlockCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(50);
  const router = useRouter();

  useEffect(() => {
    fetchTransactions();
  }, [limit]);

  const fetchTransactions = async () => {
    setLoading(true);
    setError("");
    try {
      console.log("Deadlock API çağrılıyor...");
      const res = await fetch(`/api/admin/deadlock?limit=${limit}`);
      console.log("Response status:", res.status);
      
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      
      const json = await res.json();
      console.log("Gelen veri:", json);
      
      if (json.success) {
        setTransactions(json.transactions || []);
        setDeadlocks(json.deadlocks || []);
        setDeadlockCount(json.deadlockCount || 0);
      } else {
        setError(json.error || "Veri yüklenemedi");
      }
    } catch (err) {
      console.error("Hata:", err);
      setError("Bağlantı hatası: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("tr-TR");
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "transfer": return "bg-blue-100 text-blue-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-bold text-purple-900 mb-1">Deadlock Analiz Laboratuvarı</h1>
          <p className="text-[10px] text-gray-400 uppercase tracking-wider">
            Paralel İşlem Çakışma Kontrolü
          </p>
        </div>
        <div className="flex gap-3">
          <select
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          >
            <option value={20}>Son 20 İşlem</option>
            <option value={50}>Son 50 İşlem</option>
            <option value={100}>Son 100 İşlem</option>
            <option value={200}>Son 200 İşlem</option>
          </select>
          <button
            onClick={fetchTransactions}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-purple-700 transition"
          >
            Yenile
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
          {error}
        </div>
      )}

      {/* Deadlock Sonucu */}
      {!loading && !error && (
        <div className={`mb-6 p-4 rounded-xl border ${
          deadlockCount > 0 
            ? "bg-red-50 border-red-200 text-red-700" 
            : "bg-green-50 border-green-200 text-green-700"
        }`}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{deadlockCount > 0 ? "⚠️" : "✅"}</span>
            <div>
              <p className="font-semibold">
                {deadlockCount > 0 
                  ? `${deadlockCount} adet deadlock riski tespit edildi!` 
                  : "Deadlock riski bulunmuyor."}
              </p>
              <p className="text-xs opacity-75">
                {deadlockCount > 0 
                  ? "Çapraz işlemler tespit edildi. Aynı hesaplar arasında karşılıklı transferler deadlock riski oluşturabilir." 
                  : "Sistemde karşılıklı transfer döngüsü bulunmuyor."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Deadlock Detayları */}
      {deadlocks.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">⚠️ Deadlock Riski Olan İşlemler</h2>
          <div className="space-y-3">
            {deadlocks.map((d, idx) => (
              <div key={idx} className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-orange-800">
                      İşlem #{d.transaction1} ↔ İşlem #{d.transaction2}
                    </p>
                    <p className="text-xs text-orange-600 mt-1">
                      {d.account1} → {d.account2} ({d.amount1} ₺) 
                      ve {d.account2} → {d.account1} ({d.amount2} ₺)
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Tarihler: {formatDate(d.date1)} / {formatDate(d.date2)}
                    </p>
                  </div>
                  <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-semibold">
                    DEADLOCK RİSKİ
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* İşlem Listesi */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-700">Son Transfer İşlemleri</h2>
          <p className="text-xs text-gray-400">Toplam {transactions.length} transfer işlemi</p>
        </div>
        {transactions.length === 0 ? (
          <div className="p-10 text-center text-gray-400">Henüz transfer işlemi yok.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase">ID</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase">Gönderen</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase">Alan</th>
                  <th className="text-right p-3 text-[10px] font-bold text-gray-400 uppercase">Tutar</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase">Tarih</th>
                  <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase">Durum</th>
                 </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 text-[11px] font-mono">#{t.id}</td>
                    <td className="p-3">
                      <div className="text-[11px] font-medium">{t.source_customer || "Sistem"}</div>
                      <div className="text-[9px] text-gray-400 font-mono">{t.source_account}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-[11px] font-medium">{t.target_customer || "Sistem"}</div>
                      <div className="text-[9px] text-gray-400 font-mono">{t.target_account}</div>
                    </td>
                    <td className="p-3 text-right text-[11px] font-semibold">
                      {t.amount.toLocaleString()} ₺
                    </td>
                    <td className="p-3 text-[11px] text-gray-500">
                      {formatDate(t.transaction_date)}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${getTypeColor(t.transaction_type)}`}>
                        {t.transaction_type === "transfer" ? "Transfer" : t.transaction_type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <button onClick={() => router.push("/admin")} className="mt-6 text-purple-600 text-xs">
        ← Geri Dön
      </button>
    </div>
  );
}