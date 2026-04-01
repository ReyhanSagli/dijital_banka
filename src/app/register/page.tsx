"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    tcNo: "",
    phone: "",
    address: "",
    roleId: 3
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      console.log("Kayıt yanıtı:", data);

      if (data.success) {
        setSuccess("✅ Kayıt başarılı! Giriş sayfasına yönlendiriliyorsunuz...");
        setTimeout(() => {
          router.push("/");
        }, 2000);
      } else {
        setError(data.message || "Kayıt başarısız!");
      }
    } catch (err: any) {
      console.error("Kayıt hatası:", err);
      setError(err.message || "Bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8ff] flex items-center justify-center p-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-100/20 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="w-full max-w-[450px] relative z-10"
      >
        <div className="bg-white/80 backdrop-blur-2xl rounded-3xl p-8 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] border border-white/50">
          
          <div className="flex flex-col items-center mb-6">
            <div className="relative mb-4">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-400/20 to-indigo-400/20 rounded-2xl blur-xl" />
              <div className="relative w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200/50">
                <span className="text-white text-xl font-light tracking-wider">B</span>
              </div>
            </div>
            <h1 className="text-xl font-light text-gray-800 mb-1">
              basil <span className="font-medium text-purple-600 ml-1">bank</span>
            </h1>
            <div className="w-12 h-[2px] bg-gradient-to-r from-purple-200 via-purple-400 to-indigo-200 rounded-full mt-2" />
            <p className="text-[10px] text-gray-400 mt-3">Yeni hesap oluştur</p>
          </div>

          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5 p-3 bg-red-50/80 rounded-xl border border-red-100/50">
              <p className="text-[10px] font-bold text-red-500 text-center">{error}</p>
            </motion.div>
          )}

          {success && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-5 p-3 bg-green-50/80 rounded-xl border border-green-100/50">
              <p className="text-[10px] font-bold text-green-600 text-center">{success}</p>
            </motion.div>
          )}

          <form onSubmit={handleRegister} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">Ad</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                  placeholder="Ad"
                  value={formData.firstName}
                  onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">Soyad</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                  placeholder="Soyad"
                  value={formData.lastName}
                  onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">TC Kimlik No</label>
              <input
                type="text"
                maxLength={11}
                className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                placeholder="12345678901"
                value={formData.tcNo}
                onChange={(e) => setFormData({...formData, tcNo: e.target.value.replace(/\D/g, '')})}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">E-posta</label>
              <input
                type="email"
                required
                className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                placeholder="ornek@basil.com"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">Telefon</label>
              <input
                type="tel"
                className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                placeholder="5XX XXX XX XX"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">Şifre</label>
              <input
                type="password"
                required
                className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">Adres</label>
              <textarea
                className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all resize-none"
                rows={2}
                placeholder="Adres bilgileriniz"
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1 ml-1">Hesap Tipi</label>
              <select
                className="w-full px-3 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-4 focus:ring-purple-50 transition-all cursor-pointer"
                value={formData.roleId}
                onChange={(e) => setFormData({...formData, roleId: parseInt(e.target.value)})}
              >
                <option value={3}>Müşteri</option>
                <option value={2}>Temsilci</option>
                <option value={1}>Müdür</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-purple-200/50 disabled:opacity-50 active:scale-95 transition-all mt-2"
            >
              {loading ? "kaydediliyor..." : "hesap oluştur"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link 
              href="/" 
              className="text-[10px] text-purple-500 hover:text-purple-700 transition-colors font-medium"
            >
              Zaten hesabınız var mı? Giriş yapın
            </Link>
          </div>

          <div className="mt-5 text-center">
            <p className="text-[8px] text-gray-300 tracking-[0.3em] uppercase font-bold">premium banking infra</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}