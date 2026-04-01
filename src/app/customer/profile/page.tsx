"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    password: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/customer/profile");
      const json = await res.json();
      if (json.success) {
        setFormData({
          first_name: json.data.first_name || "",
          last_name: json.data.last_name || "",
          email: json.data.email || "",
          phone: json.data.phone || "",
          address: json.data.address || "",
          password: ""
        });
      }
    } catch (err) {
      console.error("Hata:", err);
      setMessage("❌ Bilgiler yüklenirken hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const res = await fetch("/api/customer/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone,
          address: formData.address,
          password: formData.password
        })
      });
      const json = await res.json();
      if (json.success) {
        setMessage("✅ Bilgileriniz başarıyla güncellendi.");
        setFormData(prev => ({ ...prev, password: "" }));
      } else {
        setMessage("❌ Hata: " + json.message);
      }
    } catch (err) {
      setMessage("❌ Bağlantı hatası");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Bilgileriniz yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Bilgilerim</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        {message && (
          <div className={`p-3 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ad</label>
            <input
              type="text"
              className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={formData.first_name}
              onChange={(e) => setFormData({...formData, first_name: e.target.value})}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Soyad</label>
            <input
              type="text"
              className="w-full p-2 border border-gray-300 rounded-lg"
              value={formData.last_name}
              onChange={(e) => setFormData({...formData, last_name: e.target.value})}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
          <input
            type="email"
            className="w-full p-2 border border-gray-300 rounded-lg bg-gray-50"
            value={formData.email}
            disabled
          />
          <p className="text-xs text-gray-400 mt-1">E-posta adresi değiştirilemez</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Yeni Şifre</label>
          <input
            type="password"
            className="w-full p-2 border border-gray-300 rounded-lg"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            placeholder="Değiştirmek istemiyorsanız boş bırakın"
          />
          <p className="text-xs text-gray-400 mt-1">Şifreyi değiştirmek için yeni şifre girin.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
          <input
            type="tel"
            className="w-full p-2 border border-gray-300 rounded-lg"
            value={formData.phone}
            onChange={(e) => setFormData({...formData, phone: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adres</label>
          <textarea
            className="w-full p-2 border border-gray-300 rounded-lg resize-none"
            rows={3}
            value={formData.address}
            onChange={(e) => setFormData({...formData, address: e.target.value})}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
        >
          {saving ? "Kaydediliyor..." : "Bilgileri Güncelle"}
        </button>
      </form>

      <button onClick={() => router.push("/customer")} className="mt-4 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}