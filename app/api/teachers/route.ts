import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminId = searchParams.get('adminId');

    if (!adminId) throw new Error("Missing Admin ID");

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: { users }, error } = await supabaseAdmin.auth.admin.listUsers();
    if (error) throw error;

    const kindergartenTeachers = users.filter(
      user => user.user_metadata?.kindergarten_id === adminId || user.user_metadata?.admin_id === adminId
    );

    const teachersList = kindergartenTeachers.map(user => {
      const hasLoggedIn = !!user.last_sign_in_at;
      let currentStatus = 'pending';
      
      if (hasLoggedIn) {
        currentStatus = 'success';
      } else {
        const createdDate = new Date(user.created_at);
        const now = new Date();
        const diffHours = Math.abs(now.getTime() - createdDate.getTime()) / (1000 * 60 * 60); 

        if (diffHours > 24) {
          currentStatus = 'expired';
        } else {
          currentStatus = 'pending';
        }
      }

      return {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.full_name || '',
        staffId: user.user_metadata?.staff_id || '',
        phone: user.user_metadata?.phone || '', // <-- ADDED: Now pulls the phone number to the frontend
        avatarUrl: user.user_metadata?.avatar_url || '',
        status: currentStatus,
        joinedAt: new Date(user.created_at).toLocaleDateString(),
      };
    });

    return NextResponse.json({ teachers: teachersList });
    
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// THE NEW FIX: Added the PUT route to handle saving modified teacher data
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, name, staffId, phone } = body;

    if (!id) throw new Error("Missing Teacher ID");

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Update the specific user's metadata in Supabase
    // Note: I mapped 'name' to 'full_name' and 'staffId' to 'staff_id' 
    // to perfectly match how your GET request reads them!
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(id, {
      user_metadata: { 
        full_name: name,
        staff_id: staffId, 
        phone: phone 
      }
    });

    if (error) throw error;

    return NextResponse.json({ success: true });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get('id');

    if (!teacherId) throw new Error("Missing Teacher ID");

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Tell Supabase to permanently delete this user
    const { error } = await supabaseAdmin.auth.admin.deleteUser(teacherId);
    
    if (error) throw error;

    return NextResponse.json({ success: true });
    
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}