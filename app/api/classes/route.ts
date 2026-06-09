import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminId = searchParams.get('adminId');
    if (!adminId) throw new Error("Missing Admin ID");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    const { data: classes, error } = await supabaseAdmin
      .from('class')
      .select('*')
      .eq('kindergarten_id', adminId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ classes });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const adminId = formData.get('adminId') as string;
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const assignedTeacher = formData.get('assignedTeacher') as string;
    const file = formData.get('file') as File | null;

    if (!adminId || !name) throw new Error("Missing required fields.");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    const { data: existingClass, error: lookupError } = await supabaseAdmin
      .from('class')
      .select('id')
      .eq('kindergarten_id', adminId)
      .ilike('name', name.trim()) // Case-insensitive matching
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (existingClass) {
      return NextResponse.json({ error: `A class named "${name}" already exists in your kindergarten.` }, { status: 400 });
    }
    
    let avatarUrl = '';

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `class-${adminId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabaseAdmin.storage.from('avatars').upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage.from('avatars').getPublicUrl(fileName);
      avatarUrl = publicUrl;
    }

    const { data, error } = await supabaseAdmin.from('class').insert([
      { 
        name, 
        description, 
        kindergarten_id: adminId, 
        image_url: avatarUrl, 
        assigned_teacher: assignedTeacher || null 
      }
    ]).select();

    if (error) throw error;
    return NextResponse.json({ success: true, class: data[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

// --- THE MISSING PUT ROUTE ADDED HERE ---
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    
    // Extract the variables sent from the frontend payload
    const { id, name, description, assigned_teacher } = body;

    if (!id || !name) throw new Error("Missing Class ID or Name.");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

    // Update the 'class' table
    const { data, error } = await supabaseAdmin
      .from('class')
      .update({
        name: name,
        description: description,
        assigned_teacher: assigned_teacher || null // Saves as NULL if no teacher is selected
      })
      .eq('id', id)
      .select();

    if (error) throw error;
    return NextResponse.json({ success: true, class: data[0] });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
// ----------------------------------------

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('id');
    if (!classId) throw new Error("Missing Class ID");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { error } = await supabaseAdmin.from('class').delete().eq('id', classId);
    
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}