"use client";
import { useState, useEffect } from "react";

export default function CurrencyManagement() {
  const [currencies, setCurrencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newRate, setNewRate] = useState<string>("");
  
  // Yeni ekleme için state
  const [addMode, setAddMode] = useState(false);
  const [newCurrency, setNewCurrency] = useState({ code: "", rate: "" });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCurrencies = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/currencies?t=${Date.now()}`);
      const data = await res.json();
      if (data.success) setCurrencies(data.currencies || []);
    } catch (err) { console.error("Yükleme hatası:", err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCurrencies(); }, []);

  const handleUpdate = async (id: number) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/admin/currencies/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, rate: parseFloat(newRate) }),
      });
      const data = await res.json();
      if (data.success) {
        alert("Kur güncellendi!");
        setEditingId(null);
        fetchCurrencies();
      }
    } catch (err) { alert("Güncelleme hatası"); }
    finally { setActionLoading(false); }
  };

  const handleAdd = async () => {
    if (!newCurrency.code || !newCurrency.rate) return alert("Lütfen tüm alanları doldurun!");
    
    setActionLoading(true);
    try {
      const res = await fetch("/api/admin/currencies/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          code: newCurrency.code.toUpperCase(), 
          rate: newCurrency.rate 
        }),
      });
      
      const data = await res.json();
      
      if (data.success) {
        alert("Yeni para birimi başarıyla eklendi!");
        setAddMode(false);
        setNewCurrency({ code: "", rate: "" });
        fetchCurrencies(); // Listeyi yenile
      } else {
        alert("Hata: " + data.error);
      }
    } catch (err) { 
      alert("Sistem bağlantı hatası!"); 
    } finally { 
      setActionLoading(false); 
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black text-[#4c1d95] uppercase tracking-tighter leading-none">Döviz Yönetimi</h1>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-2">Kur Değerlerini ve Para Birimlerini Yönet</p>
        </div>
        <button 
          onClick={() => setAddMode(!addMode)}
          className="bg-[#4c1d95] text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-purple-900/10"
        >
          {addMode ? "FORMU KAPAT" : "+ YENİ PARA BİRİMİ"}
        </button>
      </div>

      {/* YENİ EKLEME FORMU */}
      {addMode && (
        <div className="mb-8 bg-purple-50 p-8 rounded-[32px] border border-purple-100 flex flex-col md:flex-row gap-4 items-end animate-in fade-in slide-in-from-top-4">
          <div className="flex-1 w-full">
            <label className="text-[9px] font-black text-purple-400 uppercase ml-2 mb-1 block">Para Kodu (Örn: GBP)</label>
            <input 
              className="w-full p-4 bg-white rounded-2xl text-sm font-black outline-none border-2 border-transparent focus:border-purple-200 transition-all uppercase"
              value={newCurrency.code || ""}
              onChange={e => setNewCurrency({...newCurrency, code: e.target.value})}
              placeholder="USD, EUR, GBP..."
            />
          </div>
          <div className="flex-1 w-full">
            <label className="text-[9px] font-black text-purple-400 uppercase ml-2 mb-1 block">Kur Değeri (TRY Karşılığı)</label>
            <input 
              type="number"
              step="0.0001"
              className="w-full p-4 bg-white rounded-2xl text-sm font-black outline-none border-2 border-transparent focus:border-purple-200 transition-all"
              value={newCurrency.rate || ""}
              onChange={e => setNewCurrency({...newCurrency, rate: e.target.value})}
              placeholder="32.50"
            />
          </div>
          <button 
            onClick={handleAdd} 
            disabled={actionLoading}
            className="w-full md:w-auto bg-[#4c1d95] text-white px-10 py-4 rounded-2xl text-[11px] font-black uppercase shadow-xl hover:opacity-90 transition-all disabled:opacity-50"
          >
            {actionLoading ? "EKLENİYOR..." : "BİRİMİ EKLE"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-[10px] font-bold text-gray-400 animate-pulse uppercase col-span-full text-center py-10">Kurlar Getiriliyor...</p>
        ) : currencies.length === 0 ? (
          <p className="text-[10px] font-bold text-gray-400 uppercase col-span-full text-center py-10">Henüz para birimi tanımlanmamış.</p>
        ) : (
          currencies.map((curr: any) => (
            <div key={curr.id} className="bg-white p-6 rounded-[28px] border border-gray-100 shadow-sm relative transition-all hover:shadow-md">
              <div className="flex justify-between items-start mb-4">
                <p className="text-[10px] font-black text-[#4c1d95] bg-purple-50 px-2 py-1 rounded-md uppercase tracking-widest">{curr.currency_code}</p>
                <span className="text-xl font-bold text-gray-200 uppercase">{curr.currency_code?.substring(0,2)}</span>
              </div>
              
              {editingId === curr.id ? (
                <div className="mt-3 space-y-2">
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-gray-300">₺</span>
                    <input 
                      type="number" 
                      step="0.0001"
                      className="w-full p-2.5 pl-7 bg-gray-50 rounded-xl text-sm font-black outline-none border-2 border-purple-100" 
                      value={newRate || ""} 
                      onChange={(e) => setNewRate(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleUpdate(curr.id)} className="flex-1 py-2 bg-[#4c1d95] text-white text-[9px] font-black uppercase rounded-xl">Kaydet</button>
                    <button onClick={() => setEditingId(null)} className="flex-1 py-2 bg-gray-100 text-gray-500 text-[9px] font-black uppercase rounded-xl">İptal</button>
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-gray-800 tracking-tighter">{curr.exchange_rate}</span>
                    <span className="text-[10px] font-bold text-emerald-500 uppercase">TRY</span>
                  </div>
                  <button 
                    onClick={() => { setEditingId(curr.id); setNewRate(curr.exchange_rate); }} 
                    className="w-full mt-5 py-3 bg-gray-50 text-[9px] font-black text-[#4c1d95] uppercase rounded-2xl hover:bg-[#4c1d95] hover:text-white transition-all tracking-widest"
                  >
                    Kuru Düzenle
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}