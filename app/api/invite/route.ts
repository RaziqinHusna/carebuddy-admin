import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    console.log("1. API hit! Receiving FormData...");

    const formData = await request.formData();
    const email = formData.get('email') as string;
    const adminId = formData.get('adminId') as string;
    const name = formData.get('name') as string;
    const staffId = formData.get('staffId') as string;
    const file = formData.get('file') as File | null;
    const phone = formData.get('phone') as string; 

    if (!email || !adminId) {
      throw new Error("Missing email or adminId in request.");
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    let avatarUrl = '';

    if (file) {
      console.log("2. Image detected! Uploading to Storage...");
      const fileExt = file.name.split('.').pop();
      const fileName = `${adminId}-${Date.now()}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) {
        console.log("STORAGE ERROR:", uploadError.message);
        throw uploadError;
      }

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from('avatars')
        .getPublicUrl(fileName);
        
      avatarUrl = publicUrl;
      console.log("3. Image uploaded successfully! URL:", avatarUrl);
    }

    // Capture the exact domain url sending the invite dynamically (Vercel vs Localhost)
    const requestUrl = new URL(request.url);
    const origin = requestUrl.origin;

    console.log(`4. Attempting to invite ${email} with redirect target...`);
    
    // FIXED: Explicitly pass options.redirectTo to stop Supabase from dumping tokens
    const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${origin}`, // This forces the confirmation token hash to bind directly to your main page layout!
      data: { 
        kindergarten_id: adminId, 
        role: 'teacher',
        full_name: name,
        staff_id: staffId,
        avatar_url: avatarUrl,
        phone: phone,
      }
    });

    if (error) throw error;

    console.log("5. Success! Invite sent.");
    return NextResponse.json({ success: true, data });
    
  } catch (error: any) {
    console.log("CRITICAL API CRASH:", error.message);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}