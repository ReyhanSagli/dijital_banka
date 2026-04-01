"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Loan {
  id: number;
  total_amount: number;
  term_months: number;
  interest_rate: number;
  loan_status: string;
  created_at: string;
}

interface Installment {
  id: number;
  installment_number: number;
  amount_to_pay: number;
  principal_paid: number;
  interest_paid: number;
  due_date: string;
  payment_date: string;
  is_paid: boolean;
}

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<number | null>(null);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [remainingAmounts, setRemainingAmounts] = useState<{ [key: number]: number }>({});
  const [loading, setLoading] = useState(true);
  const [loadingInstallments, setLoadingInstallments] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const res = await fetch("/api/customer/loans");
      const json = await res.json();
      if (json.success) {
        const activeLoans = json.data.filter((loan: Loan) => loan.loan_status === 'active');
        setLoans(activeLoans);
        
        for (const loan of activeLoans) {
          await fetchRemainingAmount(loan.id);
        }
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRemainingAmount = async (loanId: number) => {
    try {
      const res = await fetch(`/api/customer/loans/${loanId}/remaining`);
      const json = await res.json();
      if (json.success) {
        setRemainingAmounts(prev => ({ ...prev, [loanId]: json.remaining }));
      }
    } catch (err) {
      console.error("Hata:", err);
    }
  };

  const fetchInstallments = async (loanId: number) => {
    setLoadingInstallments(true);
    try {
      console.log("Taksitler yükleniyor, kredi ID:", loanId);
      const res = await fetch(`/api/customer/loans/${loanId}/installments`);
      const json = await res.json();
      console.log("Gelen taksitler:", json);
      if (json.success) {
        setInstallments(json.data);
        setSelectedLoan(loanId);
      } else {
        alert(json.message);
      }
    } catch (err) {
      console.error("Hata:", err);
      alert("Taksitler yüklenirken hata oluştu");
    } finally {
      setLoadingInstallments(false);
    }
  };

  const payInstallment = async (installmentId: number, amount: number) => {
    if (!confirm(`${amount.toLocaleString()} TL ödemek istediğinize emin misiniz?`)) return;

    try {
      const res = await fetch("/api/customer/loans/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ installmentId, amount })
      });
      const json = await res.json();
      if (json.success) {
        alert("Ödeme başarılı!");
        if (selectedLoan) {
          fetchInstallments(selectedLoan);
          fetchRemainingAmount(selectedLoan);
        }
        fetchLoans();
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("Ödeme hatası");
    }
  };

  const payFullLoan = async (loanId: number) => {
    if (!confirm("Tüm kredi borcunuzu tek seferde ödemek istediğinize emin misiniz?")) return;

    try {
      const res = await fetch("/api/customer/loans/pay-full", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanId })
      });
      const json = await res.json();
      if (json.success) {
        alert("Kredi borcunuz tamamen ödendi!");
        fetchLoans();
        if (selectedLoan === loanId) {
          setSelectedLoan(null);
          setInstallments([]);
        }
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("Ödeme hatası");
    }
  };

  const calculateMonthlyPayment = (amount: number, termMonths: number, interestRate: number) => {
    const monthlyRate = interestRate / 100;
    if (monthlyRate === 0) return amount / termMonths;
    const payment = (amount * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / 
                    (Math.pow(1 + monthlyRate, termMonths) - 1);
    return payment;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Kredileriniz yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-purple-900">Kredilerim</h1>
        <Link
          href="/customer/loan/request"
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition"
        >
          + Yeni Kredi Talep Et
        </Link>
      </div>

      {loans.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <p className="text-gray-400">Aktif krediniz bulunmuyor.</p>
          <Link href="/customer/loan/request" className="text-purple-600 text-sm mt-2 inline-block">
            Yeni kredi talep edin
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const remaining = remainingAmounts[loan.id] || loan.total_amount;
            const monthlyPayment = calculateMonthlyPayment(loan.total_amount, loan.term_months, loan.interest_rate);
            
            return (
              <div key={loan.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-gray-500">Kredi Tutarı</p>
                    <p className="text-xl font-bold">{loan.total_amount.toLocaleString()} ₺</p>
                    <p className="text-sm text-gray-500 mt-2">Kalan Borç</p>
                    <p className="text-lg font-semibold text-red-600">{remaining.toLocaleString()} ₺</p>
                    <p className="text-sm text-gray-500 mt-2">Vade</p>
                    <p className="font-semibold">{loan.term_months} Ay</p>
                    <p className="text-sm text-gray-500 mt-2">Faiz Oranı</p>
                    <p className="font-semibold text-purple-700">{loan.interest_rate}%</p>
                    <p className="text-sm text-gray-500 mt-2">Aylık Taksit</p>
                    <p className="font-semibold text-green-600">{Math.round(monthlyPayment).toLocaleString()} ₺</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Durum</p>
                    <p className="text-sm font-semibold text-green-600">Aktif</p>
                    <button
                      onClick={() => fetchInstallments(loan.id)}
                      className="mt-2 text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-lg hover:bg-purple-200 transition"
                    >
                      {loadingInstallments && selectedLoan === loan.id ? "Yükleniyor..." : "Ödeme Planını Gör"}
                    </button>
                    <button
                      onClick={() => payFullLoan(loan.id)}
                      className="mt-2 ml-2 text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                    >
                      Tüm Borcu Öde
                    </button>
                  </div>
                </div>

                {selectedLoan === loan.id && (
                  <div className="mt-4 pt-4 border-t">
                    <h3 className="font-semibold mb-3">Ödeme Planı</h3>
                    {loadingInstallments ? (
                      <div className="text-center py-4 text-gray-400">Taksitler yükleniyor...</div>
                    ) : installments.length === 0 ? (
                      <div className="text-center py-4 text-gray-400">Taksit bilgisi bulunamadı.</div>
                    ) : (
                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {installments.map((inst) => (
                          <div key={inst.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                            <div>
                              <p className="text-sm font-medium">Taksit {inst.installment_number}</p>
                              <p className="text-xs text-gray-500">
                                Son Ödeme: {new Date(inst.due_date).toLocaleDateString("tr-TR")}
                              </p>
                              <div className="flex gap-3 text-xs text-gray-500 mt-1">
                                <span>Anapara: {inst.principal_paid?.toLocaleString() || "0"} ₺</span>
                                <span>Faiz: {inst.interest_paid?.toLocaleString() || "0"} ₺</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-semibold">{inst.amount_to_pay.toLocaleString()} ₺</p>
                              {inst.is_paid ? (
                                <p className="text-xs text-green-600">Ödendi</p>
                              ) : (
                                <button
                                  onClick={() => payInstallment(inst.id, inst.amount_to_pay)}
                                  className="mt-1 text-xs bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700"
                                >
                                  Öde
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <button onClick={() => router.push("/customer")} className="mt-6 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}