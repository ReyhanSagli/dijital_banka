import { query } from "@/lib/db";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const user = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.address, 
              u.tc_no, u.role_id, u.representative_id
       FROM users u
       WHERE u.id = $1`,
      [id]
    );

    if (user.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Kullanıcı bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user.rows[0]
    });
    
  } catch (error) {
    console.error("User Detail API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    const { first_name, last_name, email, password, phone, address, tc_no, role_id, representative_id } = await request.json();

    let queryText = `UPDATE users SET 
      first_name = $1, 
      last_name = $2, 
      email = $3, 
      phone = $4, 
      address = $5, 
      tc_no = $6, 
      role_id = $7, 
      representative_id = $8`;
    let values: any[] = [first_name, last_name, email, phone || null, address || null, tc_no || null, role_id, representative_id || null];
    let paramIndex = 9;

    if (password && password.trim() !== "") {
      queryText += `, password = $${paramIndex}`;
      values.push(password);
      paramIndex++;
    }

    queryText += ` WHERE id = $${paramIndex}`;
    values.push(id);

    await query(queryText, values);

    return NextResponse.json({
      success: true,
      message: "Kullanıcı başarıyla güncellendi"
    });
    
  } catch (error) {
    console.error("User Update API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası: " + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const cookieStore = await cookies();
    const userId = cookieStore.get("auth_token")?.value;
    const userRole = cookieStore.get("user_role")?.value;

    if (!userId || userRole !== "1") {
      return NextResponse.json(
        { success: false, message: "Yetkisiz erişim" },
        { status: 401 }
      );
    }

    await query("DELETE FROM users WHERE id = $1", [id]);

    return NextResponse.json({
      success: true,
      message: "Kullanıcı başarıyla silindi"
    });
    
  } catch (error) {
    console.error("User Delete API Hatası:", error);
    return NextResponse.json(
      { success: false, message: "Sunucu hatası" },
      { status: 500 }
    );
  }
}