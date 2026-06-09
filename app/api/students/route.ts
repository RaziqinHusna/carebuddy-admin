import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    if (!classId) throw new Error("Missing Class ID");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    // Make sure your table is exactly named 'student' in Supabase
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
    
    // Catching all the NEW variables from the frontend
    const classId = formData.get('classId') as string;
    const full_name = formData.get('full_name') as string;
    const mykid_number = formData.get('mykid_number') as string;
    const parent1_name = formData.get('parent1_name') as string;
    const parent1_phone = formData.get('parent1_phone') as string;
    const parent1_email = formData.get('parent1_email') as string;
    const parent2_name = formData.get('parent2_name') as string;
    const parent2_phone = formData.get('parent2_phone') as string;
    const parent2_email = formData.get('parent2_email') as string;
    const health_issue = formData.get('health_issue') as string;
    const file = formData.get('file') as File | null;

    if (!classId || !full_name || !parent1_name || !parent1_phone) {
      throw new Error("Missing required fields.");
    }

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    
    const { data: existingStudent, error: lookupError } = await supabaseAdmin
      .from('student')
      .select('full_name')
      .eq('mykid_number', mykid_number.trim())
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (existingStudent) {
      return NextResponse.json({ error: `Identification match error: A student with this MyKid number is already registered under the profile of ${existingStudent.full_name}.` }, { status: 400 });
    }
    
    let avatarUrl = '';

    // Image Upload Logic (Kept exactly from your snippet)
    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `student-${classId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabaseAdmin.storage.from('avatars').upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabaseAdmin.storage.from('avatars').getPublicUrl(fileName);
      avatarUrl = publicUrl;
    }

    // Insert into the 'student' table
    const { data, error } = await supabaseAdmin.from('student').insert([
      { 
        class_id: classId, 
        full_name, 
        mykid_number, 
        parent1_name, 
        parent1_phone, 
        parent1_email,
        parent2_name: parent2_name || null,
        parent2_phone: parent2_phone || null,
        parent2_email: parent2_email || null,
        health_issue, 
        image_url: avatarUrl 
      }
    ]).select();

    if (error) throw error;
    return NextResponse.json({ success: true, student: data[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

// THE NEW PUT ROUTE: Handles saving the data when the admin modifies a student
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    
    const { 
      id, full_name, mykid_number, 
      parent1_name, parent1_phone, parent1_email, 
      parent2_name, parent2_phone, parent2_email, 
      health_issue 
    } = body;

    if (!id || !full_name || !parent1_name) throw new Error("Missing required fields.");

    const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

    const { data, error } = await supabaseAdmin
      .from('student')
      .update({
        full_name,
        mykid_number,
        parent1_name,
        parent1_phone,
        parent1_email,
        parent2_name: parent2_name || null,
        parent2_phone: parent2_phone || null,
        parent2_email: parent2_email || null,
        health_issue
      })
      .eq('id', id)
      .select();

    if (error) throw error;
    return NextResponse.json({ success: true, student: data[0] });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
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