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
  assigned_teacher?: string; 
};

type Teacher = {
  id: string;
  email: string;
  name?: string;
};

export default function ClassManagementPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // --- CUSTOM POPUP STATES ---
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: 'success' | 'error' }>({ show: false, msg: '', type: 'success' });
  const [confirmDialog, setConfirmDialog] = useState<{ show: boolean; msg: string; onConfirm: () => void }>({ show: false, msg: '', onConfirm: () => {} });

  // --- MODAL STATES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
  const [activeClass, setActiveClass] = useState<ClassItem | null>(null);
  
  // --- FORM STATES ---
  const [className, setClassName] = useState('');
  const [classDescription, setClassDescription] = useState('');
  const [assignedTeacher, setAssignedTeacher] = useState(''); 
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, msg, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return; 

      const adminId = session.user.id;

      // 1. Fetch Classes
      const classResponse = await fetch(`/api/classes?adminId=${adminId}`);
      const classData = await classResponse.json();
      if (classData.classes) {
        setClasses(classData.classes);
      }

      // 2. Fetch Teachers for the Dropdown
      const teacherResponse = await fetch(`/api/teachers?adminId=${adminId}`);
      const teacherData = await teacherResponse.json();
      if (teacherData.teachers) {
        setTeachers(teacherData.teachers);
      }

    } catch (error) {
      console.error("Failed to fetch data:", error);
      showToast("Failed to load dashboard data.", "error");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const resetForm = () => {
    setClassName('');
    setClassDescription('');
    setAssignedTeacher('');
    setSelectedFile(null);
    setActiveClass(null);
  };

  // --- ADD CLASS LOGIC ---
  const handleAddClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showToast("Authentication error. Please log in again.", "error");
        setIsSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append('adminId', session.user.id);
      formData.append('name', className);
      formData.append('description', classDescription);
      formData.append('assignedTeacher', assignedTeacher); 
      if (selectedFile) formData.append('file', selectedFile);

      const response = await fetch('/api/classes', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.error) {
        showToast(`Failed to add class: ${result.error}`, "error");
      } else {
        showToast("Class created successfully!");
        resetForm();
        setIsModalOpen(false);
        fetchData(); 
      }
    } catch (error) {
      showToast("Something went wrong connecting to the server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- MODIFY LOGIC ---
  const openModifyModal = (cls: ClassItem) => {
    setActiveClass(cls);
    // THE FIX: Added || '' to prevent React uncontrolled input crashes if data is null
    setClassName(cls.name || '');
    setClassDescription(cls.description || '');
    setAssignedTeacher(cls.assigned_teacher || '');
    setIsModifyModalOpen(true);
  };

  const handleModifySaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmDialog({
      show: true,
      msg: "Are you sure you want to save these changes?",
      onConfirm: executeModifySave
    });
  };

  const executeModifySave = async () => {
    if (!activeClass) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      const payload = {
        id: activeClass.id,
        name: className,
        description: classDescription,
        // Explicitly send null if the string is empty
        assigned_teacher: assignedTeacher === '' ? null : assignedTeacher
      };

      const response = await fetch(`/api/classes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      // Safely read the response as raw text first
      const text = await response.text();
      
      // If the backend returns an empty string (Turbopack quirk)
      if (!text) {
        if (response.ok) {
          showToast("Class details updated successfully!");
          setIsModifyModalOpen(false);
          resetForm();
          fetchData();
          return;
        } else {
          showToast(`Server Error: HTTP ${response.status}`, "error");
          setIsSubmitting(false);
          return;
        }
      }

      // If we do have text, parse it safely
      const result = JSON.parse(text);

      if (result.error) {
        showToast(`Failed to update class: ${result.error}`, "error");
      } else {
        showToast("Class details updated successfully!");
        setIsModifyModalOpen(false);
        resetForm();
        fetchData();
      }
    } catch (error) {
      console.error("Fetch Error:", error);
      showToast("Server error while updating.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- DELETE LOGIC ---
  const handleDeleteClick = () => {
    setConfirmDialog({
      show: true,
      msg: `Are you sure you want to completely delete ${activeClass?.name}? This will affect all students inside this class and cannot be undone.`,
      onConfirm: executeDelete
    });
  };

  const executeDelete = async () => {
    if (!activeClass) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);
    
    try {
      const response = await fetch(`/api/classes?id=${activeClass.id}`, { method: 'DELETE' });
      
      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch (err) {
        console.error("Backend Crash Response:", text);
        showToast("API Route Error. Check your F12 Console.", "error");
        setIsSubmitting(false);
        return;
      }

      if (result.error) {
        showToast(`Failed to delete: ${result.error}`, "error");
      } else {
        showToast("Class deleted successfully.");
        setIsModifyModalOpen(false);
        resetForm();
        fetchData();
      }
    } catch (error) {
      showToast("Server error while deleting class.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* 1. CUSTOM TOAST NOTIFICATION */}
      {toast.show && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl font-medium border ${
            toast.type === 'error' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-green-50 text-green-800 border-green-200'
          }`}>
            <span>{toast.msg}</span>
            <button onClick={() => setToast({ ...toast, show: false })} className="ml-2 hover:opacity-70 transition-opacity">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
      )}

      {/* 2. CUSTOM CONFIRMATION DIALOG */}
      {confirmDialog.show && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-primary mb-2">Are you sure?</h3>
            <p className="text-primary/70 mb-6 font-medium leading-relaxed">{confirmDialog.msg}</p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setConfirmDialog({ show: false, msg: '', onConfirm: () => {} })}
                className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 transition-colors"
              >
                Yes, Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. ADD / MODIFY CLASS MODAL */}
      {(isModalOpen || isModifyModalOpen) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">{isModifyModalOpen ? 'Modify Class' : 'Add New Class'}</h3>
              <button onClick={() => { setIsModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={isModifyModalOpen ? handleModifySaveClick : handleAddClassSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Class Image Upload */}
              {!isModifyModalOpen && (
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
              )}

              {/* Text Inputs */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Class Name</label>
                <input type="text" required value={className} onChange={(e) => setClassName(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary focus:border-transparent outline-none bg-white" placeholder="e.g. Starfish Class" />
              </div>
              
              {/* ASSIGNED TEACHER DROPDOWN */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Assigned Teacher</label>
                <select 
                  value={assignedTeacher} 
                  onChange={(e) => setAssignedTeacher(e.target.value)} 
                  className={`w-full px-3 py-2 border border-primary/20 rounded-lg focus:ring-2 focus:ring-secondary focus:border-transparent outline-none bg-white ${assignedTeacher === '' ? 'text-primary/50' : 'text-primary'}`}
                >
                  <option value="" disabled>Select a teacher...</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id} className="text-primary">
                      {teacher.name || 'Pending Teacher'} ({teacher.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Description</label>
                <textarea required value={classDescription} onChange={(e) => setClassDescription(e.target.value)} rows={3} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary focus:border-transparent outline-none bg-white resize-none" placeholder="Age 4-5 students..." />
              </div>

              <div className="pt-6 flex justify-between items-center border-t border-primary/10 mt-6">
                {isModifyModalOpen ? (
                  <button type="button" onClick={handleDeleteClick} className="px-4 py-2 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-colors">
                    Delete Class
                  </button>
                ) : <div></div>}
                
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md">
                    {isSubmitting ? 'Saving...' : 'Save Class'}
                  </button>
                </div>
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
              <th className="p-4">Assigned Teacher</th>
              <th className="p-4">Description</th>
              <th className="p-4">Created Date</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loadingData ? (
              <tr><td colSpan={5} className="p-8 text-center text-primary/60 font-medium">Loading classes...</td></tr>
            ) : classes.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-primary/60 font-medium">No classes found. Click "Add Class" to start!</td></tr>
            ) : (
              classes.map((cls) => {
                
                // LOOKUP LOGIC: Find the matching teacher for this class
                const assignedTeacherObj = teachers.find(t => t.id === cls.assigned_teacher);

                return (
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

                    {/* ASSIGNED TEACHER CELL */}
                    <td className="p-4">
                      {assignedTeacherObj ? (
                        <div className="flex flex-col">
                          <span className="font-bold text-primary">{assignedTeacherObj.name || 'Pending Teacher'}</span>
                          <span className="text-xs text-primary/60">{assignedTeacherObj.email}</span>
                        </div>
                      ) : (
                        <span className="text-primary/40 italic text-sm font-medium">Unassigned</span>
                      )}
                    </td>

                    <td className="p-4 text-primary/70 text-sm font-medium whitespace-normal max-w-xs truncate">{cls.description}</td>
                    <td className="p-4 text-primary/70 text-sm font-medium">{new Date(cls.created_at).toLocaleDateString()}</td>
                    
                    {/* MODIFY ACTIONS */}
                    <td className="p-4 text-right">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation(); 
                          openModifyModal(cls);
                        }}
                        className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10"
                        title="Modify Class"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}