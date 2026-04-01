"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Request {
  id: number;
  type: string;  // request_type yerine type
  amount: number;
  term_months: number;
  status: string;
  created_at: string;
  approved_at: string;
}

export default function CustomerRequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await fetch("/api/customer/requests");
      const json = await res.json();
      if (json.success) {
        setRequests(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case "account_open": return "Hesap Açma";
      case "account_close": return "Hesap Kapatma";
      case "loan": return "Kredi Talebi";
      default: return type;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "pending": return "Beklemede";
      case "approved": return "Onaylandı";
      case "rejected": return "Reddedildi";
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "text-orange-500 bg-orange-50";
      case "approved": return "text-green-500 bg-green-50";
      case "rejected": return "text-red-500 bg-red-50";
      default: return "text-gray-500 bg-gray-50";
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Yükleniyor...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Taleplerim</h1>

      {requests.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl">
          <p className="text-gray-400">Henüz talebiniz bulunmuyor.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-gray-500">Talep Tipi</p>
                  <p className="font-semibold">{getTypeText(req.type)}</p>
                  {req.amount > 0 && (
                    <>
                      <p className="text-sm text-gray-500 mt-2">Tutar</p>
                      <p className="font-semibold">{req.amount.toLocaleString()} ₺</p>
                    </>
                  )}
                  {req.term_months > 0 && (
                    <>
                      <p className="text-sm text-gray-500 mt-2">Vade</p>
                      <p className="font-semibold">{req.term_months} Ay</p>
                    </>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Durum</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(req.status)}`}>
                    {getStatusText(req.status)}
                  </span>
                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(req.created_at).toLocaleDateString("tr-TR")}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => router.push("/customer")} className="mt-6 text-purple-600">
        ← Geri Dön
      </button>
    </div>
  );
}