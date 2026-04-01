"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function EditUserPage() {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    tc_no: "",
    role_id: 3,
    representative_id: ""
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  console.log("Edit sayfası yüklendi, ID:", id);

  useEffect(() => {
    if (!id) {
      setError("Kullanıcı ID bulunamadı");
      setFetching(false);
      return;
    }
    fetchUser();
  }, [id]);

  const fetchUser = async () => {
    try {
      console.log("Kullanıcı bilgileri yükleniyor, ID:", id);
      const res = await fetch(`/api/admin/users/${id}`);
      console.log("Response status:", res.status);
      
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      
      const json = await res.json();
      console.log("Gelen veri:", json);
      
      if (json.success) {
        setFormData({
          first_name: json.data.first_name || "",
          last_name: json.data.last_name || "",
          email: json.data.email || "",
          password: "",
          phone: json.data.phone || "",
          address: json.data.address || "",
          tc_no: json.data.tc_no || "",
          role_id: json.data.role_id || 3,
          representative_id: json.data.representative_id || ""
        });
      } else {
        setError(json.message || "Kullanıcı bilgileri yüklenemedi");
      }
    } catch (err) {
      console.error("Hata:", err);
      setError("Kullanıcı bilgileri yüklenirken hata oluştu: " + (err as Error).message);
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      console.log("Güncelleniyor, ID:", id);
      console.log("Gönderilen veri:", formData);
      
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      console.log("Güncelleme yanıtı:", json);
      
      if (json.success) {
        alert("Kullanıcı başarıyla güncellendi");
        router.push("/admin/users");
      } else {
        setError(json.message);
      }
    } catch (err) {
      console.error("Hata:", err);
      setError("Bağlantı hatası: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Kullanıcı bilgileri yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Kullanıcı Düzenle</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        {error && (
          <div className="p-3 bg-red-50 rounded-lg text-red-600 text-sm">{error}</div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ad</label>
            <input
              type="text"
              required
              className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={formData.first_name}
              onChange={(e) => setFormData({...formData, first_name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Soyad</label>
            <input
              type="text"
              required
              className="w-full p-2 border border-gray-300 rounded-lg"
              value={formData.last_name}
              onChange={(e) => setFormData({...formData, last_name: e.target.value})}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
          <input
            type="email"
            required
            className="w-full p-2 border border-gray-300 rounded-lg"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
          />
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
          <select
            className="w-full p-2 border border-gray-300 rounded-lg"
            value={formData.role_id}
            onChange={(e) => setFormData({...formData, role_id: parseInt(e.target.value)})}
          >
            <option value={3}>Müşteri</option>
            <option value={2}>Temsilci</option>
            <option value={1}>Müdür</option>
          </select>
        </div>

        {formData.role_id === 3 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bağlı Temsilci ID</label>
            <input
              type="number"
              className="w-full p-2 border border-gray-300 rounded-lg"
              value={formData.representative_id}
              onChange={(e) => setFormData({...formData, representative_id: e.target.value})}
              placeholder="Temsilci ID (opsiyonel)"
            />
          </div>
        )}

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
          <label className="block text-sm font-medium text-gray-700 mb-1">TC Kimlik No</label>
          <input
            type="text"
            className="w-full p-2 border border-gray-300 rounded-lg"
            value={formData.tc_no}
            onChange={(e) => setFormData({...formData, tc_no: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adres</label>
          <textarea
            className="w-full p-2 border border-gray-300 rounded-lg resize-none"
            rows={2}
            value={formData.address}
            onChange={(e) => setFormData({...formData, address: e.target.value})}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
        >
          {loading ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
        </button>
      </form>

      <button onClick={() => router.push("/admin/users")} className="mt-4 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}