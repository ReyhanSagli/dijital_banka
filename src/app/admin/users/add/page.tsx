"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddUserPage() {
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
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (json.success) {
        alert("Kullanıcı eklendi");
        router.push("/admin/users");
      } else {
        setError(json.message);
      }
    } catch (err) {
      setError("Bağlantı hatası");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Yeni Kullanıcı Ekle</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        {error && (
          <div className="p-3 bg-red-50 rounded-lg text-red-600 text-sm">{error}</div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Ad</label>
            <input
              type="text"
              required
              className="w-full p-2 border rounded-lg"
              value={formData.first_name}
              onChange={(e) => setFormData({...formData, first_name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Soyad</label>
            <input
              type="text"
              required
              className="w-full p-2 border rounded-lg"
              value={formData.last_name}
              onChange={(e) => setFormData({...formData, last_name: e.target.value})}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">E-posta</label>
          <input
            type="email"
            required
            className="w-full p-2 border rounded-lg"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Şifre</label>
          <input
            type="password"
            required
            className="w-full p-2 border rounded-lg"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Rol</label>
          <select
            className="w-full p-2 border rounded-lg"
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
            <label className="block text-sm font-medium mb-1">Bağlı Temsilci ID</label>
            <input
              type="number"
              className="w-full p-2 border rounded-lg"
              value={formData.representative_id}
              onChange={(e) => setFormData({...formData, representative_id: e.target.value})}
              placeholder="Temsilci ID (opsiyonel)"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Telefon</label>
          <input
            type="tel"
            className="w-full p-2 border rounded-lg"
            value={formData.phone}
            onChange={(e) => setFormData({...formData, phone: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">TC Kimlik No</label>
          <input
            type="text"
            className="w-full p-2 border rounded-lg"
            value={formData.tc_no}
            onChange={(e) => setFormData({...formData, tc_no: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Adres</label>
          <textarea
            className="w-full p-2 border rounded-lg"
            rows={2}
            value={formData.address}
            onChange={(e) => setFormData({...formData, address: e.target.value})}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50"
        >
          {loading ? "Ekleniyor..." : "Kullanıcı Ekle"}
        </button>
      </form>

      <button onClick={() => router.push("/admin/users")} className="mt-4 text-purple-600">
        ← Geri Dön
      </button>
    </div>
  );
}