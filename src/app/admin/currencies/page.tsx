"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Currency {
  id: number;
  currency_code: string;
  exchange_rate: number;
  last_updated_at: string;
}

export default function CurrenciesPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchCurrencies();
  }, []);

  const fetchCurrencies = async () => {
    try {
      const res = await fetch("/api/admin/currencies");
      const json = await res.json();
      if (json.success) {
        setCurrencies(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const updateRates = async () => {
    setUpdating(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/currencies/update", {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        setMessage("✅ " + json.message);
        fetchCurrencies();
      } else {
        setMessage("❌ " + json.message);
      }
    } catch (err) {
      setMessage("❌ Bağlantı hatası");
    } finally {
      setUpdating(false);
    }
  };

  const updateRate = async (currencyCode: string, newRate: number) => {
    try {
      const res = await fetch("/api/admin/currencies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currencyCode, exchangeRate: newRate })
      });
      const json = await res.json();
      if (json.success) {
        setMessage("✅ " + json.message);
        fetchCurrencies();
      } else {
        setMessage("❌ " + json.message);
      }
    } catch (err) {
      setMessage("❌ Güncelleme hatası");
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Yükleniyor...</div>;
  }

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
      case "USD": return "Amerikan Doları";
      case "EUR": return "Euro";
      case "GBP": return "İngiliz Sterlini";
      default: return code;
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-purple-900">Döviz Kuru Yönetimi</h1>
          <p className="text-gray-500 text-sm mt-1">Merkez Bankası'ndan güncel kurlar</p>
        </div>
        <button
          onClick={updateRates}
          disabled={updating}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
        >
          {updating ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Güncelleniyor...
            </>
          ) : (
            <>
              <span>🔄</span>
              Merkez Bankası'ndan Güncelle
            </>
          )}
        </button>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
          {message}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-4 text-sm font-medium text-gray-500">Para Birimi</th>
              <th className="text-left p-4 text-sm font-medium text-gray-500">Kod</th>
              <th className="text-right p-4 text-sm font-medium text-gray-500">Kur (₺)</th>
              <th className="text-left p-4 text-sm font-medium text-gray-500">Son Güncelleme</th>
              <th className="text-left p-4 text-sm font-medium text-gray-500">İşlem</th>
             </tr>
          </thead>
          <tbody>
            {currencies.map((curr) => (
              <tr key={curr.id} className="border-b hover:bg-gray-50">
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{getCurrencySymbol(curr.currency_code)}</span>
                    <span className="font-semibold">{getCurrencyName(curr.currency_code)}</span>
                  </div>
                </td>
                <td className="p-4">
                  <span className="font-mono text-sm">{curr.currency_code}</span>
                </td>
                <td className="p-4 text-right">
                  <input
                    type="number"
                    step="0.0001"
                    className="w-32 p-2 border border-gray-300 rounded-lg text-right"
                    value={curr.exchange_rate}
                    onChange={(e) => {
                      const newRate = parseFloat(e.target.value);
                      const newCurrencies = currencies.map(c => 
                        c.id === curr.id ? { ...c, exchange_rate: newRate } : c
                      );
                      setCurrencies(newCurrencies);
                    }}
                  />
                </td>
                <td className="p-4 text-sm text-gray-500">
                  {new Date(curr.last_updated_at).toLocaleString("tr-TR")}
                </td>
                <td className="p-4">
                  <button
                    onClick={() => updateRate(curr.currency_code, curr.exchange_rate)}
                    className="px-3 py-1 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700"
                  >
                    Kaydet
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-700">
          💡 <strong>Bilgi:</strong> "Merkez Bankası'ndan Güncelle" butonu TCMB'nin güncel döviz kurlarını çeker.
          Dilerseniz kurları manuel olarak da düzenleyip kaydedebilirsiniz.
        </p>
      </div>

      <button onClick={() => router.push("/admin")} className="mt-6 text-purple-600">
        ← Geri Dön
      </button>
    </div>
  );
}