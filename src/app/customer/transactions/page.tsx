"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface Account {
  id: number;
  account_number: string;
  currency_code: string;
  balance: number;
  is_active: boolean;
}

export default function TransactionsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [fromAccount, setFromAccount] = useState("");
  const [transferType, setTransferType] = useState<"self" | "other">("self");
  const [targetAccountNumber, setTargetAccountNumber] = useState("");
  const [targetAccountId, setTargetAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("transfer");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetType = searchParams.get("type");

  useEffect(() => {
    if (presetType === "deposit" || presetType === "withdraw") {
      setType(presetType);
      setTransferType("self");
    }
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const res = await fetch("/api/customer/accounts");
      const json = await res.json();
      if (json.success) {
        setAccounts(json.data.filter((a: Account) => a.is_active));
        if (json.data.length > 0) {
          setFromAccount(json.data[0].id.toString());
        }
      }
    } catch (err) {
      console.error("Hata:", err);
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

  const getCurrencyName = (currencyCode: string) => {
    switch (currencyCode) {
      case "TRY": return "TL";
      case "USD": return "USD";
      case "EUR": return "EUR";
      case "GBP": return "GBP";
      default: return currencyCode;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      let toAccountId = null;

      if (transferType === "self") {
        toAccountId = parseInt(targetAccountId);
      } else {
        const findRes = await fetch("/api/customer/find-account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accountNumber: targetAccountNumber })
        });
        const findJson = await findRes.json();
        
        if (!findJson.success) {
          setMessage("❌ " + findJson.message);
          setLoading(false);
          return;
        }
        toAccountId = findJson.accountId;
      }

      const res = await fetch("/api/customer/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromAccountId: parseInt(fromAccount),
          toAccountId: toAccountId,
          amount: parseFloat(amount),
          type
        })
      });

      const json = await res.json();
      if (json.success) {
        const selectedAcc = accounts.find(a => a.id.toString() === fromAccount);
        const currencySymbol = getCurrencySymbol(selectedAcc?.currency_code || "TRY");
        setMessage(`✅ ${json.message} Yeni bakiye: ${json.newBalance?.toLocaleString()} ${currencySymbol}`);
        setAmount("");
        setTargetAccountNumber("");
        setTargetAccountId("");
        fetchAccounts();
      } else {
        setMessage(`❌ ${json.message}`);
      }
    } catch (err) {
      setMessage("❌ Bağlantı hatası, lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const selectedAccount = accounts.find(a => a.id.toString() === fromAccount);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">
        {type === "deposit" ? "Para Yatır" : type === "withdraw" ? "Para Çek" : "Para Transferi"}
      </h1>

      <div className="bg-white rounded-xl shadow-sm p-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gönderen Hesap */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Gönderen Hesap</label>
            <select
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={fromAccount}
              onChange={(e) => setFromAccount(e.target.value)}
              required
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.account_number} - {getCurrencyName(acc.currency_code)} ({acc.balance.toLocaleString()} {getCurrencySymbol(acc.currency_code)})
                </option>
              ))}
            </select>
          </div>

          {/* Transfer Tipi */}
          {type === "transfer" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Transfer Tipi</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="self"
                    checked={transferType === "self"}
                    onChange={() => setTransferType("self")}
                    className="w-4 h-4 text-purple-600"
                  />
                  <span className="text-sm">Kendi Hesaplarım Arasında</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    value="other"
                    checked={transferType === "other"}
                    onChange={() => setTransferType("other")}
                    className="w-4 h-4 text-purple-600"
                  />
                  <span className="text-sm">Başka Bir Hesaba</span>
                </label>
              </div>
            </div>
          )}

          {/* Alıcı Hesap (kendi hesapları arasında) */}
          {type === "transfer" && transferType === "self" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Alıcı Hesap</label>
              <select
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                value={targetAccountId}
                onChange={(e) => setTargetAccountId(e.target.value)}
                required
              >
                <option value="">Hesap seçin</option>
                {accounts
                  .filter(a => a.id.toString() !== fromAccount)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.account_number} - {getCurrencyName(acc.currency_code)} ({acc.balance.toLocaleString()} {getCurrencySymbol(acc.currency_code)})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Alıcı Hesap (başkasına transfer) */}
          {type === "transfer" && transferType === "other" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Alıcı Hesap Numarası</label>
              <input
                type="text"
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                value={targetAccountNumber}
                onChange={(e) => setTargetAccountNumber(e.target.value.toUpperCase())}
                placeholder="TR12345678901234567890"
                required
              />
              <p className="text-xs text-gray-400 mt-1">Hesap numarası (IBAN) giriniz.</p>
            </div>
          )}

          {/* Miktar */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {type === "deposit" ? "Yatırılacak Tutar" : type === "withdraw" ? "Çekilecek Tutar" : "Transfer Tutarı"}
            </label>
            <input
              type="number"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              min="0.01"
              step="0.01"
              placeholder="0.00"
            />
            {selectedAccount && (
              <p className="text-xs text-gray-400 mt-1">
                Mevcut bakiye: {selectedAccount.balance.toLocaleString()} {getCurrencySymbol(selectedAccount.currency_code)}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
          >
            {loading ? "İşlem yapılıyor..." : 
              type === "deposit" ? "Para Yatır" : 
              type === "withdraw" ? "Para Çek" : "Transfer Yap"}
          </button>
        </form>
      </div>

      <button onClick={() => router.push("/customer")} className="mt-4 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}