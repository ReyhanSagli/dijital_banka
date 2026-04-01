"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Request {
  id: number;
  type: string;
  customer_name: string;
  amount: number;
  term_months: number;
  status: string;
  created_at: string;
}

export default function EmployeeRequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const res = await fetch("/api/employee/requests");
      const json = await res.json();
      if (json.success) {
        setRequests(json.data);
      } else {
        setError(json.message);
      }
    } catch (err) {
      setError("Bağlantı hatası");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    if (!confirm("Bu talebi onaylamak istediğinize emin misiniz?")) return;
    
    try {
      const res = await fetch(`/api/employee/requests/${id}/approve`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        alert("Talep onaylandı");
        setRequests(requests.filter(r => r.id !== id));
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("Onaylama hatası");
    }
  };

  const handleReject = async (id: number) => {
    if (!confirm("Bu talebi reddetmek istediğinize emin misiniz?")) return;
    
    try {
      const res = await fetch(`/api/employee/requests/${id}/reject`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        alert("Talep reddedildi");
        setRequests(requests.filter(r => r.id !== id));
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("Reddetme hatası");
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Talepler yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-purple-900 mb-2">Onay Havuzu</h1>
      <p className="text-gray-500 text-sm mb-6">Müşterilerden gelen bekleyen talepler</p>

      {error && (
        <div className="mb-6 p-4 bg-red-50 rounded-lg text-red-500 text-sm">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <p className="text-gray-400">Bekleyen talep bulunmuyor.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <span className={`inline-block px-2 py-1 text-xs rounded-lg ${
                    req.type === 'account_open' ? 'bg-blue-100 text-blue-700' :
                    req.type === 'account_close' ? 'bg-red-100 text-red-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {getTypeText(req.type)}
                  </span>
                  <h3 className="font-semibold text-gray-800 mt-2">{req.customer_name}</h3>
                  {req.amount > 0 && (
                    <p className="text-sm text-gray-600 mt-1">
                      Tutar: {req.amount.toLocaleString()} ₺
                    </p>
                  )}
                  {req.term_months > 0 && (
                    <p className="text-sm text-gray-600">
                      Vade: {req.term_months} Ay
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    Talep Tarihi: {new Date(req.created_at).toLocaleDateString("tr-TR")}
                  </p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleApprove(req.id)}
                    className="px-4 py-2 bg-green-600 text-bg-green-600 rounded-lg text-sm font-semibold hover:bg-green-700 transition shadow-sm"
                  >
                    ✅ Onayla
                  </button>
                  <button
                    onClick={() => handleReject(req.id)}
                    className="px-4 py-2 bg-red-600 text-bg-red-600 rounded-lg text-sm font-semibold hover:bg-red-700 transition shadow-sm"
                  >
                    ❌ Reddet
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => router.push("/employee")} className="mt-6 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}