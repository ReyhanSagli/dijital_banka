import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "2") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const requestId = parseInt(id);

    await query(
      `UPDATE requests 
       SET status = 'rejected', approved_at = NOW() 
       WHERE id = $1`,
      [requestId]
    );

    return NextResponse.json({ success: true, message: "Talep reddedildi" });
    
  } catch (error) {
    console.error("Reddetme Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}