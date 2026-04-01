"use client";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [systemDate, setSystemDate] = useState<string>("18 Mart 2026");
  const [userRole, setUserRole] = useState<number | null>(null);
  const [userName, setUserName] = useState<string>("");
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === "/login" || pathname === "/";

  // ÇIKIŞ YAP
  const handleLogout = async () => {
    if (confirm("Oturumu kapatmak istediğinize emin misiniz?")) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          credentials: "include"
        });
      } catch (err) {
        console.log("Logout API hatası:", err);
      }
      
      localStorage.clear();
      sessionStorage.clear();
      
      const cookies = document.cookie.split(";");
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i];
        const eqPos = cookie.indexOf("=");
        const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;";
      }
      
      window.location.href = "/";
    }
  };

  const fetchDate = async () => {
    try {
      const res = await fetch("/api/admin/system/date");
      const json = await res.json();
      if (json.success && json.system_date) {
        const date = new Date(json.system_date);
        setSystemDate(date.toLocaleDateString('tr-TR', { 
          day: 'numeric', 
          month: 'long', 
          year: 'numeric' 
        }));
      }
    } catch (err) { 
      console.error("Tarih çekilemedi"); 
    }
  };

  useEffect(() => {
    if (!isLoginPage) {
      fetchDate();
      const userData = localStorage.getItem("user");
      if (userData) {
        try {
          const parsed = JSON.parse(userData);
          setUserRole(parsed.roleId);
          setUserName(parsed.name || "");
        } catch (e) {
          console.error("User parse hatası:", e);
        }
      }
    }
  }, [isLoginPage, pathname]);

  const handleNextMonth = async () => {
    if (!confirm("Sistemi 1 ay ilerletmek üzeresiniz. Emin misiniz?")) return;
    try {
      const res = await fetch("/api/admin/system/next_month", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        alert("Sistem başarıyla ilerletildi!");
        fetchDate();
        window.location.reload(); 
      } else {
        alert("Hata: " + json.error);
      }
    } catch (err) {
      alert("Bağlantı kurulamadı.");
    }
  };

  return (
    <html lang="tr">
      <body className="bg-[#F2F2F7] min-h-screen flex flex-col font-sans antialiased">
        {!isLoginPage && (
          <header className="bg-white border-b border-gray-100 px-6 py-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
            <div className="flex items-center gap-10">
              <div className="flex flex-col cursor-pointer" onClick={() => router.push(userRole === 1 ? "/admin" : userRole === 2 ? "/employee" : "/customer")}>
                <span className="text-xl font-black tracking-tighter text-[#4c1d95] leading-none">BASIL.</span>
                <span className="text-[7px] font-bold text-gray-400 uppercase tracking-[0.3em] mt-1">Operations</span>
              </div>

              <nav className="hidden md:flex gap-8 items-center">
                {/* MÜDÜR MENÜLERİ */}
                {userRole === 1 && (
                  <>
                    <div className="relative group" onMouseEnter={() => setActiveMenu('settings')} onMouseLeave={() => setActiveMenu(null)}>
                      <button className="text-[10px] font-bold text-gray-500 uppercase tracking-widest group-hover:text-[#4c1d95] flex items-center gap-1.5 transition-all text-left">
                        Banka Ayarları <span className={`text-[7px] transition-transform ${activeMenu === 'settings' ? 'rotate-180' : ''}`}>▼</span>
                      </button>
                      {activeMenu === 'settings' && (
                        <div className="absolute top-full left-0 mt-0 pt-3 w-56 z-50">
                          <div className="bg-white shadow-2xl rounded-2xl p-2 border border-gray-100 ring-1 ring-black/[0.05]">
                            <button onClick={() => router.push("/admin/currencies")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-gray-600 hover:bg-purple-50 hover:text-[#4c1d95] rounded-xl transition-colors">Döviz & Kur Yönetimi</button>
                            <button onClick={() => router.push("/admin/rates")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-gray-600 hover:bg-purple-50 hover:text-[#4c1d95] rounded-xl transition-colors border-t border-gray-50 mt-1">Faiz & Gecikme Oranları</button>
                            <button onClick={() => router.push("/admin/salaries")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-gray-600 hover:bg-purple-50 hover:text-[#4c1d95] rounded-xl transition-colors">Maaş Politikası</button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="relative group" onMouseEnter={() => setActiveMenu('users')} onMouseLeave={() => setActiveMenu(null)}>
                      <button className="text-[10px] font-bold text-gray-500 uppercase tracking-widest group-hover:text-[#4c1d95] flex items-center gap-1.5 transition-all text-left">
                        Kullanıcılar <span className={`text-[7px] ${activeMenu === 'users' ? 'rotate-180' : ''}`}>▼</span>
                      </button>
                      {activeMenu === 'users' && (
                        <div className="absolute top-full left-0 mt-0 pt-3 w-56 z-50">
                          <div className="bg-white shadow-2xl rounded-2xl p-2 border border-gray-100 ring-1 ring-black/[0.05]">
                            <button onClick={() => router.push("/admin/users")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-gray-600 hover:bg-purple-50 hover:text-[#4c1d95] rounded-xl transition-colors">Müşteri & Temsilci Listesi</button>
                            <button onClick={() => router.push("/admin/users/add")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-gray-600 hover:bg-purple-50 hover:text-[#4c1d95] rounded-xl transition-colors border-t border-gray-50 mt-1">Yeni Kullanıcı Ekle</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* TEMSİLCİ MENÜLERİ */}
                {userRole === 2 && (
                  <>
                    <button onClick={() => router.push("/employee/customers")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Müşterilerim
                    </button>
                    <button onClick={() => router.push("/employee/requests")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Onay Havuzu
                    </button>
                  </>
                )}

                {/* MÜŞTERİ MENÜLERİ */}
                {userRole === 3 && (
                  <>
                    <button onClick={() => router.push("/customer/accounts")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Hesaplarım
                    </button>
                    <button onClick={() => router.push("/customer/transactions")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Para Transferi
                    </button>
                    <button onClick={() => router.push("/customer/loans")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Kredilerim
                    </button>
                    <button onClick={() => router.push("/customer/requests")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Taleplerim
                    </button>
                    <button onClick={() => router.push("/customer/statements")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Aylık Özet
                    </button>
                    <button onClick={() => router.push("/customer/profile")} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-[#4c1d95] transition-all">
                      Bilgilerim
                    </button>
                  </>
                )}

                {/* DENETİM - SADECE MÜDÜR İÇİN */}
                {userRole === 1 && (
                  <div className="relative group" onMouseEnter={() => setActiveMenu('audit')} onMouseLeave={() => setActiveMenu(null)}>
                    <button className="text-[10px] font-bold text-gray-500 uppercase tracking-widest group-hover:text-[#4c1d95] flex items-center gap-1.5 transition-all text-left">
                      Denetim <span className={`text-[7px] transition-transform ${activeMenu === 'audit' ? 'rotate-180' : ''}`}>▼</span>
                    </button>
                    {activeMenu === 'audit' && (
                      <div className="absolute top-full left-0 mt-0 pt-3 w-56 z-50">
                        <div className="bg-white shadow-2xl rounded-2xl p-2 border border-gray-100 ring-1 ring-black/[0.05]">
                          <button onClick={() => router.push("/admin/deadlock")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-[#4c1d95] hover:bg-purple-50 rounded-xl transition-colors">
                            🔒 Deadlock Analizi
                          </button>
                          <button onClick={() => router.push("/admin/transactions")} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-gray-600 hover:bg-purple-50 hover:text-[#4c1d95] rounded-xl transition-colors">
                            📜 Son İşlemler
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 1 AY İLERLET - SADECE MÜDÜR */}
                {userRole === 1 && (
                  <button onClick={handleNextMonth} className="px-4 py-2 bg-red-50 text-red-600 text-[9px] font-black uppercase tracking-widest rounded-xl hover:bg-red-600 hover:text-white transition-all border border-red-100 active:scale-95">
                    1 Ay İlerlet ⏩
                  </button>
                )}
              </nav>
            </div>

            <div className="flex items-center gap-5">
              <div className="hidden sm:flex flex-col items-end text-right">
                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter leading-none">Simülasyon</span>
                <span className="text-[10px] font-black text-[#1c1c1e] mt-0.5 uppercase">{systemDate}</span>
              </div>
              
              <div className="flex items-center gap-3 border-l pl-5 border-gray-100">
                <button 
                  onClick={handleLogout}
                  className="text-[9px] font-black text-gray-300 hover:text-red-500 uppercase tracking-[0.2em] transition-all cursor-pointer outline-none"
                >
                  ÇIKIŞ YAP
                </button>
                <div className="w-9 h-9 bg-[#4c1d95] rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-purple-900/20">
                  {userName ? userName.charAt(0).toUpperCase() : "RS"}
                </div>
              </div>
            </div>
          </header>
        )}

        <main className="flex-grow">{children}</main>

        {!isLoginPage && (
          <footer className="bg-white border-t border-gray-100 py-6 text-center">
            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">© 2026 Basil Bank • Institutional Infrastructure</p>
          </footer>
        )}
      </body>
    </html>
  );
}