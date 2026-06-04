'use client';

import { useState } from 'react';
import { supabase } from '../utils/supabase'; 
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const [kindergartenName, setKindergartenName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);
  
  // Localized error object matrix state matching your Teachers Management Page
  const [errors, setErrors] = useState<Record<string, string>>({});
  const router = useRouter();

  // --- CORE VALIDATION ENGINE ROUTINE ---
  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    const nameTrimmed = kindergartenName.trim();
    const emailTrimmed = email.trim();

    // 1. Kindergarten Name Bounds Check (3 to 50 characters)
    if (nameTrimmed.length < 3) {
      newErrors.kindergartenName = "Name must be at least 3 characters long.";
    } else if (nameTrimmed.length > 50) {
      newErrors.kindergartenName = "Name cannot exceed 50 characters.";
    }

    // 2. Email Pattern Sequence Check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrimmed)) {
      newErrors.email = "Please enter a valid email address.";
    }

    // 3. Password Complexity Engine Check
    // Enforces: >= 6 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special character symbol
    if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters long.";
    } else {
      const hasUppercase = /[A-Z]/.test(password);
      const hasLowercase = /[a-z]/.test(password);
      const hasNumber = /\d/.test(password);
      const hasSymbol = /[!@#$%^&*(),.?":{}|<>_]/.test(password);

      if (!hasUppercase || !hasLowercase || !hasNumber || !hasSymbol) {
        newErrors.password = "Must contain uppercase, lowercase, number, and special character.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    // Halt submission if any field rules fail validation checks
    if (!validateForm()) return;

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: password,
      options: {
        data: {
          kindergarten_name: kindergartenName.trim(),
          role: 'admin'
        }
      }
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
      setLoading(false);
    } else {
      setMessage({ type: 'success', text: 'Registration successful! You can now log in.' });
      setErrors({});
      setTimeout(() => {
        router.push('/');
      }, 2000);
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-tertiary p-4 flex items-center justify-center overflow-hidden font-sans box-border">
      <div className="w-full max-w-md flex flex-col justify-center">
        
        {/* Unified Branded Logo Header */}
        <div className="w-full max-w-md flex flex-col items-center mb-4 shrink-0">
          <img 
            src="/logo.png" 
            alt="CareBuddy Bear" 
            className="w-24 h-24 object-contain mb-1"
          />
          <h2 className="text-center text-3xl font-extrabold tracking-tight">
            <span className="text-primary">Care</span>
            <span className="text-secondary">Buddy</span>
          </h2>
          <p className="mt-1.5 text-center text-sm font-medium text-primary/80">
            Register your kindergarten
          </p>
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="w-full max-w-md bg-white p-6 md:p-7 shadow-xl rounded-2xl border border-primary/5 flex flex-col">
            
            {message && (
              <div className={`mb-4 p-3 text-sm rounded-md border text-center font-bold shadow-sm ${
                message.type === 'error' 
                  ? 'bg-red-50 text-secondary border-secondary/20' 
                  : 'bg-green-50 text-green-700 border-green-200'
              }`}>
                {message.text}
              </div>
            )}

            <form className="space-y-3.5" onSubmit={handleRegister} noValidate>
              
              {/* Kindergarten Name Field */}
              <div>
                <label htmlFor="kindergartenName" className="block text-sm font-semibold text-primary mb-1">
                  Kindergarten Name
                </label>
                <input
                  id="kindergartenName" 
                  type="text" 
                  required 
                  value={kindergartenName}
                  onChange={(e) => setKindergartenName(e.target.value)}
                  className={`appearance-none block w-full px-3 py-2 border rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent sm:text-sm transition-all ${
                    errors.kindergartenName ? 'border-secondary bg-red-50/20' : 'border-primary/30'
                  }`}
                  placeholder="e.g. Sunny Days Kindergarten"
                />
                {errors.kindergartenName && (
                  <p className="text-[10px] text-secondary font-bold mt-1 animate-in fade-in duration-150">
                    {errors.kindergartenName}
                  </p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-primary mb-1">
                  Email Address
                </label>
                <input
                  id="email" 
                  type="email" 
                  required 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`appearance-none block w-full px-3 py-2 border rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent sm:text-sm transition-all ${
                    errors.email ? 'border-secondary bg-red-50/20' : 'border-primary/30'
                  }`}
                  placeholder="kindergarten@carebuddy.com"
                />
                {errors.email && (
                  <p className="text-[10px] text-secondary font-bold mt-1 animate-in fade-in duration-150">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password Field with Dynamic Password Complexity Visual Feedback */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label htmlFor="password" className="block text-sm font-semibold text-primary">
                    Password
                  </label>
                  <div className="relative group/tooltip inline-block">
                    <span className="cursor-help text-[10px] font-bold text-primary/40 hover:text-secondary transition-colors bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                    <div className="absolute bottom-full right-0 mb-1.5 w-56 p-2.5 bg-primary text-[10px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-bottom-right">
                      Must be at least 6 characters and contain:<br />
                      • 1 Uppercase & 1 Lowercase letter<br />
                      • 1 Numeric digit (0-9)<br />
                      • 1 Special character symbol (!@#$%)
                    </div>
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    required 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`appearance-none block w-full px-3 py-2 border rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent sm:text-sm transition-all pr-12 ${
                      errors.password ? 'border-secondary bg-red-50/20' : 'border-primary/30'
                    }`}
                    placeholder="Create a strong password"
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
                {errors.password && (
                  <p className="text-[10px] text-secondary font-bold mt-1 animate-in fade-in duration-150">
                    {errors.password}
                  </p>
                )}
              </div>

              <button
                type="submit" 
                disabled={loading}
                className="w-full flex justify-center py-2 px-3 border border-transparent rounded-lg shadow-md text-base font-bold text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-70 transition-all !mt-5"
              >
                {loading ? 'Registering...' : 'Sign Up'}
              </button>
            </form>
            
            <div className="mt-4 text-center border-t border-primary/10 pt-4">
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