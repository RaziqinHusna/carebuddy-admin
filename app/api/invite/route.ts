import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    console.log("1. API hit! Receiving FormData...");

    // 1. Unpack the FormData instead of JSON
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

    // 2. If there is an image, upload it to the 'avatars' bucket first!
    if (file) {
      console.log("2. Image detected! Uploading to Storage...");
      
      // Create a unique file name using the timestamp so images don't overwrite each other
      const fileExt = file.name.split('.').pop();
      const fileName = `${adminId}-${Date.now()}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) {
        console.log("STORAGE ERROR:", uploadError.message);
        throw uploadError;
      }

      // 3. Get the public URL for the image we just saved
      const { data: { publicUrl } } = supabaseAdmin.storage
        .from('avatars')
        .getPublicUrl(fileName);
        
      avatarUrl = publicUrl;
      console.log("3. Image uploaded successfully! URL:", avatarUrl);
    }

    console.log(`4. Attempting to invite ${email}...`);
    
    // 4. Inject the text AND the new avatarUrl into the database
    const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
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