'use client';

import { useState, useEffect } from 'react';
import { supabase } from './utils/supabase';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null); 
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [view, setView] = useState<'login' | 'update-password' | 'success' | 'forgot-password'>('login');
  const router = useRouter();

  useEffect(() => {
    // 1. Capture the URL hash fragments
    const hash = window.location.hash;
    
    // 2. Catch BOTH password recovery AND new teacher invitations!
    if (
      hash.includes('type=recovery') || 
      hash.includes('type=invite') || 
      hash.includes('access_token')
    ) {
      setView('update-password');
    }

    // 3. Keep your existing error description parser intact
    if (hash.includes('error_description')) {
      const params = new URLSearchParams(hash.replace('#', '?'));
      const errorMsg = params.get('error_description');
      if (errorMsg) setError(errorMsg.replace(/\+/g, ' '));
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'USER_UPDATED') {
        setView('update-password');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Look up user metadata by email first to check role before password verification
    try {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const checkResponse = await fetch(`${baseUrl}/api/teachers?email=${encodeURIComponent(email)}`);
      
      if (checkResponse.ok) {
        const checkData = await checkResponse.json();
        if (checkData.isTeacher) {
          setError("Access Denied: Teachers must use the CareBuddy mobile app.");
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.log("Pre-auth role check bypassed.");
    }

    // Run standard auth check for admins
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Fallback Role Bouncer (for valid credentials)
    if (data.user?.user_metadata?.role === 'teacher') {
      await supabase.auth.signOut();
      setError("Access Denied: Teachers must use the CareBuddy mobile app.");
      setLoading(false);
      return;
    }

    document.cookie = "sb-auth=true; path=/; max-age=86400";
    router.push('/dashboard');
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}`, 
    });

    if (error) {
      setError(error.message);
    } else {
      setMessage("Reset link sent! Please check your email inbox.");
    }
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      await supabase.auth.signOut();
      setView('success');
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-tertiary p-4 flex items-center justify-center overflow-hidden font-sans box-border select-none">
      <div className="w-full max-w-md max-h-[95dvh] flex flex-col justify-center min-h-0">
        
        {/* Logo Header */}
        <div className="w-full max-w-md flex flex-col items-center mb-3 shrink">
          <img 
            src="/logo.png" 
            alt="CareBuddy Bear" 
            className="w-20 h-20 md:w-22 md:h-22 object-contain mb-1 shrink"
          />
          <h2 className="text-center text-3xl font-extrabold tracking-tight leading-none">
            <span className="text-primary">Care</span>
            <span className="text-secondary">Buddy</span>
          </h2>
          <p className="mt-1.5 text-center text-sm font-medium text-primary/80">
            {view === 'login' ? 'Caring for little ones, together' : 'Account Management Portal'}
          </p>
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md min-h-0 shrink">
          <div className="w-full max-w-md bg-white p-6 shadow-xl rounded-2xl border border-primary/5 flex flex-col max-h-[65vh] md:max-h-[70vh] min-h-0">
            
            {/* Alerts Container */}
            <div className="shrink-0">
              {error && (
                <div className="mb-4 p-3 text-xs bg-red-50 text-secondary rounded-md border border-secondary/20 text-center font-bold shadow-sm leading-normal">
                  {error}
                </div>
              )}

              {message && (
                <div className="mb-4 p-3 text-xs bg-green-50 text-green-700 rounded-md border border-green-200 text-center font-bold shadow-sm leading-normal">
                  {message}
                </div>
              )}
            </div>

            {/* Main Form Fields Container */}
            {/* FIXED: Added px-1 and py-1 to keep input borders from being clipped on the side */}
            <div className="flex-1 overflow-y-auto min-h-0 px-1 py-1 pr-1.5 custom-scrollbar">
              {view === 'login' && (
                <>
                  <form className="space-y-3" onSubmit={handleLogin}>
                    <div>
                      <label htmlFor="email" className="block text-sm font-semibold text-primary mb-1">
                        Email Address
                      </label>
                      <input
                        id="email" type="email" required value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="appearance-none block w-full px-3 py-1.5 border border-primary/30 rounded-lg shadow-sm text-primary text-sm placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all"
                        placeholder="kindergarten@carebuddy.com"
                      />
                    </div>

                    <div>
                      <label htmlFor="password" className="block text-sm font-semibold text-primary mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="password" 
                          type={showPassword ? "text" : "password"} 
                          required value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="appearance-none block w-full px-3 py-1.5 border border-primary/30 rounded-lg shadow-sm text-primary text-sm placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all pr-12"
                          placeholder="Enter your password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-primary/50 hover:text-primary transition-colors"
                        >
                          {showPassword ? (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end mt-1">
                      <button 
                        type="button"
                        onClick={() => { setView('forgot-password'); setError(null); setMessage(null); }}
                        className="text-xs font-semibold text-secondary hover:text-secondary/80 transition-colors"
                      >
                        Forget Password?
                      </button>
                    </div>

                    <button
                      type="submit" disabled={loading}
                      className="w-full flex justify-center py-2 px-3 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-70 transition-all !mt-4"
                    >
                      {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                  </form>
                  
                  <div className="mt-4 text-center border-t border-primary/10 pt-3">
                    <p className="text-xs font-medium text-primary/80">
                      Get Started With CareBuddy{' '}
                      <Link href="/register" className="text-blue-600 hover:text-blue-700 hover:underline font-bold transition-colors">
                        Register Now
                      </Link>
                    </p>
                  </div>
                </>
              )}

              {/* View: Forgot Password */}
              {view === 'forgot-password' && (
                <>
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-bold text-primary">Reset Password</h3>
                    <p className="text-xs text-primary/70 mt-1 font-medium">Enter your email and we'll send you a recovery link.</p>
                  </div>
                  <form className="space-y-4" onSubmit={handleForgotPassword}>
                    <div>
                      <label htmlFor="reset-email" className="block text-sm font-semibold text-primary mb-1">
                        Email Address
                      </label>
                      <input
                        id="reset-email" type="email" required value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="appearance-none block w-full px-3 py-1.5 border border-primary/30 rounded-lg shadow-sm text-primary text-sm placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all"
                        placeholder="your@email.com"
                      />
                    </div>
                    <button
                      type="submit" disabled={loading}
                      className="w-full flex justify-center py-2 px-3 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-70 transition-all !mt-4"
                    >
                      {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                  </form>
                  <div className="mt-4 text-center">
                    <button 
                      onClick={() => { setView('login'); setError(null); setMessage(null); }}
                      className="text-xs font-bold text-primary/60 hover:text-primary transition-colors"
                    >
                      ← Back to Login
                    </button>
                  </div>
                </>
              )}

              {/* View: Update Password */}
              {view === 'update-password' && (
                <form className="space-y-4" onSubmit={handleUpdatePassword}>
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-bold text-primary">Secure Your Account</h3>
                    <p className="text-xs text-primary/70 mt-1 font-medium">Please set your new password below.</p>
                  </div>
                  <div>
                    <label htmlFor="new-password" className="block text-sm font-semibold text-primary mb-1">New Password</label>
                    <div className="relative">
                      <input
                        id="new-password" 
                        type={showPassword ? "text" : "password"} 
                        required minLength={6} value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="appearance-none block w-full px-3 py-1.5 border border-primary/30 rounded-lg shadow-sm text-primary text-sm placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all pr-12"
                        placeholder="Minimum 6 characters"
                      />
                      <button
                        type="button"
                        onClick={() => { setShowPassword(!showPassword); }}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-primary/50 hover:text-primary transition-colors"
                      >
                        {showPassword ? (
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268-2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit" disabled={loading}
                    className="w-full flex justify-center py-2 px-3 border border-transparent rounded-lg shadow-md text-sm font-bold text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-70 transition-all !mt-4"
                  >
                    {loading ? 'Saving...' : 'Set Password'}
                  </button>
                </form>
              )}

              {view === 'success' && (
                <div className="text-center py-2 space-y-4">
                  <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-secondary/10 mb-3">
                    <svg className="h-6 w-6 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-primary">Success!</h3>
                  <p className="text-xs text-primary/80 leading-relaxed font-medium">
                    Your password has been updated. You can now log in with your new credentials.
                  </p>
                  <div className="pt-3 border-t border-primary/10 mt-3">
                    <button 
                      onClick={() => setView('login')}
                      className="text-xs font-bold text-primary/60 hover:text-primary transition-colors"
                    >
                      Return to Login
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}