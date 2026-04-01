"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SalariesPage() {
  const [salary, setSalary] = useState(17002);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchSalary();
  }, []);

  const fetchSalary = async () => {
    try {
      const res = await fetch("/api/admin/salaries");
      const json = await res.json();
      if (json.success) {
        setSalary(json.data.per_employee);
        setEmployeeCount(json.data.employee_count);
      }
    } catch (err) {
      console.error("Maaş bilgisi çekilemedi.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/salaries", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salary })
      });
      const json = await res.json();
      if (json.success) {
        setMessage("✅ Maaş bilgisi güncellendi");
        setTimeout(() => setMessage(""), 3000);
      } else {
        setMessage("❌ " + json.message);
      }
    } catch (err) {
      setMessage("❌ Bağlantı hatası");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Yükleniyor...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold text-purple-900 mb-6">Maaş Politikası</h1>

      <div className="bg-white rounded-xl shadow-sm p-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg ${message.includes("✅") ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"}`}>
            {message}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Temsilci Maaşı (₺)</label>
          <input
            type="number"
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            value={salary}
            onChange={(e) => setSalary(parseFloat(e.target.value))}
            min="0"
            step="100"
          />
        </div>

        <div className="bg-gray-50 p-4 rounded-lg mb-4">
          <p className="text-sm text-gray-600">
            Toplam Temsilci Sayısı: <span className="font-semibold">{employeeCount}</span>
          </p>
          <p className="text-sm text-gray-600 mt-2">
            Aylık Toplam Maaş Gideri: <span className="font-semibold text-purple-600">{(salary * employeeCount).toLocaleString()} ₺</span>
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
        >
          {saving ? "Kaydediliyor..." : "Kaydet"}
        </button>
      </div>

      <button onClick={() => router.push("/admin")} className="mt-6 text-purple-600">
        ← Geri Dön
      </button>
    </div>
  );
}