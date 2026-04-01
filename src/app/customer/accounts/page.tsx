"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Account {
  id: number;
  currency_id: number;
  balance: number;
  is_active: boolean;
  created_at: string;
  currency_code?: string;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const res = await fetch("/api/customer/accounts");
      const json = await res.json();
      if (json.success) {
        setAccounts(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const requestCloseAccount = async (accountId: number, balance: number) => {
    if (balance > 0) {
      alert("Bakiyesi sıfır olmayan hesap kapatılamaz!");
      return;
    }
    if (!confirm("Bu hesabı kapatmak istediğinize emin misiniz?")) return;

    try {
      const res = await fetch("/api/customer/accounts/close", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId })
      });
      const json = await res.json();
      if (json.success) {
        alert("Hesap kapatma talebiniz iletildi.");
        fetchAccounts();
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("İşlem hatası");
    }
  };

  const getCurrencySymbol = (currencyId: number) => {
    const symbols: { [key: number]: string } = {
      1: "₺",  // TRY
      2: "$",  // USD
      3: "€",  // EUR
      4: "£"   // GBP
    };
    return symbols[currencyId] || "₺";
  };

  if (loading) {
    return <div className="p-8 text-center">Yükleniyor...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-purple-900">Hesaplarım</h1>
        <Link
          href="/customer/account/new"
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700"
        >
          + Yeni Hesap Aç
        </Link>
      </div>

      {accounts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl">
          <p className="text-gray-400">Henüz hesabınız yok.</p>
          <Link href="/customer/account/new" className="text-purple-600 mt-2 inline-block">
            Yeni hesap açın
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {accounts.map((acc) => (
            <div key={acc.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-gray-500">Hesap ID</p>
                  <p className="font-mono font-semibold">#{acc.id}</p>
                  <p className="text-sm text-gray-500 mt-2">Para Birimi</p>
                  <p className="font-semibold">{getCurrencySymbol(acc.currency_id)}</p>
                  <p className="text-sm text-gray-500 mt-2">Durum</p>
                  <p className={`text-sm font-semibold ${acc.is_active ? "text-green-600" : "text-red-600"}`}>
                    {acc.is_active ? "Aktif" : "Pasif"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Bakiye</p>
                  <p className={`text-2xl font-bold ${acc.balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {acc.balance.toLocaleString()} {getCurrencySymbol(acc.currency_id)}
                  </p>
                  {acc.is_active && (
                    <button
                      onClick={() => requestCloseAccount(acc.id, acc.balance)}
                      className="mt-2 text-xs text-red-500 hover:text-red-700"
                    >
                      Hesabı Kapat
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => router.push("/customer")}
        className="mt-6 text-purple-600"
      >
        ← Geri Dön
      </button>
    </div>
  );
}