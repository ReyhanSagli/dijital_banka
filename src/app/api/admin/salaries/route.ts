import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    // Sistem ayarlarından maaşı al
    const settings = await query(
      "SELECT employee_salary FROM system_settings LIMIT 1"
    );
    
    const salary = parseFloat(settings.rows[0]?.employee_salary || "17002");
    const employeeCount = await query(
      "SELECT COUNT(*) FROM users WHERE role_id = 2"
    );
    const count = parseInt(employeeCount.rows[0].count) || 0;
    const totalSalary = salary * count;

    return NextResponse.json({
      success: true,
      data: {
        per_employee: salary,
        employee_count: count,
        total: totalSalary
      }
    });
    
  } catch (error) {
    console.error("Salary API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const { salary } = await request.json();

    await query(
      "UPDATE system_settings SET employee_salary = $1",
      [salary]
    );

    return NextResponse.json({
      success: true,
      message: "Maaş bilgisi güncellendi"
    });
    
  } catch (error) {
    console.error("Salary Update API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}