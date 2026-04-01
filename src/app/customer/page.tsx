"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function CustomerDashboard() {
  const [stats, setStats] = useState({
    totalBalance: 0,
    monthlyPayment: 0
  });
  const [accounts, setAccounts] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) {
      router.push("/");
      return;
    }
    const parsed = JSON.parse(userData);
    if (parsed.roleId !== 3) {
      router.push("/");
      return;
    }
    setUser(parsed);
    fetchStats();
    fetchAccounts();
    fetchRecentTransactions();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/customer/stats");
      const json = await res.json();
      if (json.success) {
        setStats(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    }
  };

  const fetchAccounts = async () => {
    try {
      const res = await fetch("/api/customer/accounts");
      const json = await res.json();
      if (json.success) {
        setAccounts(json.data);
      }
    } catch (err) {
      console.error("Hesaplar yüklenirken hata:", err);
    }
  };

  const fetchRecentTransactions = async () => {
    try {
      const res = await fetch("/api/customer/statements?limit=5");
      const json = await res.json();
      if (json.success) {
        setRecentTransactions(json.data.slice(0, 5));
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const getCurrencySymbol = (currencyCode: string) => {
    switch (currencyCode) {
      case "TRY": return "₺";
      case "USD": return "$";
      case "EUR": return "€";
      case "GBP": return "£";
      default: return "₺";
    }
  };

  const getTypeText = (type: string, isSender?: boolean) => {
    if (type === "deposit") return "Para Yatırma";
    if (type === "withdraw") return "Para Çekme";
    if (type === "transfer") {
      return isSender ? "Para Gönderimi" : "Para Alımı";
    }
    return "İşlem";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Hesap bilgileriniz yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Hoş Geldiniz Banner */}
      <div className="bg-gradient-to-r from-purple-800 to-purple-600">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <h1 className="text-3xl md:text-4xl font-bold text-purple-100">Merhaba, {user?.name || "Değerli Müşterimiz"}</h1>
          <p className="text-purple-100 text-sm mt-2">Basil Bank ailesi olarak size en iyi hizmeti sunmaktan mutluluk duyarız.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* İstatistik Kartları - 2 kart (Kredi Borcu kaldırıldı) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Toplam Bakiye</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{stats.totalBalance.toLocaleString()} ₺</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Aylık Ödeme</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">{stats.monthlyPayment.toLocaleString()} ₺</p>
          </div>
        </div>

        {/* Hızlı İşlem Butonları */}
        <div className="flex gap-4 mb-10">
          <Link 
            href="/customer/transactions?type=deposit" 
            className="flex-1 bg-white border-2 border-green-500 hover:bg-green-50 text-gray-700 py-3 rounded-xl text-center transition-all duration-300 group"
          >
            <div className="text-2xl mb-0.5 group-hover:scale-110 transition-transform">💵</div>
            <div className="text-sm font-semibold">Para Yatır</div>
          </Link>
          <Link 
            href="/customer/transactions?type=withdraw" 
            className="flex-1 bg-white border-2 border-red-500 hover:bg-red-50 text-gray-700 py-3 rounded-xl text-center transition-all duration-300 group"
          >
            <div className="text-2xl mb-0.5 group-hover:scale-110 transition-transform">💸</div>
            <div className="text-sm font-semibold">Para Çek</div>
          </Link>
        </div>

        {/* İki Kolonlu Bölüm */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Hesaplarım */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300">
            <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-semibold text-gray-700">🏦 Hesaplarım</h2>
              <Link href="/customer/accounts" className="text-xs text-purple-500 hover:text-purple-600 font-medium">Tümünü Gör →</Link>
            </div>
            <div className="p-5">
              {accounts.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-400 text-sm">Henüz hesabınız yok</p>
                  <Link href="/customer/account/new" className="text-sm text-purple-500 hover:text-purple-600 mt-2 inline-block font-medium">
                    + Yeni Hesap Aç
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {accounts.map((acc) => (
                    <div key={acc.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition">
                      <div>
                        <p className="font-semibold text-gray-800">
                          {acc.currency_code} Hesabı
                        </p>
                        <p className="text-xs text-gray-400">
                          {acc.is_active ? "Aktif" : "Pasif"}
                        </p>
                      </div>
                      <p className="text-lg font-bold text-green-600">
                        {acc.balance.toLocaleString()} {getCurrencySymbol(acc.currency_code)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Son İşlemler */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300">
            <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-semibold text-gray-700">🔄 Son İşlemler</h2>
              <Link href="/customer/statements" className="text-xs text-purple-500 hover:text-purple-600 font-medium">Tümünü Gör →</Link>
            </div>
            <div className="divide-y divide-gray-50">
              {recentTransactions.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-sm">Henüz işlem yapılmamış</div>
              ) : (
                recentTransactions.map((t, idx) => {
                  const isSender = t.is_sender === true;
                  const currencySymbol = t.currency_symbol || "₺";
                  const amount = t.amount || 0;
                  return (
                    <div key={idx} className="px-5 py-4 hover:bg-gray-50 transition">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {getTypeText(t.transaction_type, isSender)}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {new Date(t.transaction_date).toLocaleDateString("tr-TR")}
                          </p>
                        </div>
                        <p className={`font-semibold text-sm whitespace-nowrap ml-4 ${
                          t.transaction_type === "deposit" || (t.transaction_type === "transfer" && !isSender) ? "text-green-600" : "text-red-600"
                        }`}>
                          {t.transaction_type === "deposit" || (t.transaction_type === "transfer" && !isSender) ? "+" : "-"} 
                          {amount.toLocaleString()} {currencySymbol}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Mail Talep Butonu */}
        <div className="mt-8 flex justify-end">
          <Link 
            href="/customer/export" 
            className="bg-white border border-gray-200 hover:border-purple-300 hover:bg-purple-50 text-gray-600 hover:text-purple-600 px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all duration-300 text-sm font-medium shadow-sm"
          >
            <span className="text-base">📧</span>
            Hesap Hareketlerini E-Posta ile Talep Et
          </Link>
        </div>
      </div>
    </div>
  );
}