'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/app/utils/supabase'; 
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const [kindergartenName, setKindergartenName] = useState('');
  const [officeNumber, setOfficeNumber] = useState('');
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [address, setAddress] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

  // Fetch the existing profile data when the page loads
  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (user?.user_metadata) {
        setKindergartenName(user.user_metadata.kindergarten_name || '');
        setOfficeNumber(user.user_metadata.office_number || '');
        setOpenTime(user.user_metadata.open_time || '');
        setCloseTime(user.user_metadata.close_time || '');
        setAddress(user.user_metadata.address || '');
      }
      setFetching(false);
    };

    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    // Save the new data into the user's metadata in Supabase
    const { data, error } = await supabase.auth.updateUser({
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
      setMessage({ type: 'success', text: 'Settings updated successfully! It may take a refresh to see the name update in the sidebar.' });
    }
    
    setLoading(false);
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-primary font-medium animate-pulse">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-primary">Kindergarten Settings</h1>
        <p className="text-primary/70 mt-2 font-medium">Manage your organization's public profile and contact information.</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-primary/10 p-6 md:p-8">
        
        {message && (
          <div className={`mb-6 p-4 text-sm rounded-lg border font-bold ${
            message.type === 'error' 
              ? 'bg-red-50 text-secondary border-secondary/20' 
              : 'bg-green-50 text-green-700 border-green-200'
          }`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-6">
          
          {/* Kindergarten Name */}
          <div>
            <label htmlFor="kindergartenName" className="block text-sm font-semibold text-primary mb-1">
              Kindergarten Name
            </label>
            <input
              id="kindergartenName" type="text" required value={kindergartenName}
              onChange={(e) => setKindergartenName(e.target.value)}
              className="appearance-none block w-full px-4 py-2 border border-primary/30 rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all"
            />
          </div>

          {/* Contact Information */}
          <div>
            <label htmlFor="officeNumber" className="block text-sm font-semibold text-primary mb-1">
              Office Contact Number
            </label>
            <input
              id="officeNumber" type="tel" value={officeNumber}
              onChange={(e) => setOfficeNumber(e.target.value)}
              placeholder="+60 12-345 6789"
              className="appearance-none block w-full px-4 py-2 border border-primary/30 rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all"
            />
          </div>

          {/* Operating Hours Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="openTime" className="block text-sm font-semibold text-primary mb-1">
                Opening Time
              </label>
              <input
                id="openTime" type="time" value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="appearance-none block w-full px-4 py-2 border border-primary/30 rounded-lg shadow-sm text-primary focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label htmlFor="closeTime" className="block text-sm font-semibold text-primary mb-1">
                Closing Time
              </label>
              <input
                id="closeTime" type="time" value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="appearance-none block w-full px-4 py-2 border border-primary/30 rounded-lg shadow-sm text-primary focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Physical Address */}
          <div>
            <label htmlFor="address" className="block text-sm font-semibold text-primary mb-1">
              Physical Address
            </label>
            <textarea
              id="address" rows={3} value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Sunny Road, KL..."
              className="appearance-none block w-full px-4 py-3 border border-primary/30 rounded-lg shadow-sm text-primary placeholder-primary/40 focus:outline-none focus:ring-2 focus:ring-secondary focus:border-transparent transition-all resize-none"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-primary/10">
            <button
              type="submit" disabled={loading}
              className="w-full md:w-auto px-6 py-3 border border-transparent rounded-lg shadow-md text-base font-bold text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-70 transition-all"
            >
              {loading ? 'Saving Changes...' : 'Save Settings'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}