"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoanRequestPage() {
  const [amount, setAmount] = useState("");
  const [term, setTerm] = useState(12);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  // Hydration hatasını önlemek için
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/customer/loans/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(amount),
          termMonths: term
        })
      });
      
      const json = await res.json();
      console.log("Kredi talebi yanıtı:", json);
      
      if (json.success) {
        setMessage("✅ " + json.message);
        setTimeout(() => {
          router.push("/customer");
        }, 2000);
      } else {
        setMessage("❌ " + json.message);
      }
    } catch (err: any) {
      console.error("Hata:", err);
      setMessage("❌ Bağlantı hatası, lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  // Sayı formatlama - sadece client'ta çalışır
  const formatNumber = (num: number) => {
    return num.toLocaleString('tr-TR');
  };

  const displayAmount = amount ? parseFloat(amount) : 10000;
  const displayTerm = term;
  const monthlyPayment = displayAmount / displayTerm;

  // Server render'ında basit sayı göster, client mount olunca formatlı göster
  if (!mounted) {
    return (
      <div className="max-w-md mx-auto p-6">
        <h1 className="text-2xl font-bold text-purple-900 mb-6">Kredi Talep Et</h1>
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="animate-pulse">
            <div className="h-10 bg-gray-200 rounded mb-4"></div>
            <div className="h-10 bg-gray-200 rounded mb-4"></div>
            <div className="h-20 bg-gray-200 rounded mb-4"></div>
            <div className="h-12 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Kredi Talep Et</h1>

      <div className="bg-white rounded-xl shadow-sm p-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Kredi Tutarı (₺)</label>
            <input
              type="number"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              min="1000"
              step="1000"
              placeholder="Örn: 10000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Vade (Ay)</label>
            <select
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={term}
              onChange={(e) => setTerm(parseInt(e.target.value))}
            >
              <option value={6}>6 Ay</option>
              <option value={12}>12 Ay</option>
              <option value={24}>24 Ay</option>
              <option value={36}>36 Ay</option>
            </select>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Örnek hesaplama:</p>
            <p className="text-xs text-gray-500 mt-1">
              {formatNumber(displayAmount)} ₺ kredi, {displayTerm} ay vade ile 
              aylık yaklaşık {formatNumber(Math.round(monthlyPayment))} ₺ ödeme planlanır.
              (Faiz oranı banka tarafından belirlenecektir)
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
          >
            {loading ? "Talep Gönderiliyor..." : "Kredi Talebi Gönder"}
          </button>
        </form>
      </div>

      <button
        onClick={() => router.push("/customer")}
        className="mt-4 text-purple-600 hover:text-purple-700"
      >
        ← Geri Dön
      </button>
    </div>
  );
}