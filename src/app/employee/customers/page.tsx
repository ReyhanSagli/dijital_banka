"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  tc_no: string;
  total_balance: number;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await fetch("/api/employee/customers");
      const json = await res.json();
      if (json.success) {
        setCustomers(json.data);
      } else {
        setError(json.message);
      }
    } catch (err) {
      setError("Bağlantı hatası");
    } finally {
      setLoading(false);
    }
  };

  const deleteCustomer = async (id: number, name: string) => {
    if (!confirm(`${name} adlı müşteriyi silmek istediğinize emin misiniz?`)) return;
    
    try {
      const res = await fetch(`/api/employee/customers/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setCustomers(customers.filter(c => c.id !== id));
        alert("Müşteri silindi");
      } else {
        alert(json.message);
      }
    } catch (err) {
      alert("Silme hatası");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Müşteriler yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-purple-900">Müşterilerim</h1>
        <p className="text-gray-500 text-sm mt-1">Size bağlı müşterilerin listesi</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 rounded-lg text-red-500 text-sm">
          {error}
        </div>
      )}

      {customers.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-2xl">
          <p className="text-gray-400">Henüz müşteriniz bulunmuyor.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {customers.map((customer) => (
            <div 
              key={customer.id} 
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition cursor-pointer"
              onClick={() => router.push(`/employee/customers/${customer.id}`)}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800 text-lg">
                    {customer.first_name} {customer.last_name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">{customer.email}</p>
                  <p className="text-sm text-gray-500">{customer.phone || "Telefon yok"}</p>
                  <p className="text-sm text-gray-500 mt-2 line-clamp-1">{customer.address || "Adres yok"}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-green-600">
                    {customer.total_balance?.toLocaleString()} ₺
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        router.push(`/employee/customers/${customer.id}/edit`);
                      }}
                      className="px-3 py-1 text-xs bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition"
                    >
                      Düzenle
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomer(customer.id, `${customer.first_name} ${customer.last_name}`);
                      }}
                      className="px-3 py-1 text-xs bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                    >
                      Sil
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => router.push("/employee")} className="mt-6 text-purple-600 hover:text-purple-700">
        ← Geri Dön
      </button>
    </div>
  );
}