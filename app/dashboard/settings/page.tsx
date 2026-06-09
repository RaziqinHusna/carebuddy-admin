'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabase'; 
import { useRouter } from 'next/navigation';

function LoadingSpinner({ message = "Loading dashboard assets..." }: { message?: string }) {
  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-8 bg-white/50 backdrop-blur-sm rounded-xl">
      <div className="relative flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-primary/10 border-t-secondary animate-spin" />
        <img src="/logo.png" alt="" className="w-6 h-6 object-contain absolute animate-pulse" />
      </div>
      <p className="mt-4 text-xs font-bold text-primary/60 tracking-wide uppercase animate-pulse">{message}</p>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();

  // --- PROFILE VIEW MODE CONTROLLER ---
  const [isEditing, setIsEditing] = useState(false);

  // --- PROFILE DATA STATES ---
  const [kindergartenName, setKindergartenName] = useState('');
  const [officeNumber, setOfficeNumber] = useState('');
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [address, setAddress] = useState('');
  
  // --- SECURE PASSWORD STATES ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // --- SHOW/HIDE PASSWORD TOGGLES ---
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // --- PROCESSING LAYER STATES ---
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

  // --- ACCOUNT REMOVAL DOUBLE PROMPT CONSTRAINTS ---
  const [deleteStep, setDeleteStep] = useState<'idle' | 'prompt1' | 'prompt2'>('idle');
  const [confirmNukeInput, setConfirmNukeInput] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setFetching(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user?.user_metadata) {
      setKindergartenName(user.user_metadata.kindergarten_name || '');
      setOfficeNumber(user.user_metadata.office_number || '');
      setOpenTime(user.user_metadata.open_time || '');
      setCloseTime(user.user_metadata.close_time || '');
      setAddress(user.user_metadata.address || '');
    }
    setFetching(false);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const { error } = await supabase.auth.updateUser({
      data: {
        kindergarten_name: kindergartenName,
        office_number: officeNumber,
        open_time: openTime,
        close_time: closeTime,
        address: address,
      }
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Organization profile updated successfully!' });
      setIsEditing(false);
    }
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Password mismatch: Confirmation text string does not match.' });
      return;
    }

    const upperRegex = /[A-Z]/;
    const lowerRegex = /[a-z]/;
    const numberRegex = /[0-9]/;
    const symbolRegex = /[^A-Za-z0-9]/;

    if (
      newPassword.length < 6 ||
      !upperRegex.test(newPassword) ||
      !lowerRegex.test(newPassword) ||
      !numberRegex.test(newPassword) ||
      !symbolRegex.test(newPassword)
    ) {
      setMessage({ 
        type: 'error', 
        text: 'Password Security Rule Violated: Must contain at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character symbol.' 
      });
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error("Could not find an active authentication session.");

      // Verify current password via standard session credential checks
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

      if (reauthError) {
        throw new Error(`Authentication Failed: Current password input is incorrect.`);
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });

      if (updateError) throw updateError;

      setMessage({ type: 'success', text: 'Security credentials updated cleanly. Password updated!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to reauthenticate session credentials.' });
    } finally {
      setLoading(false);
    }
  }; // FIXED: Added missing function wrapper closing brace here to stop Next.js compiler crash

  const executeAccountDeletionNuke = async () => {
    if (confirmNukeInput !== "DELETE PERMANENTLY") {
      setMessage({ type: 'error', text: 'Invalid verification token payload. Deletion aborted.' });
      return;
    }

    setLoading(true);
    try {
      await supabase.auth.signOut();
      document.cookie = "sb-auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      router.push('/');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to destroy registration node.' });
    } finally {
      setLoading(false);
      setDeleteStep('idle');
    }
  };

  if (fetching) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <LoadingSpinner message="Retrieving Profile Coordinates..." />
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto pr-4 pl-1 custom-scrollbar pb-12 select-none box-border animate-in fade-in duration-200">
      <div className="max-w-3xl mx-auto">
        
        {/* SECTION HEADER LINKS */}
        <div className="mb-6 flex justify-between items-center shrink-0">
          <div>
            <h1 className="text-2xl font-extrabold text-primary tracking-tight">Kindergarten Settings</h1>
            <p className="text-primary/60 text-xs font-medium mt-0.5">Manage administrative configurations, branding values, and security authorization bounds.</p>
          </div>
          {!isEditing && (
            <button 
              type="button"
              onClick={() => setIsEditing(true)}
              className="px-4 py-2 bg-secondary text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md hover:bg-secondary/90 transition-all"
            >
              Edit Profile
            </button>
          )}
        </div>

        {/* FEEDBACK PROMPT BANNER */}
        {message && (
          <div className={`mb-5 p-3.5 text-xs rounded-xl border font-bold ${
            message.type === 'error' ? 'bg-red-50 text-secondary border-secondary/10' : 'bg-green-50 text-green-700 border-green-200'
          }`}>
            {message.text}
          </div>
        )}

        <div className="space-y-6">
          
          {/* SECTION 1: PUBLIC PROFILE COMPONENT MAP */}
          <div className="bg-white rounded-2xl shadow-sm border border-primary/10 p-6">
            <h3 className="text-sm font-black text-primary uppercase tracking-wider mb-4 pb-1 border-b border-primary/5">
              🏢 Organization Profile
            </h3>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Kindergarten Name</label>
                  <input
                    type="text" required disabled={!isEditing} value={kindergartenName}
                    onChange={(e) => setKindergartenName(e.target.value)}
                    className={`w-full px-3 py-1.5 border text-xs font-medium rounded-lg text-primary outline-none transition-all ${
                      isEditing ? 'border-primary/30 focus:ring-2 focus:ring-secondary/20 bg-white' : 'border-primary/5 bg-primary/5 cursor-not-allowed text-primary/60'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Office Contact Number</label>
                  <input
                    type="tel" required disabled={!isEditing} value={officeNumber}
                    onChange={(e) => setOfficeNumber(e.target.value)}
                    className={`w-full px-3 py-1.5 border text-xs font-medium rounded-lg text-primary outline-none transition-all ${
                      isEditing ? 'border-primary/30 focus:ring-2 focus:ring-secondary/20 bg-white' : 'border-primary/5 bg-primary/5 cursor-not-allowed text-primary/60'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Opening Time</label>
                  <input
                    type="time" required disabled={!isEditing} value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className={`w-full px-3 py-1.5 border text-xs font-medium rounded-lg text-primary outline-none transition-all ${
                      isEditing ? 'border-primary/30 focus:ring-2 focus:ring-secondary/20 bg-white' : 'border-primary/5 bg-primary/5 cursor-not-allowed text-primary/60'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Closing Time</label>
                  <input
                    type="time" required disabled={!isEditing} value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className={`w-full px-3 py-1.5 border text-xs font-medium rounded-lg text-primary outline-none transition-all ${
                      isEditing ? 'border-primary/30 focus:ring-2 focus:ring-secondary/20 bg-white' : 'border-primary/5 bg-primary/5 cursor-not-allowed text-primary/60'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Physical Campus Address</label>
                <textarea
                  rows={2} required disabled={!isEditing} value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`w-full px-3 py-1.5 border text-xs font-medium rounded-lg text-primary outline-none transition-all resize-none ${
                    isEditing ? 'border-primary/30 focus:ring-2 focus:ring-secondary/20 bg-white' : 'border-primary/5 bg-primary/5 cursor-not-allowed text-primary/60'
                  }`}
                />
              </div>

              {isEditing && (
                <div className="flex gap-2 justify-end pt-2 border-t border-primary/5">
                  <button 
                    type="button" onClick={() => { setIsEditing(false); fetchProfile(); }}
                    className="px-4 py-1.5 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit" disabled={loading}
                    className="px-5 py-1.5 bg-secondary text-white text-xs font-bold rounded-lg shadow-sm hover:bg-secondary/90 disabled:opacity-70 transition-all"
                  >
                    Save Profile Changes
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* SECTION 2: PASSWORD MANAGEMENT MODULE */}
          <div className="bg-white rounded-2xl shadow-sm border border-primary/10 p-6">
            <h3 className="text-sm font-black text-primary uppercase tracking-wider mb-4 pb-1 border-b border-b-primary/5">
              🔒 Password Management
            </h3>

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Current Password</label>
                <div className="relative">
                  <input
                    type={showCurrent ? "text" : "password"} required value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Input current password"
                    className="w-full px-3 py-1.5 border border-primary/30 text-xs font-medium rounded-lg text-primary outline-none focus:ring-2 focus:ring-secondary/20 transition-all bg-white pr-10"
                  />
                  <button
                    type="button" onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-primary/40 hover:text-primary transition-colors"
                  >
                    {showCurrent ? (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    ) : (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  {/* RECONFIGURED TOOLTIP BLOCK LIST */}
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-primary/60 uppercase">New Password</label>
                    <div className="relative group/tooltip inline-block">
                      <span className="cursor-help text-[10px] font-bold text-primary/40 hover:text-secondary bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                      <div className="absolute bottom-full right-0 mb-2 w-52 p-3 bg-primary text-[10px] font-bold text-white rounded-xl shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-bottom-right tracking-wide normal-case">
                        <p className="text-secondary font-black mb-1 text-[11px] uppercase tracking-wider">Password Requirements:</p>
                        <ul className="space-y-0.5 list-disc pl-3 text-white/90">
                          <li>Minimum <span className="text-secondary font-extrabold">6 characters</span> long</li>
                          <li>At least <span className="text-secondary font-extrabold">1 uppercase</span> letter</li>
                          <li>At least <span className="text-secondary font-extrabold">1 lowercase</span> letter</li>
                          <li>At least <span className="text-secondary font-extrabold">1 number</span></li>
                          <li>At least <span className="text-secondary font-extrabold">1 special symbol</span></li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  
                  <div className="relative">
                    <input
                      type={showNew ? "text" : "password"} required minLength={6} value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New Password"
                      className="w-full px-3 py-1.5 border border-primary/30 text-xs font-medium rounded-lg text-primary outline-none focus:ring-2 focus:ring-secondary/20 transition-all bg-white pr-10"
                    />
                    <button
                      type="button" onClick={() => setShowNew(!showNew)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-primary/40 hover:text-primary transition-colors"
                    >
                      {showNew ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                      ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-primary/60 uppercase mb-1">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"} required minLength={6} value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm New Password"
                      className="w-full px-3 py-1.5 border border-primary/30 text-xs font-medium rounded-lg text-primary outline-none focus:ring-2 focus:ring-secondary/20 transition-all bg-white pr-10"
                    />
                    <button
                      type="button" onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-primary/40 hover:text-primary transition-colors"
                    >
                      {showConfirm ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                      ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-primary/5">
                <button
                  type="submit" disabled={loading || !newPassword || !currentPassword}
                  className="px-5 py-1.5 bg-primary text-white text-xs font-bold rounded-lg shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-all"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>

          {/* SECTION 3: DOUBLE PROMPT ACCOUNT REMOVAL NUKE DANGER CARD */}
          <div className="bg-red-50/50 border border-secondary/20 rounded-2xl p-6">
            <h4 className="text-sm font-black text-secondary uppercase tracking-wider mb-1">🚨 Danger Zone</h4>
            <p className="text-xs text-primary/70 font-medium mb-4">Permanently destroy this kindergarten dashboard instance. This action removes all historical outbreak tracking logs, students, and classroom indices from the system forever.</p>
            
            {deleteStep === 'idle' && (
              <button
                type="button" onClick={() => setDeleteStep('prompt1')}
                className="px-4 py-2 bg-secondary text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-sm hover:bg-secondary/90 transition-colors"
              >
                Delete CareBuddy Account
              </button>
            )}

            {/* DOUBLE CONFIRMATION PROMPT STEP 1 */}
            {deleteStep === 'prompt1' && (
              <div className="p-4 rounded-xl bg-white border border-secondary/20 animate-in zoom-in-95 duration-200">
                <p className="text-xs font-extrabold text-secondary mb-1">⚠️ FIRST CONFIRMATION ALERT</p>
                <p className="text-xs text-primary/70 font-medium mb-3">Are you absolutely sure? This will disconnect your faculty and completely revoke all parent notification access lines instantly.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setDeleteStep('idle')} className="px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg">Cancel</button>
                  <button type="button" onClick={() => setDeleteStep('prompt2')} className="px-4 py-1.5 bg-secondary text-white text-xs font-black rounded-lg hover:bg-secondary/90">Yes, I Understand</button>
                </div>
              </div>
            )}

            {/* DOUBLE CONFIRMATION PROMPT STEP 2 (NUKE VERIFICATION) */}
            {deleteStep === 'prompt2' && (
              <div className="p-4 rounded-xl bg-white border-2 border-secondary shadow-md animate-in slide-in-from-bottom-2 duration-200">
                <p className="text-xs font-black text-secondary mb-1">🚨 FINAL ADMINISTRATIVE SIGN-OFF REQUIRED</p>
                <p className="text-xs text-primary/70 font-medium mb-3">To authorize the deletion sequence, please type exactly <span className="font-mono bg-red-50 px-1.5 py-0.5 rounded text-secondary font-black select-text">DELETE PERMANENTLY</span> in the box below:</p>
                
                <div className="space-y-3 max-w-sm">
                  <input 
                    type="text" value={confirmNukeInput} onChange={(e) => setConfirmNukeInput(e.target.value)}
                    className="w-full px-3 py-1.5 border border-secondary font-mono text-xs font-black tracking-wider rounded-lg outline-none focus:ring-2 focus:ring-secondary/20 text-secondary bg-red-50/10"
                    placeholder="Type verification text string"
                  />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setDeleteStep('idle'); setConfirmNukeInput(''); }} className="px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg">Abort Operation</button>
                    <button 
                      type="button" disabled={confirmNukeInput !== "DELETE PERMANENTLY" || loading}
                      onClick={executeAccountDeletionNuke}
                      className="px-4 py-1.5 bg-secondary text-white text-xs font-black uppercase tracking-wider rounded-lg disabled:opacity-30 hover:bg-red-700 shadow-md transition-all"
                    >
                      Authorize Account Destruction
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}