"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NewAccountPage() {
  const [currency, setCurrency] = useState("TRY");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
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
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/customer/accounts/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency })
      });
      const json = await res.json();
      
      if (json.success) {
        setMessage("✅ " + json.message);
        setTimeout(() => {
          router.push("/customer/accounts");
        }, 2000);
      } else {
        setMessage("❌ " + json.message);
      }
    } catch (err) {
      setMessage("❌ Bağlantı hatası, lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Yeni Hesap Aç</h1>

      <div className="bg-white rounded-xl shadow-sm p-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Para Birimi</label>
            <select
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="TRY">Türk Lirası (TRY)</option>
              <option value="USD">Dolar (USD)</option>
              <option value="EUR">Euro (EUR)</option>
              <option value="GBP">Sterlin (GBP)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
          >
            {loading ? "Hesap Açılıyor..." : "Hesap Aç"}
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