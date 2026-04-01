import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    
    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const requestId = parseInt(params.id);

    // Talebi reddet
    await query(
      `UPDATE requests 
       SET status = 'rejected', approved_by = $1, approved_at = NOW() 
       WHERE id = $2`,
      [userId, requestId]
    );

    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error("Reject Request Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}