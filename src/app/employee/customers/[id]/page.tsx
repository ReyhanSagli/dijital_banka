"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";

interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  tc_no: string;
}

interface Account {
  id: number;
  currency_code: string;
  balance: number;
  is_active: boolean;
  account_number: string;
}

interface Transaction {
  id: number;
  transaction_type: string;
  display_type: string;
  amount: number;
  amount_display: string;
  is_positive: boolean;
  transaction_date: string;
  source_balance_after: number | null;
  target_balance_after: number | null;
  currency_symbol: string;
}

interface Request {
  id: number;
  type: string;
  amount: number;
  term_months: number;
  status: string;
  created_at: string;
  approved_at: string;
}

export default function CustomerDetailPage() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [activeTab, setActiveTab] = useState("accounts");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  useEffect(() => {
    if (!id) {
      setError("Müşteri ID bulunamadı");
      setLoading(false);
      return;
    }
    
    const customerId = parseInt(id);
    if (isNaN(customerId)) {
      setError("Geçersiz müşteri ID");
      setLoading(false);
      return;
    }
    
    fetchCustomerData(customerId);
  }, [id]);

  const fetchCustomerData = async (customerId: number) => {
    setLoading(true);
    setError("");
    try {
      console.log("Müşteri detayları yükleniyor, ID:", customerId);
      
      const customerRes = await fetch(`/api/employee/customers/${customerId}`);
      const customerJson = await customerRes.json();
      
      if (!customerJson.success) {
        setError(customerJson.message || "Müşteri bulunamadı");
        setLoading(false);
        return;
      }
      
      setCustomer(customerJson.data);
      
      const [accountsRes, transactionsRes, requestsRes] = await Promise.all([
        fetch(`/api/employee/customers/${customerId}/accounts`),
        fetch(`/api/employee/customers/${customerId}/transactions`),
        fetch(`/api/employee/customers/${customerId}/requests`)
      ]);
      
      const accountsJson = await accountsRes.json();
      const transactionsJson = await transactionsRes.json();
      const requestsJson = await requestsRes.json();
      
      if (accountsJson.success) setAccounts(accountsJson.data || []);
      if (transactionsJson.success) setTransactions(transactionsJson.data || []);
      if (requestsJson.success) setRequests(requestsJson.data || []);
      
    } catch (err) {
      console.error("Hata:", err);
      setError("Veriler yüklenirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const getCurrencySymbol = (code: string) => {
    switch (code) {
      case "TRY": return "₺";
      case "USD": return "$";
      case "EUR": return "€";
      case "GBP": return "£";
      default: return "₺";
    }
  };

  const getRequestTypeText = (type: string) => {
    switch (type) {
      case "account_open": return "Hesap Açma";
      case "account_close": return "Hesap Kapatma";
      case "loan": return "Kredi Talebi";
      default: return type;
    }
  };

  const getRequestStatusText = (status: string) => {
    switch (status) {
      case "pending": return "Beklemede";
      case "approved": return "Onaylandı";
      case "rejected": return "Reddedildi";
      default: return status;
    }
  };

  const getRequestStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-orange-100 text-orange-700";
      case "approved": return "bg-green-100 text-green-700";
      case "rejected": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Müşteri bilgileri yükleniyor...</div>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-600">{error || "Müşteri bulunamadı"}</p>
          <button
            onClick={() => router.push("/employee/customers")}
            className="mt-4 text-purple-600 hover:text-purple-700"
          >
            ← Müşteri Listesine Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Müşteri Bilgileri Header */}
      <div className="bg-gradient-to-r from-purple-800 to-purple-600 rounded-2xl p-6 mb-6 text-white">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold">{customer.first_name} {customer.last_name}</h1>
            <p className="text-purple-200 mt-1">{customer.email}</p>
            <p className="text-purple-200 text-sm mt-2">{customer.phone || "Telefon yok"}</p>
            <p className="text-purple-200 text-sm">{customer.address || "Adres yok"}</p>
            <p className="text-purple-200 text-sm mt-2">TC: {customer.tc_no || "Belirtilmemiş"}</p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/employee/customers/${id}/edit`}
              className="px-4 py-2 bg-white text-purple-700 rounded-lg text-sm font-semibold hover:bg-gray-100 transition"
            >
              Bilgileri Düzenle
            </Link>
            <button
              onClick={() => router.push("/employee/customers")}
              className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-semibold hover:bg-purple-400 transition"
            >
              Geri
            </button>
          </div>
        </div>
      </div>

      {/* Tab Menü */}
      <div className="flex gap-2 border-b mb-6">
        <button
          onClick={() => setActiveTab("accounts")}
          className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition ${
            activeTab === "accounts"
              ? "bg-white text-purple-700 border-b-2 border-purple-700"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          🏦 Hesaplar ({accounts.length})
        </button>
        <button
          onClick={() => setActiveTab("transactions")}
          className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition ${
            activeTab === "transactions"
              ? "bg-white text-purple-700 border-b-2 border-purple-700"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          📊 İşlem Geçmişi ({transactions.length})
        </button>
        <button
          onClick={() => setActiveTab("requests")}
          className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition ${
            activeTab === "requests"
              ? "bg-white text-purple-700 border-b-2 border-purple-700"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          📋 Talepler ({requests.length})
        </button>
      </div>

      {/* Hesaplar Tablosu */}
      {activeTab === "accounts" && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {accounts.length === 0 ? (
            <div className="p-8 text-center text-gray-400">Henüz hesabı yok</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Hesap No</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Para Birimi</th>
                    <th className="text-right p-4 text-sm font-medium text-gray-500">Bakiye</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((acc, index) => (
                    <tr key={`account-${acc.id}-${index}`} className="border-b hover:bg-gray-50">
                      <td className="p-4 text-sm font-mono">{acc.account_number || `#${acc.id}`}</td>
                      <td className="p-4 text-sm">{acc.currency_code}</td>
                      <td className="p-4 text-sm text-right font-semibold text-green-600">
                        {acc.balance.toLocaleString()} {getCurrencySymbol(acc.currency_code)}
                      </td>
                      <td className="p-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          acc.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        }`}>
                          {acc.is_active ? "Aktif" : "Pasif"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* İşlem Geçmişi Tablosu - Türkçe işlem isimleri */}
      {activeTab === "transactions" && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-gray-400">Henüz işlem yok</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Tarih</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">İşlem Tipi</th>
                    <th className="text-right p-4 text-sm font-medium text-gray-500">Tutar</th>
                    <th className="text-right p-4 text-sm font-medium text-gray-500">Bakiye</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t, index) => (
                    <tr key={`transaction-${t.id}-${index}`} className="border-b hover:bg-gray-50">
                      <td className="p-4 text-sm">
                        {new Date(t.transaction_date).toLocaleString("tr-TR")}
                      </td>
                      <td className="p-4 text-sm">
                        <span className={t.is_positive ? "text-green-600" : "text-red-600"}>
                          {t.display_type}
                        </span>
                      </td>
                      <td className={`p-4 text-sm text-right font-semibold ${t.is_positive ? "text-green-600" : "text-red-600"}`}>
                        {t.is_positive ? "+" : "-"} {Math.abs(t.amount).toLocaleString()} {t.currency_symbol}
                      </td>
                      <td className="p-4 text-sm text-right">
                        {(t.source_balance_after || t.target_balance_after)?.toLocaleString()} {t.currency_symbol}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Talepler Tablosu */}
      {activeTab === "requests" && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {requests.length === 0 ? (
            <div className="p-8 text-center text-gray-400">Henüz talep yok</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Tarih</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Talep Tipi</th>
                    <th className="text-right p-4 text-sm font-medium text-gray-500">Tutar</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-500">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req, index) => (
                    <tr key={`request-${req.id}-${index}`} className="border-b hover:bg-gray-50">
                      <td className="p-4 text-sm">{new Date(req.created_at).toLocaleDateString("tr-TR")}</td>
                      <td className="p-4 text-sm">{getRequestTypeText(req.type)}</td>
                      <td className="p-4 text-sm text-right">{req.amount?.toLocaleString() || "-"} ₺</td>
                      <td className="p-4 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs ${getRequestStatusColor(req.status)}`}>
                          {getRequestStatusText(req.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <button onClick={() => router.push("/employee/customers")} className="mt-6 text-purple-600 hover:text-purple-700">
        ← Tüm Müşteriler
      </button>
    </div>
  );
}