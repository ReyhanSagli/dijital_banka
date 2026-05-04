"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Currency {
  id: number;
  currency_code: string;
  exchange_rate: number | string;
  last_updated_at: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    profit: 0,
    totalCustomers: 0,
    totalEmployees: 0,
    activeLoans: 0
  });
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [yearlyData, setYearlyData] = useState<any[]>([]);
  const [viewType, setViewType] = useState("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) {
      router.push("/");
      return;
    }
    const parsed = JSON.parse(userData);
    if (parsed.roleId !== 1) {
      router.push("/");
      return;
    }
    setUser(parsed);
    fetchDashboardData();
    fetchCurrencies();
    fetchMonthlyData();
    fetchYearlyData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      if (json.success) {
        setStats(json.data);
      } else {
        setError(json.message);
      }
    } catch (err) {
      setError("Veriler yüklenirken hata oluştu");
    }
  };

  const fetchCurrencies = async () => {
    try {
      const res = await fetch("/api/admin/currencies");
      const json = await res.json();
      if (json.success) {
        setCurrencies(json.data);
      }
    } catch (err) {
      console.error("Döviz kuru hatası:", err);
    }
  };

  const fetchMonthlyData = async () => {
    try {
      const res = await fetch("/api/admin/monthly-stats");
      const json = await res.json();
      if (json.success) {
        setMonthlyData(json.data);
      }
    } catch (err) {
      console.error("Aylık veri hatası:", err);
    }
  };

  const fetchYearlyData = async () => {
    try {
      const res = await fetch("/api/admin/yearly-stats");
      const json = await res.json();
      if (json.success) {
        setYearlyData(json.data);
      }
    } catch (err) {
      console.error("Yıllık veri hatası:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString() + " ₺";
  };

  const getCurrencySymbol = (code: string) => {
    switch (code) {
      case "TRY": return "₺";
      case "USD": return "$";
      case "EUR": return "€";
      case "GBP": return "£";
      default: return code;
    }
  };

  const getCurrencyName = (code: string) => {
    switch (code) {
      case "TRY": return "Türk Lirası";
      case "USD": return "Dolar";
      case "EUR": return "Euro";
      case "GBP": return "Sterlin";
      default: return code;
    }
  };

  const getExchangeRate = (rate: number | string): number => {
    if (typeof rate === 'string') {
      return parseFloat(rate);
    }
    return rate;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Banka verileri yükleniyor...</div>
      </div>
    );
  }

  const currentData = viewType === "month" ? monthlyData : yearlyData;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-800 to-purple-600">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <h1 className="text-3xl md:text-4xl font-bold text-white">Hoş Geldiniz, {user?.name || "Müdür"}</h1>
          <p className="text-purple-100 text-sm mt-2">Banka Genel Durum ve Finansal Özetler</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* İstatistik Kartları */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Toplam Bakiye</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(stats.totalBalance)}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Toplam Gelir</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{formatCurrency(stats.totalIncome)}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Toplam Gider</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(stats.totalExpense)}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Net Kar</p>
            <p className={`text-2xl font-bold mt-1 ${stats.profit >= 0 ? "text-green-600" : "text-red-600"}`}>
              {formatCurrency(stats.profit)}
            </p>
          </div>
        </div>

        {/* Döviz Kurları Widget */}
        <div className="bg-white rounded-2xl shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-700">💱 Güncel Döviz Kurları</h2>
              <p className="text-xs text-gray-400 mt-1">Merkez Bankası güncel kurları</p>
            </div>
            <Link href="/admin/currencies" className="text-xs text-purple-500 hover:text-purple-600 font-medium">
              Tümünü Gör →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {currencies.filter(c => c.currency_code !== "TRY").map((curr) => (
              <div key={curr.id} className="bg-gray-50 rounded-xl p-4 text-center hover:shadow-md transition">
                <div className="text-2xl mb-1">
                  {getCurrencySymbol(curr.currency_code)}
                </div>
                <div className="text-sm font-bold text-gray-800">{getCurrencyName(curr.currency_code)}</div>
                <div className="text-xs text-gray-500 mt-1">{curr.currency_code}</div>
                <div className="text-lg font-semibold text-purple-600 mt-2">
                  {getExchangeRate(curr.exchange_rate).toFixed(4)} ₺
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  {new Date(curr.last_updated_at).toLocaleDateString("tr-TR")}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Grafik Bölümü */}
        <div className="bg-white rounded-2xl shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-700">📊 Gelir / Gider Analizi</h2>
              <p className="text-xs text-gray-400 mt-1">Bankanın aylık ve yıllık gelir/gider durumu</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setViewType("month")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  viewType === "month" 
                    ? "bg-purple-600 text-white shadow-md" 
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                Aylık
              </button>
              <button
                onClick={() => setViewType("year")}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  viewType === "year" 
                    ? "bg-purple-600 text-white shadow-md" 
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                Yıllık
              </button>
            </div>
          </div>

          {currentData.filter(d => d.income > 0 || d.expense > 0).length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p>Henüz işlem verisi bulunmuyor.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {currentData.map((item, idx) => {
                if (item.income === 0 && item.expense === 0) return null;
                
                const maxValue = Math.max(...currentData.filter(d => d.income > 0 || d.expense > 0).flatMap(d => [d.income, d.expense]), 1);
                const incomePercent = (item.income / maxValue) * 100;
                const expensePercent = (item.expense / maxValue) * 100;
                
                return (
                  <div key={idx} className="group">
                    <div className="flex items-center gap-3 mb-1">
                      <div className="w-12 text-sm font-semibold text-gray-700">{item.label}</div>
                      <div className="flex-1">
                        <div className="relative h-10 bg-gray-100 rounded-xl overflow-hidden shadow-inner">
                          {/* Gelir Barı */}
                          {item.income > 0 && (
                            <div
                              className="absolute left-0 top-0 h-full bg-gradient-to-r from-green-400 to-green-500 rounded-l-xl transition-all duration-500 flex items-center justify-end px-3"
                              style={{ width: `${incomePercent}%` }}
                            >
                              <span className="text-xs font-bold text-white drop-shadow-md">
                                {incomePercent > 12 ? `+${item.income.toLocaleString()} ₺` : ''}
                              </span>
                            </div>
                          )}
                          {/* Gider Barı */}
                          {item.expense > 0 && (
                            <div
                              className="absolute top-0 h-full bg-gradient-to-r from-red-400 to-red-500 rounded-r-xl transition-all duration-500 flex items-center justify-start px-3"
                              style={{ left: `${incomePercent}%`, width: `${expensePercent}%` }}
                            >
                              <span className="text-xs font-bold text-white drop-shadow-md">
                                {expensePercent > 12 ? `-${item.expense.toLocaleString()} ₺` : ''}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="w-36 text-right space-x-2">
                        {item.income > 0 && (
                          <span className="inline-flex items-center px-2 py-1 rounded-lg bg-green-50 text-green-600 text-xs font-medium">
                            ↑ {item.income.toLocaleString()} ₺
                          </span>
                        )}
                        {item.expense > 0 && (
                          <span className="inline-flex items-center px-2 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-medium">
                            ↓ {item.expense.toLocaleString()} ₺
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* İkinci Sıra Kartlar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Toplam Müşteri</p>
                <p className="text-2xl font-bold text-purple-600 mt-1">{stats.totalCustomers}</p>
              </div>
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-lg">👥</span>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Aktif Temsilci</p>
                <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.totalEmployees}</p>
              </div>
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-lg">💼</span>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 hover:shadow-lg transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Aktif Krediler</p>
                <p className="text-2xl font-bold text-orange-600 mt-1">{stats.activeLoans}</p>
              </div>
              <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                <span className="text-lg">📊</span>
              </div>
            </div>
          </div>
        </div>

        {/* Hızlı İşlem Butonları */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link href="/admin/users" className="bg-purple-100 hover:bg-purple-200 text-purple-700 p-4 rounded-xl text-center transition group">
            <div className="text-xl mb-1 group-hover:scale-110 transition">👥</div>
            <div className="text-sm font-semibold">Kullanıcılar</div>
          </Link>
          <Link href="/admin/transactions" className="bg-blue-100 hover:bg-blue-200 text-blue-700 p-4 rounded-xl text-center transition group">
            <div className="text-xl mb-1 group-hover:scale-110 transition">📊</div>
            <div className="text-sm font-semibold">Tüm İşlemler</div>
          </Link>
          <Link href="/admin/currencies" className="bg-green-100 hover:bg-green-200 text-green-700 p-4 rounded-xl text-center transition group">
            <div className="text-xl mb-1 group-hover:scale-110 transition">💱</div>
            <div className="text-sm font-semibold">Döviz Kurları</div>
          </Link>
          <Link href="/admin/rates" className="bg-orange-100 hover:bg-orange-200 text-orange-700 p-4 rounded-xl text-center transition group">
            <div className="text-xl mb-1 group-hover:scale-110 transition">📈</div>
            <div className="text-sm font-semibold">Faiz Oranları</div>
          </Link>
        </div>
      </div>
    </div>
  );
}