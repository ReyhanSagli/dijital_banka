"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ExportPage() {
  const [filterType, setFilterType] = useState("month");
  const [filterValue, setFilterValue] = useState("3");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) {
      router.push("/");
    }
  }, [router]);

  const handleExportMail = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/customer/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filterType, filterValue })
      });

      const json = await res.json();
      
      if (json.success) {
        setMessage("✅ " + json.message);
      } else {
        setMessage("❌ Hata: " + (json.error || "İşlem başarısız."));
      }
    } catch (err) {
      setMessage("❌ Sunucuya bağlanılamadı.");
    } finally {
      setLoading(false);
    }
  };

  const getFilterLabel = () => {
    if (filterType === "month") {
      return `${filterValue} Ay`;
    } else if (filterType === "transaction") {
      return `Son ${filterValue} İşlem`;
    }
    return "";
  };

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Hesap Hareketlerini Talep Et</h1>

      <div className="bg-white rounded-xl shadow-sm p-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Filtre Tipi</label>
          <select
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="month">Tarih Aralığı (Ay bazında)</option>
            <option value="transaction">İşlem Sayısı</option>
          </select>
        </div>

        {filterType === "month" ? (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Dönem Seçin</label>
            <select
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
            >
              <option value="1">Son 1 Ay</option>
              <option value="3">Son 3 Ay</option>
              <option value="6">Son 6 Ay</option>
              <option value="12">Son 1 Yıl</option>
              <option value="24">Son 2 Yıl</option>
              <option value="all">Tüm Zamanlar</option>
            </select>
          </div>
        ) : (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">İşlem Sayısı</label>
            <select
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
            >
              <option value="5">Son 5 İşlem</option>
              <option value="10">Son 10 İşlem</option>
              <option value="20">Son 20 İşlem</option>
              <option value="50">Son 50 İşlem</option>
              <option value="100">Son 100 İşlem</option>
              <option value="all">Tüm İşlemler</option>
            </select>
          </div>
        )}

        <button
          onClick={handleExportMail}
          disabled={loading}
          className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Gönderiliyor...
            </>
          ) : (
            <>
              <span>📧</span>
              {getFilterLabel()} Raporu E-Posta ile Gönder
            </>
          )}
        </button>

        <p className="text-xs text-gray-400 text-center mt-4">
          Hesap hareketleriniz Excel formatında e-posta adresinize gönderilecektir.
        </p>
      </div>

      <button onClick={() => router.push("/customer")} className="mt-4 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}