"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function EmployeeDashboard() {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    pendingRequests: 0
  });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) {
      router.push("/");
      return;
    }
    const parsed = JSON.parse(userData);
    if (parsed.roleId !== 2) {
      router.push("/");
      return;
    }
    setUser(parsed);
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/employee/stats");
      const json = await res.json();
      if (json.success) {
        setStats(json.data);
      }
    } catch (err) {
      console.error("Hata:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-purple-800 to-purple-600">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <h1 className="text-3xl md:text-4xl font-bold text-purple-600">Hoş Geldiniz, {user?.name || "Temsilci"}</h1>
          <p className="text-purple-100 text-sm mt-2">Müşteri Yönetim Paneli</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-8">
          <div className="bg-white rounded-2xl shadow-md p-5">
            <p className="text-gray-400 text-xs">Toplam Müşteri</p>
            <p className="text-2xl font-bold text-purple-600">{stats.totalCustomers}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5">
            <p className="text-gray-400 text-xs">Toplam Bakiye</p>
            <p className="text-2xl font-bold text-green-600">{stats.totalBalance.toLocaleString()} ₺</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5">
            <p className="text-gray-400 text-xs">Toplam Gelir</p>
            <p className="text-2xl font-bold text-blue-600">{stats.totalIncome.toLocaleString()} ₺</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5">
            <p className="text-gray-400 text-xs">Toplam Gider</p>
            <p className="text-2xl font-bold text-red-600">{stats.totalExpense.toLocaleString()} ₺</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5">
            <p className="text-gray-400 text-xs">Bekleyen Talepler</p>
            <p className="text-2xl font-bold text-orange-500">{stats.pendingRequests}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link href="/employee/customers" className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-xl text-center hover:shadow-lg transition">
            <div className="text-3xl mb-2">👥</div>
            <div className="font-semibold">Müşterilerim</div>
            <div className="text-sm text-purple-200 mt-1">{stats.totalCustomers} müşteri</div>
          </Link>
          <Link href="/employee/requests" className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-6 rounded-xl text-center hover:shadow-lg transition">
            <div className="text-3xl mb-2">📋</div>
            <div className="font-semibold">Onay Havuzu</div>
            <div className="text-sm text-orange-200 mt-1">{stats.pendingRequests} bekleyen talep</div>
          </Link>
          <Link href="/employee/transactions" className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-xl text-center hover:shadow-lg transition">
            <div className="text-3xl mb-2">💰</div>
            <div className="font-semibold">Müşteri İşlemleri</div>
            <div className="text-sm text-blue-200 mt-1">Para çekme / yatırma</div>
          </Link>
        </div>
      </div>
    </div>
  );
}