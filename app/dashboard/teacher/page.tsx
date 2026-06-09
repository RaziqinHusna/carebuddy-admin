'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../utils/supabase';
import { useRouter } from 'next/navigation';

function LoadingSpinner({ message = "Loading dashboard assets..." }: { message?: string }) {
  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-8 bg-white/50 backdrop-blur-sm rounded-xl">
      <div className="relative flex items-center justify-center">
        {/* Outer rotating accent layout wheel */}
        <div className="w-12 h-12 rounded-full border-4 border-primary/10 border-t-secondary animate-spin" />
        {/* Inner static branding icon frame */}
        <img src="/logo.png" alt="" className="w-6 h-6 object-contain absolute animate-pulse" />
      </div>
      <p className="mt-4 text-xs font-bold text-primary/60 tracking-wide uppercase animate-pulse">{message}</p>
    </div>
  );
}

type Teacher = {
  id: string;
  email: string;
  name?: string;
  staffId?: string;
  phone?: string;
  avatarUrl?: string;
  assignedClass?: string;
  status: 'success' | 'pending' | 'expired';
  joinedAt: string;
};

export default function TeachersManagementPage() {
  const router = useRouter();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // --- CONTROLLER FILTER STATES ---
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  // --- DYNAMIC COLUMN RESIZING CONFIGURATION PARAMETERS ---
  const [profileColumnWidth, setProfileColumnWidth] = useState(280); // Default width bounds for teacher name cell
  const isDraggingResize = useRef(false);
  const dragStartingXCoord = useRef(0);
  const dragStartingWidth = useRef(0);

  // --- CUSTOM POPUP STATES ---
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: 'success' | 'error' }>({ show: false, msg: '', type: 'success' });
  const [confirmDialog, setConfirmDialog] = useState<{ show: boolean; msg: string; onConfirm: () => void }>({ show: false, msg: '', onConfirm: () => {} });

  // --- INVITE MODAL STATES ---
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteStaffId, setInviteStaffId] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- LOCAL ERRORS STATE ---
  const [errors, setErrors] = useState<Record<string, string>>({});

  // --- MODIFY MODAL STATES ---
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
  const [modifyData, setModifyData] = useState<Teacher | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, msg, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 3000);
  };

  const fetchTeachers = async () => {
    try {
      setLoadingData(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showToast("Session expired. Please log in again.", "error");
        return;
      }

      // Explicitly pull the domain window origin to ensure absolute path matching on Vercel
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const response = await fetch(`${baseUrl}/api/teachers?adminId=${session.user.id}`);
      
      // Check if the server responded with an error code (e.g., 401, 500)
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server returned ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      
      if (data.teachers) {
        setTeachers(data.teachers);
      } else {
        setTeachers([]);
      }
    } catch (error: any) {
      console.error("Failed to fetch teachers:", error);
      // This will instantly print out the true cause of the empty array on your screen
      showToast(`Database connection failure: ${error.message || error}`, "error");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  // --- MOUSE TRACKING RESIZE MIGRATION INTERFACES ---
  const initiateColumnResize = (e: React.MouseEvent) => {
    isDraggingResize.current = true;
    dragStartingXCoord.current = e.clientX;
    dragStartingWidth.current = profileColumnWidth;

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    window.addEventListener('mousemove', processColumnResizeMove);
    window.addEventListener('mouseup', terminateColumnResize);
  };

  const processColumnResizeMove = (e: MouseEvent) => {
    if (!isDraggingResize.current) return;
    const computedDeltaX = e.clientX - dragStartingXCoord.current;
    
    // Bounds restricted securely between 160px and 600px to safeguard UI constraints cleanly
    const dynamicNewWidth = Math.max(160, Math.min(600, dragStartingWidth.current + computedDeltaX));
    setProfileColumnWidth(dynamicNewWidth);
  };

  const terminateColumnResize = () => {
    isDraggingResize.current = false;
    document.body.style.userSelect = '';
    document.body.style.cursor = '';

    window.removeEventListener('mousemove', processColumnResizeMove);
    window.removeEventListener('mouseup', terminateColumnResize);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  // --- REUSABLE CORE VALIDATION ROUTINE ---
  const validateTeacherData = (name: string, staffId: string, phone: string, isInvite: boolean, email?: string) => {
    const newErrors: Record<string, string> = {};
    const nameTrimmed = name.trim();
    const nameRegex = /^[A-Za-z\s'\-\.]+$/;
    const phoneRegex = /^01[0-9]-\d{7,8}$/;

    // 1. Name Check
    if (!nameTrimmed) {
      newErrors.name = "Full name is required.";
    } else if (nameTrimmed.length < 2) {
      newErrors.name = "Name must be at least 2 characters long.";
    } else if (nameTrimmed.length > 100) {
      newErrors.name = "Name cannot exceed 100 characters.";
    } else if (!nameRegex.test(nameTrimmed)) {
      newErrors.name = "Numbers and special symbols (except -, ', .) are restricted.";
    }

    // 2. Staff ID Check
    if (!staffId.trim()) {
      newErrors.staffId = "Staff ID is required.";
    }

    // 3. Phone Format Check
    if (!phone.trim()) {
      newErrors.phone = "Phone number is required.";
    } else if (!phoneRegex.test(phone)) {
      newErrors.phone = "Must follow format: 01x-xxxxxxx";
    }

    // 4. Invite-Only Email Check
    if (isInvite && email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email.trim()) {
        newErrors.email = "Email address is required.";
      } else if (!emailRegex.test(email)) {
        newErrors.email = "Provide a valid email destination layout.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateTeacherData(inviteName, inviteStaffId, invitePhone, true, inviteEmail)) return;
    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        showToast("Authentication error. Please log in again.", "error");
        setIsSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append('email', inviteEmail);
      formData.append('adminId', session.user.id);
      formData.append('name', inviteName);
      formData.append('staffId', inviteStaffId);
      formData.append('phone', invitePhone);
      if (selectedFile) formData.append('file', selectedFile);

      const response = await fetch('/api/invite', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.error) {
        showToast(`Failed to invite: ${result.error}`, "error");
      } else {
        showToast(`Success! Invitation sent to ${inviteEmail}.`);
        setInviteName('');
        setInviteStaffId('');
        setInviteEmail('');
        setInvitePhone('');
        setErrors({});
        setSelectedFile(null);
        setIsInviteModalOpen(false);
        fetchTeachers(); 
      }
    } catch (error) {
      showToast("Something went wrong connecting to the server.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openModifyModal = (teacher: Teacher) => {
    setModifyData({ ...teacher });
    setIsModifyModalOpen(true);
  };

  const executeSaveModify = async () => {
    if (!modifyData) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/teachers`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modifyData),
      });

      const result = await response.json();
      if (result.error) {
        showToast(`Failed to update: ${result.error}`, "error");
      } else {
        showToast("Teacher details updated successfully!");
        setIsModifyModalOpen(false);
        setErrors({});
        fetchTeachers();
      }
    } catch (error) {
      showToast("Server error while updating.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDelete = async () => {
    if (!modifyData) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/teachers?id=${modifyData.id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      if (result.error) {
        showToast(`Failed to delete: ${result.error}`, "error");
      } else {
        showToast("Teacher removed successfully.");
        setIsModifyModalOpen(false);
        setErrors({});
        fetchTeachers();
      }
    } catch (error) {
      showToast("Server error while deleting.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModifySaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modifyData) return;
    if (!validateTeacherData(modifyData.name || '', modifyData.staffId || '', modifyData.phone || '', false)) return;

    setConfirmDialog({
      show: true,
      msg: "Are you sure you want to save these changes?",
      onConfirm: executeSaveModify
    });
  };

  const handleModifyDeleteClick = () => {
    setConfirmDialog({
      show: true,
      msg: `Are you sure you want to completely remove ${modifyData?.name || 'this teacher'}? This cannot be undone.`,
      onConfirm: executeDelete
    });
  };

  const filteredTeachers = teachers.filter((teacher) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      !query ||
      (teacher.name || '').toLowerCase().includes(query) ||
      (teacher.staffId || '').toLowerCase().includes(query) ||
      (teacher.phone || '').toLowerCase().includes(query) ||
      (teacher.email || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'all' || teacher.status === statusFilter;
    const matchesClass = classFilter === 'all' || teacher.assignedClass === classFilter;

    return matchesSearch && matchesStatus && matchesClass;
  });

  const uniqueClassrooms = Array.from(
    new Set(teachers.map(t => t.assignedClass).filter(Boolean))
  ) as string[];

  const clearActiveFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setClassFilter('all');
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* TOAST NOTIFICATIONS */}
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

      {/* CONFIRMATION DIALOG */}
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

      {/* INVITE MODAL */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Invite New Teacher</h3>
              <button onClick={() => { setIsInviteModalOpen(false); setErrors({}); }} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="p-6 space-y-4 overflow-hidden">
              <div>
                <label className="block text-sm font-semibold text-primary mb-2">Profile Picture</label>
                <div className="mt-1 flex justify-center px-4 py-4 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary hover:bg-secondary/5 transition-all relative group cursor-pointer">
                  <div className="space-y-1 text-center">
                    {selectedFile ? (
                      <div className="text-xs text-secondary font-medium truncate max-w-[280px]">Selected: {selectedFile.name}</div>
                    ) : (
                      <>
                        <div className="flex text-xs text-primary/60 justify-center font-semibold">
                          <span className="relative cursor-pointer text-secondary hover:text-secondary/80 focus-within:outline-none">
                            <span>Upload photo</span>
                            <input id="file-upload" name="file-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                          </span>
                        </div>
                        <p className="text-[10px] text-primary/40">PNG, JPG up to 2MB</p>
                      </>
                    )}
                  </div>
                  <label htmlFor="file-upload" className="absolute inset-0 cursor-pointer"></label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <div className="col-span-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-semibold text-primary">Full Name <span className="text-secondary">*</span></label>
                    <div className="relative group/tooltip inline-block">
                      <span className="cursor-help text-xs font-bold text-primary/40 hover:text-secondary transition-colors bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                      {/* FIXED: Placed top-full to eliminate modal header occlusion overlaps */}
                      <div className="absolute top-full right-0 mt-1 w-52 p-2.5 bg-primary text-[11px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-top-right">
                        Accepts letters, spaces, hyphens, and apostrophes.<br />
                        <span className="text-secondary font-bold">No numbers or symbols allowed.</span>
                      </div>
                    </div>
                  </div>
                  <input type="text" value={inviteName} onChange={(e) => setInviteName(e.target.value)} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.name ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Enter full name" />
                  {errors.name && <p className="text-[10px] text-secondary font-bold mt-1">{errors.name}</p>}
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1">Staff ID <span className="text-secondary">*</span></label>
                  <input type="text" value={inviteStaffId} onChange={(e) => setInviteStaffId(e.target.value)} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.staffId ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="TCH-001" />
                  {errors.staffId && <p className="text-[10px] text-secondary font-bold mt-1">{errors.staffId}</p>}
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-semibold text-primary">Phone Number <span className="text-secondary">*</span></label>
                    <div className="relative group/tooltip inline-block">
                      <span className="cursor-help text-xs font-bold text-primary/40 hover:text-secondary transition-colors bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                      {/* FIXED: Placed top-full to eliminate modal header occlusion overlaps */}
                      <div className="absolute top-full right-0 mt-1 w-52 p-2.5 bg-primary text-[11px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-top-right">
                        Must match Malaysian mobile sequencing template:<br />
                        <span className="text-secondary font-bold">e.g., 012-3456789</span>
                      </div>
                    </div>
                  </div>
                  <input type="tel" value={invitePhone} onChange={(e) => setInvitePhone(e.target.value)} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.phone ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="01x-xxxxxxx" />
                  {errors.phone && <p className="text-[10px] text-secondary font-bold mt-1">{errors.phone}</p>}
                </div>
                
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-primary mb-1">Email Address <span className="text-secondary">*</span></label>
                  <input type="text" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.email ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="name@kindergarten.com" />
                  {errors.email && <p className="text-[10px] text-secondary font-bold mt-1">{errors.email}</p>}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button type="button" onClick={() => { setIsInviteModalOpen(false); setErrors({}); }} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors text-sm">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md text-sm">
                  {isSubmitting ? 'Sending...' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FIXED: PARALLEL NON-SCROLLABLE MODIFY MODAL WITH UNIFORM VALIDATION RULES & TOOLTIPS */}
      {isModifyModalOpen && modifyData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Modify Teacher</h3>
              <button onClick={() => { setIsModifyModalOpen(false); setErrors({}); }} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleModifySaveClick} className="p-6 space-y-4 overflow-hidden">
              <div className="col-span-2">
                <label className="block text-sm font-semibold text-primary mb-1">Email Address (Uneditable)</label>
                <input type="email" value={modifyData.email} disabled className="w-full px-3 py-2 border border-primary/10 bg-primary/5 rounded-lg text-primary/60 outline-none cursor-not-allowed text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <div className="col-span-2">
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-semibold text-primary">Full Name <span className="text-secondary">*</span></label>
                    <div className="relative group/tooltip inline-block">
                      <span className="cursor-help text-xs font-bold text-primary/40 hover:text-secondary transition-colors bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                      {/* FIXED: Placed top-full to eliminate modal header occlusion overlaps */}
                      <div className="absolute top-full right-0 mt-1 w-52 p-2.5 bg-primary text-[11px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-top-right">
                        Accepts letters, spaces, hyphens, and apostrophes.<br />
                        <span className="text-secondary font-bold">No numbers or symbols allowed.</span>
                      </div>
                    </div>
                  </div>
                  <input type="text" value={modifyData.name || ''} onChange={(e) => setModifyData({ ...modifyData, name: e.target.value })} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.name ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Enter full name" />
                  {errors.name && <p className="text-[10px] text-secondary font-bold mt-1">{errors.name}</p>}
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1">Staff ID <span className="text-secondary">*</span></label>
                  <input type="text" value={modifyData.staffId || ''} onChange={(e) => setModifyData({ ...modifyData, staffId: e.target.value })} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.staffId ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="TCH-001" />
                  {errors.staffId && <p className="text-[10px] text-secondary font-bold mt-1">{errors.staffId}</p>}
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-semibold text-primary">Phone Number <span className="text-secondary">*</span></label>
                    <div className="relative group/tooltip inline-block">
                      <span className="cursor-help text-xs font-bold text-primary/40 hover:text-secondary transition-colors bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                      {/* FIXED: Placed top-full to eliminate modal header occlusion overlaps */}
                      <div className="absolute top-full right-0 mt-1 w-52 p-2.5 bg-primary text-[11px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-top-right">
                        Must match Malaysian mobile sequencing template:<br />
                        <span className="text-secondary font-bold">e.g., 012-3456789</span>
                      </div>
                    </div>
                  </div>
                  <input type="tel" value={modifyData.phone || ''} onChange={(e) => setModifyData({ ...modifyData, phone: e.target.value })} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.phone ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="012-3456789" />
                  {errors.phone && <p className="text-[10px] text-secondary font-bold mt-1">{errors.phone}</p>}
                </div>
              </div>

              <div className="pt-6 flex justify-between items-center border-t border-primary/10 mt-6">
                <button type="button" onClick={handleModifyDeleteClick} className="px-4 py-2 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-colors text-sm">
                  Delete Teacher
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsModifyModalOpen(false); setErrors({}); }} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors text-sm">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md text-sm">
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DASHBOARD ALIGNED HEADER */}
      <div className="flex justify-between items-center mb-5 shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-primary">Teacher Management</h2>
        </div>
        <button 
          onClick={() => setIsInviteModalOpen(true)}
          className="bg-secondary text-white px-5 py-2.5 rounded-xl hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2 text-sm"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Invite Teacher
        </button>
      </div>

      {/* SEARCH TOOLBAR WITH INLINE INTEGRATED RESET ('X') INTERFACE */}
      <div style={{ backgroundColor: '#fefbf8' }} className="p-3 rounded-xl shadow-md mb-5 flex flex-col sm:flex-row gap-3 shrink-0 items-center border border-primary/5">
        <div className="relative w-full sm:flex-1">
          <svg className="w-4 h-4 text-primary/40 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, staff ID, phone, or email..."
            className="w-full pl-9 pr-8 py-2 text-sm text-primary placeholder-primary/40 bg-white border border-stone-200 focus:border-secondary focus:ring-2 focus:ring-secondary/10 rounded-xl outline-none transition-all"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/30 hover:text-secondary transition-colors"
              title="Clear Search"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-primary/50 uppercase tracking-wider hidden md:inline">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-32 px-3 py-2 text-xs font-bold bg-white border border-stone-200 rounded-xl text-primary focus:ring-2 focus:ring-secondary/20 outline-none cursor-pointer shadow-sm"
            >
              <option value="all">All Statuses</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>
      </div>
        
      {/* DATAGRID DISPLAY CANVAS WITH DRAG-RESIZABLE COLUMN PROFILING AND STRICT CONTAINER SCROLLING */}
      <div className="flex-1 bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-auto custom-scrollbar">
          {/* FIXED: Changed layout class from 'table-fixed' to 'table-auto' so it fits by default and only scrolls when pulled wide */}
          <table className="w-full text-left border-collapse table-auto relative">
            <thead>
              <tr className="bg-tertiary/50 border-b border-primary/10 text-primary font-bold text-sm sticky top-0 z-10 backdrop-blur-md">
                {/* Dynamically assign variable pixel width configurations from hook state */}
                <th 
                  style={{ width: `${profileColumnWidth}px` }} 
                  className="p-4 min-w-[12rem] max-w-xl relative group/resize select-none"
                >
                  <span>Teacher</span>
                  {/* Invisible structural draggable divider link mapping */}
                  <div 
                    onMouseDown={initiateColumnResize}
                    className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize bg-transparent group-hover/resize:bg-secondary/30 hover:!bg-secondary transition-colors z-20"
                  />
                </th>
                {/* Removed fixed hardcoded width columns so they autoscale dynamically to fill container */}
                <th className="p-4">Staff ID</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Joined Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6 w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingData ? (
                <tr>
                  <td colSpan={6} className="p-12">
                    <div className="h-40 w-full flex items-center justify-center">
                      <LoadingSpinner message="Loading Teachers..." />
                    </div>
                  </td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12">
                    <div className="mx-auto max-w-sm flex flex-col items-center text-center p-6 bg-tertiary/30 rounded-2xl border border-primary/5 shadow-inner">
                      <img 
                        src="/logo.png" 
                        alt="CareBuddy Workspace" 
                        className="w-14 h-14 object-contain mb-3 animate-pulse"
                      />
                      <h4 className="text-sm font-bold text-primary">No Staff Profiles Tracked</h4>
                      <p className="text-xs font-medium text-primary/50 mt-1 mb-4 max-w-[260px]">
                        Your kindergarten dashboard has no active members. Click below to register faculty members.
                      </p>
                      <button 
                        onClick={() => setIsInviteModalOpen(true)}
                        className="px-4 py-1.5 text-xs font-bold bg-white text-secondary hover:bg-secondary/5 rounded-xl border border-secondary/20 transition-all shadow-sm"
                      >
                        Invite First Teacher
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12">
                    <div className="mx-auto max-w-sm flex flex-col items-center text-center p-6 bg-tertiary/30 rounded-2xl border border-primary/5 shadow-inner">
                      <img 
                        src="/logo.png" 
                        alt="CareBuddy Filtering" 
                        className="w-14 h-14 object-contain mb-3 opacity-60"
                      />
                      <h4 className="text-sm font-bold text-primary">No Staff Matches Discovered</h4>
                      <p className="text-xs font-medium text-primary/50 mt-1 mb-4 max-w-[260px]">
                         
                      </p>
                      <button 
                        onClick={clearActiveFilters}
                        className="px-4 py-1.5 text-xs font-bold bg-white text-secondary hover:bg-secondary/5 rounded-xl border border-secondary/20 transition-all shadow-sm"
                      >
                        Reset 
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((teacher) => (
                  <tr key={teacher.id} className="border-b border-primary/5 hover:bg-tertiary/30 transition-colors">
                    {/* Enforces clean string clipping if column is compressed tiny by user */}
                    <td style={{ maxWidth: `${profileColumnWidth}px` }} className="p-4 overflow-hidden">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                          {teacher.avatarUrl ? (
                            <img src={teacher.avatarUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <svg className="h-6 w-6 text-primary/40" fill="currentColor" viewBox="0 0 24 24"><path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-primary truncate" title={teacher.name}>{teacher.name || 'Pending Setup'}</div>
                          <div className="text-sm text-primary/60 truncate" title={teacher.email}>{teacher.email}</div>
                        </div>
                      </div>
                    </td>
                    
                    <td className="p-4 text-primary font-medium truncate">{teacher.staffId || '-'}</td>
                    <td className="p-4 text-primary font-medium truncate">{teacher.phone || '-'}</td>
                    <td className="p-4 text-primary/70 text-sm font-medium truncate">{teacher.joinedAt}</td>
                    
                    <td className="p-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-bold rounded-full border
                        ${teacher.status === 'success' ? 'bg-green-100 text-green-800 border-green-200' : ''}
                        ${teacher.status === 'pending' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : ''}
                        ${teacher.status === 'expired' ? 'bg-red-100 text-red-800 border-red-200' : ''}
                      `}>
                        {teacher.status.charAt(0).toUpperCase() + teacher.status.slice(1)}
                      </span>
                    </td>
                    
                    <td className="p-4 text-right pr-6" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={() => openModifyModal(teacher)}
                        className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10 inline-flex items-center justify-center shrink-0"
                        title="Modify Teacher Details"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}