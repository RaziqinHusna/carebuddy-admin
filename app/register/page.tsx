'use client';

import { useState } from 'react';
import { supabase } from '../utils/supabase'; // Adjust path if necessary based on your structure
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const [kindergartenName, setKindergartenName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    // Call Supabase to create the user and save the Kindergarten Name in user_metadata
    const { data, error } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          kindergarten_name: kindergartenName,
          // You might also want to set a default role here, e.g., role: 'admin'
        }
      }
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
      setLoading(false);
    } else {
      setMessage({ type: 'success', text: 'Registration successful! You can now log in.' });
      setTimeout(() => {
        router.push('/');
      }, 2000);
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-tertiary p-6 md:p-12 flex items-center justify-center overflow-hidden font-sans box-border">
      
      <div className="w-full max-w-md max-h-full flex flex-col justify-center">
        
        {/* Logo Section matched to Login Page */}
        <div className="w-full max-w-md flex flex-col items-center mb-4 shrink-0">
          <img 
            src="/logo.png" 
            alt="CareBuddy Bear" 
            className="w-27 h-27 object-contain mb-2"
          />
          <h2 className="text-center text-3xl font-extrabold tracking-tight">
            <span className="text-primary">Care</span>
            <span className="text-secondary">Buddy</span>
          </h2>
          <p className="mt-2 text-center text-sm font-small text-primary/80">
            Register your kindergarten
          </p>
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="w-full max-w-md bg-white p-6 md:p-8 shadow-xl rounded-2xl border border-primary/5 flex flex-col shrink max-h-full overflow-y-auto custom-scrollbar">
            
            {message && (
              <div className={`mb-6 p-3 text-sm rounded-md border text-center font-bold shadow-sm ${
                message.type === 'error' 
                  ? 'bg-red-50 text-secondary border-secondary/20' 
                  : 'bg-green-50 text-green-700 border-green-200'
              }`}>
                {message.text}
              </div>
            )}

            <form className="space-y-4" onSubmit={handleRegister}>
              
              {/* Kindergarten Name Field */}
              <div>
                <label htmlFor="kindergartenName" className="block text-sm font-semibold text-primary mb-1">
                  Kindergarten Name
                </label>
                <input
                  id="kindergartenName" type="text" required value={kindergartenName}
                  onChange={(e) => setKindergartenName(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-primary/30 rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent sm:text-sm transition-all"
                  placeholder="e.g. Sunny Days Kindergarten"
                />
              </div>

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-primary mb-1">
                  Email Address
                </label>
                <input
                  id="email" type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-primary/30 rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent sm:text-sm transition-all"
                  placeholder="kindergarten@carebuddy.com"
                />
              </div>

              {/* Password Field with Toggle */}
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-primary mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    required value={password} minLength={6}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-primary/30 rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent sm:text-sm transition-all pr-12"
                    placeholder="Create a password (min 6 chars)"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-primary/50 hover:text-primary transition-colors"
                  >
                    {showPassword ? (
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit" disabled={loading}
                className="w-full flex justify-center py-2 px-3 border border-transparent rounded-lg shadow-md text-base font-bold text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-70 transition-all mt-6"
              >
                {loading ? 'Registering...' : 'Sign Up'}
              </button>
            </form>
            
            <div className="mt-5 text-center border-t border-primary/10 pt-6">
              <p className="text-sm font-medium text-primary/80">
                Already have an account?{' '}
                <Link href="/" className="text-blue-600 hover:text-blue-700 hover:underline font-bold transition-colors">
                  Sign In
                </Link>
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}