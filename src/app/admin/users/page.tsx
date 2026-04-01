"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  tc_no: string;
  role_id: number;
  role_name: string;
  representative_id: number;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/users");
      const json = await res.json();
      if (json.success) {
        setUsers(json.data);
      } else {
        setError(json.message);
      }
    } catch (err) {
      setError("Bağlantı hatası");
    } finally {
      setLoading(false);
    }
  };

  const getRoleName = (roleId: number) => {
    switch (roleId) {
      case 1: return "Müdür";
      case 2: return "Temsilci";
      case 3: return "Müşteri";
      default: return "Bilinmiyor";
    }
  };

  const getRoleColor = (roleId: number) => {
    switch (roleId) {
      case 1: return "bg-purple-100 text-purple-700";
      case 2: return "bg-blue-100 text-blue-700";
      case 3: return "bg-green-100 text-green-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const filteredUsers = users.filter(user => 
    user.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Kullanıcılar yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-6xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-600">{error}</p>
          <button onClick={() => router.push("/admin")} className="mt-4 text-purple-600">
            ← Geri Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-bold text-purple-900 mb-1">Kullanıcı Yönetimi</h1>
          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Toplam {users.length} kullanıcı</p>
        </div>
        <button
          onClick={() => router.push("/admin/users/add")}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-purple-700 transition"
        >
          + Yeni Kullanıcı
        </button>
      </div>

      {/* Arama */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Ad, soyad veya e-posta ile ara..."
          className="w-full max-w-md p-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">ID</th>
                <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Ad Soyad</th>
                <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">E-posta</th>
                <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Rol</th>
                <th className="text-left p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Telefon</th>
                <th className="text-center p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">İşlemler</th>
               </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-gray-400">
                    {searchTerm ? "Aradığınız kriterde kullanıcı bulunamadı." : "Henüz kullanıcı yok."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b hover:bg-gray-50 transition">
                    <td className="p-3 text-[11px] text-gray-600">{user.id}</td>
                    <td className="p-3">
                      <div className="font-medium text-gray-800 text-[11px]">{user.first_name} {user.last_name}</div>
                    </td>
                    <td className="p-3 text-[11px] text-gray-600">{user.email}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${getRoleColor(user.role_id)}`}>
                        {getRoleName(user.role_id)}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-gray-600">{user.phone || "-"}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => {
                          console.log("Düzenlenecek ID:", user.id);
                          router.push(`/admin/users/edit?id=${user.id}`);
                        }}
                        className="text-blue-600 hover:text-blue-800 text-[11px] mr-3"
                      >
                        Düzenle
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm("Silmek istediğinize emin misiniz?")) {
                            const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
                            if (res.ok) {
                              setUsers(users.filter(u => u.id !== user.id));
                            } else {
                              alert("Silme işlemi başarısız");
                            }
                          }
                        }}
                        className="text-red-600 hover:text-red-800 text-[11px]"
                      >
                        Sil
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <button onClick={() => router.push("/admin")} className="mt-6 text-purple-600 text-xs">
        ← Geri Dön
      </button>
    </div>
  );
}