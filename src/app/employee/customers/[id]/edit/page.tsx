"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

export default function EditCustomerPage() {
  const [customer, setCustomer] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    address: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const params = useParams();
  const id = params.id;

  useEffect(() => {
    fetchCustomer();
  }, []);

  const fetchCustomer = async () => {
    try {
      const res = await fetch(`/api/employee/customers/${id}`);
      const json = await res.json();
      if (json.success) {
        setCustomer(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/employee/customers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customer)
      });
      const json = await res.json();
      if (json.success) {
        alert("Müşteri bilgileri güncellendi");
        router.push("/employee/customers");
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("Güncelleme hatası");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Yükleniyor...</div>;
  }

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Müşteri Düzenle</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Ad</label>
          <input
            type="text"
            className="w-full p-2 border rounded-lg"
            value={customer.first_name}
            onChange={(e) => setCustomer({...customer, first_name: e.target.value})}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Soyad</label>
          <input
            type="text"
            className="w-full p-2 border rounded-lg"
            value={customer.last_name}
            onChange={(e) => setCustomer({...customer, last_name: e.target.value})}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Telefon</label>
          <input
            type="tel"
            className="w-full p-2 border rounded-lg"
            value={customer.phone || ""}
            onChange={(e) => setCustomer({...customer, phone: e.target.value})}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Adres</label>
          <textarea
            className="w-full p-2 border rounded-lg"
            rows={3}
            value={customer.address || ""}
            onChange={(e) => setCustomer({...customer, address: e.target.value})}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50"
        >
          {saving ? "Kaydediliyor..." : "Kaydet"}
        </button>
      </form>

      <button onClick={() => router.push("/employee/customers")} className="mt-4 text-purple-600">
        ← Geri Dön
      </button>
    </div>
  );
}