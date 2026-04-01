"use client";
import { useState, useEffect } from "react";

export default function BankRatesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    loan_interest_rate: 0,
    delay_interest_rate: 0
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/rates");
      const data = await res.json();
      if (data.success) {
        setSettings({
          loan_interest_rate: data.settings.loan_interest_rate,
          delay_interest_rate: data.settings.delay_interest_rate
        });
      }
    } catch (err) {
      console.error("Faiz ayarları çekilemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/rates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.success) {
        alert("Faiz politikası başarıyla güncellendi!");
      }
    } catch (err) {
      alert("Güncelleme sırasında hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center font-black uppercase text-[10px] animate-pulse text-gray-400">Faiz Verileri Yükleniyor...</div>;

  return (
    <div className="p-8 max-w-xl mx-auto">
      <div className="mb-10 text-center">
        <h1 className="text-2xl font-black text-[#4c1d95] tracking-tighter uppercase leading-none">Faiz Politikası</h1>
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em] mt-2">Kredi ve Gecikme Oranlarını Belirle</p>
      </div>

      <form onSubmit={handleUpdate} className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-8">
        <div className="grid grid-cols-1 gap-6">
          {/* KREDİ FAİZİ */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">Kredi Faiz Oranı (Aylık)</label>
            <div className="relative">
              <span className="absolute left-4 top-4 font-bold text-purple-300 text-lg">%</span>
              <input 
                type="number" 
                step="0.01"
                className="w-full p-4 pl-12 bg-gray-50 border-none rounded-2xl text-2xl font-black outline-none focus:ring-2 focus:ring-purple-100 transition-all text-[#4c1d95]" 
                value={settings.loan_interest_rate || 0}
                onChange={e => setSettings({...settings, loan_interest_rate: parseFloat(e.target.value)})}
              />
            </div>
            <p className="text-[9px] text-gray-300 font-bold uppercase px-2">Yeni çekilecek tüm kredilere bu oran uygulanır.</p>
          </div>

          {/* GECİKME FAİZİ */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">Gecikme Cezası Oranı</label>
            <div className="relative">
              <span className="absolute left-4 top-4 font-bold text-red-300 text-lg">%</span>
              <input 
                type="number" 
                step="0.01"
                className="w-full p-4 pl-12 bg-gray-50 border-none rounded-2xl text-2xl font-black outline-none focus:ring-2 focus:ring-red-50 transition-all text-red-600" 
                value={settings.delay_interest_rate || 0}
                onChange={e => setSettings({...settings, delay_interest_rate: parseFloat(e.target.value)})}
              />
            </div>
            <p className="text-[9px] text-gray-300 font-bold uppercase px-2">Ödemesi geciken taksitlere eklenecek ek faizdir.</p>
          </div>
        </div>

        <button 
          type="submit" 
          disabled={saving}
          className="w-full py-5 bg-[#4c1d95] text-white rounded-[24px] text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-purple-900/20 hover:scale-[1.01] active:scale-95 transition-all disabled:opacity-50"
        >
          {saving ? "GÜNCELLENİYOR..." : "FAİZ ORANLARINI YAYINLA"}
        </button>
      </form>
    </div>
  );
}