import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    if (!classId) throw new Error("Missing Class ID");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    const { data: students, error } = await supabaseAdmin
      .from('student')
      .select('*')
      .eq('class_id', classId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ students });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const classId = formData.get('classId') as string;
    const name = formData.get('name') as string;
    const mykid_number = formData.get('mykid_number') as string;
    const parent_name = formData.get('parent_name') as string;
    const parent_contact = formData.get('parent_contact') as string;
    const allergies = formData.get('allergies') as string;
    const file = formData.get('file') as File | null;

    if (!classId || !name) throw new Error("Missing required fields.");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    let avatarUrl = '';

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `student-${classId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabaseAdmin.storage.from('avatars').upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage.from('avatars').getPublicUrl(fileName);
      avatarUrl = publicUrl;
    }

    const { data, error } = await supabaseAdmin.from('student').insert([
      { 
        name, 
        mykid_number, 
        parent_name, 
        parent_contact, 
        allergies, 
        class_id: classId, 
        image_url: avatarUrl 
      }
    ]).select();

    if (error) throw error;
    return NextResponse.json({ success: true, student: data[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('id');
    if (!studentId) throw new Error("Missing Student ID");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { error } = await supabaseAdmin.from('student').delete().eq('id', studentId);
    
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}