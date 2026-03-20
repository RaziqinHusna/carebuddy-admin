'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabase';
import { useRouter } from 'next/navigation';

type ClassItem = {
  id: string;
  name: string;
  description: string;
  image_url: string;
  created_at: string;
};

export default function ClassManagementPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [className, setClassName] = useState('');
  const [classDescription, setClassDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchClasses = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return; 

      const response = await fetch(`/api/classes?adminId=${session.user.id}`);
      const data = await response.json();
      
      if (data.classes) {
        setClasses(data.classes);
      }
    } catch (error) {
      console.error("Failed to fetch classes:", error);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleAddClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert("Authentication error. Please log in again.");
        return;
      }

      const formData = new FormData();
      formData.append('adminId', session.user.id);
      formData.append('name', className);
      formData.append('description', classDescription);
      if (selectedFile) formData.append('file', selectedFile);

      const response = await fetch('/api/classes', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.error) {
        alert(`Failed to add class: ${result.error}`);
      } else {
        setClassName('');
        setClassDescription('');
        setSelectedFile(null);
        setIsModalOpen(false);
        fetchClasses(); 
      }
    } catch (error) {
      alert("Something went wrong connecting to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (classId: string, name: string) => {
    const isConfirmed = window.confirm(`Are you sure you want to delete ${name}? This will affect all students in this class.`);
    if (!isConfirmed) return;

    try {
      const response = await fetch(`/api/classes?id=${classId}`, { method: 'DELETE' });
      const result = await response.json();

      if (result.error) {
        alert(`Failed to delete: ${result.error}`);
      } else {
        fetchClasses();
      }
    } catch (error) {
      alert("Something went wrong.");
    }
  };

  return (
    <>
      {/* --- ADD CLASS MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Add New Class</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddClassSubmit} className="p-6 space-y-4">
              
              {/* Class Image Upload */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-2">Class Image (Optional)</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary hover:bg-secondary/5 transition-all relative group cursor-pointer">
                  <div className="space-y-1 text-center">
                    {selectedFile ? (
                      <div className="text-sm text-secondary font-medium">Selected: {selectedFile.name}</div>
                    ) : (
                      <>
                        <svg className="mx-auto h-12 w-12 text-primary/30 group-hover:text-secondary/50 transition-colors" stroke="currentColor" fill="none" viewBox="0 0 48 48"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        <div className="flex text-sm text-primary/60 justify-center">
                          <span className="relative cursor-pointer rounded-md font-medium text-secondary hover:text-secondary/80 focus-within:outline-none">
                            <span>Upload a file</span>
                            <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  <label className="absolute inset-0 cursor-pointer">
                    <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                  </label>
                </div>
              </div>

              {/* Text Inputs */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Class Name</label>
                <input type="text" required value={className} onChange={(e) => setClassName(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary focus:border-transparent outline-none" placeholder="e.g. Starfish Class" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Description</label>
                <textarea required value={classDescription} onChange={(e) => setClassDescription(e.target.value)} rows={3} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary focus:border-transparent outline-none" placeholder="Age 4-5 students..." />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-primary font-medium hover:bg-primary/5 rounded-lg transition-colors">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md">
                  {isSubmitting ? 'Saving...' : 'Save Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-primary">Class Management</h2>
        <button onClick={() => setIsModalOpen(true)} className="bg-secondary text-white px-5 py-2.5 rounded-lg hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Class
        </button>
      </div>
        
      {/* TABLE SECTION */}
      <div className="bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-tertiary/50 border-b border-primary/10 text-primary font-bold text-sm">
              <th className="p-4">Class Profile</th> 
              <th className="p-4">Description</th>
              <th className="p-4">Created Date</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loadingData ? (
              <tr><td colSpan={4} className="p-8 text-center text-primary/60 font-medium">Loading classes...</td></tr>
            ) : classes.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-primary/60 font-medium">No classes found. Click "Add Class" to start!</td></tr>
            ) : (
              classes.map((cls) => (
                <tr 
                  key={cls.id} 
                  onClick={() => router.push(`/dashboard/class/${cls.id}`)}
                  className="border-b border-primary/5 hover:bg-tertiary/30 transition-colors cursor-pointer"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                        {cls.image_url ? (
                          <img src={cls.image_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <svg className="h-6 w-6 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                        )}
                      </div>
                      <div className="font-bold text-primary">{cls.name}</div>
                    </div>
                  </td>
                  <td className="p-4 text-primary/70 text-sm font-medium whitespace-normal max-w-xs truncate">{cls.description}</td>
                  <td className="p-4 text-primary/70 text-sm font-medium">{new Date(cls.created_at).toLocaleDateString()}</td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation(); // STOPS the row click from triggering!
                        handleDelete(cls.id, cls.name);
                      }}
                      className="text-primary/40 hover:text-red-600 transition-colors p-2 rounded-full hover:bg-red-50"
                      title="Delete Class"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}