'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabase';
import { useRouter } from 'next/navigation';


type Teacher = {
  id: string;
  email: string;
  name?: string;
  staffId?: string;
  phone?: string; // Added phone number
  avatarUrl?: string;
  status: 'success' | 'pending' | 'expired';
  joinedAt: string;
};

export default function TeachersManagementPage() {
  const router = useRouter();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // --- CUSTOM POPUP STATES ---
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: 'success' | 'error' }>({ show: false, msg: '', type: 'success' });
  const [confirmDialog, setConfirmDialog] = useState<{ show: boolean; msg: string; onConfirm: () => void }>({ show: false, msg: '', onConfirm: () => {} });

  // --- INVITE MODAL STATES ---
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteStaffId, setInviteStaffId] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState(''); // Added phone state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(`/api/teachers?adminId=${session.user.id}`);
      const data = await response.json();
      
      if (data.teachers) {
        setTeachers(data.teachers);
      }
    } catch (error) {
      console.error("Failed to fetch teachers:", error);
      showToast("Failed to load teachers data.", "error");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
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
      formData.append('email', inviteEmail);
      formData.append('adminId', session.user.id);
      formData.append('name', inviteName);
      formData.append('staffId', inviteStaffId);
      formData.append('phone', invitePhone); // Sending phone to backend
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

  // --- MODIFICATION & DELETION LOGIC ---

  const openModifyModal = (teacher: Teacher) => {
    setModifyData({ ...teacher });
    setIsModifyModalOpen(true);
  };

  const executeSaveModify = async () => {
    if (!modifyData) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      // Replace with your actual update API endpoint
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
        fetchTeachers();
      }
    } catch (error) {
      showToast("Server error while deleting.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Triggering the custom confirmation dialogs
  const handleModifySaveClick = (e: React.FormEvent) => {
    e.preventDefault();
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

      {/* 3. INVITE MODAL */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Invite New Teacher</h3>
              <button onClick={() => setIsInviteModalOpen(false)} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Profile Picture Upload Zone */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-2">Profile Picture</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary hover:bg-secondary/5 transition-all relative group cursor-pointer">
                  <div className="space-y-1 text-center">
                    {selectedFile ? (
                      <div className="text-sm text-secondary font-medium">Selected: {selectedFile.name}</div>
                    ) : (
                      <>
                        <svg className="mx-auto h-12 w-12 text-primary/30 group-hover:text-secondary/50 transition-colors" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="flex text-sm text-primary/60 justify-center">
                          <span className="relative cursor-pointer rounded-md font-medium text-secondary hover:text-secondary/80 focus-within:outline-none">
                            <span>Upload a file</span>
                            <input id="file-upload" name="file-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                          </span>
                        </div>
                        <p className="text-xs text-primary/40">PNG, JPG up to 2MB</p>
                      </>
                    )}
                  </div>
                  <label htmlFor="file-upload" className="absolute inset-0 cursor-pointer"></label>
                </div>
              </div>

              {/* Text Inputs */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-primary mb-1">Full Name</label>
                  <input type="text" required value={inviteName} onChange={(e) => setInviteName(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="e.g. Siti Nurhaliza" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1">Staff ID</label>
                  <input type="text" required value={inviteStaffId} onChange={(e) => setInviteStaffId(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="TCH-001" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1">Phone Number</label>
                  <input type="tel" required value={invitePhone} onChange={(e) => setInvitePhone(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="012-3456789" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-primary mb-1">Email Address</label>
                  <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="teacher@kindergarten.com" />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsInviteModalOpen(false)} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md">
                  {isSubmitting ? 'Sending...' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODIFY MODAL */}
      {isModifyModalOpen && modifyData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Modify Teacher</h3>
              <button onClick={() => setIsModifyModalOpen(false)} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleModifySaveClick} className="p-6 space-y-4">
              
              <div className="col-span-2">
                <label className="block text-sm font-semibold text-primary mb-1">Email Address (Uneditable)</label>
                {/* Email is disabled and grayed out */}
                <input type="email" value={modifyData.email} disabled className="w-full px-3 py-2 border border-primary/10 bg-primary/5 rounded-lg text-primary/60 outline-none cursor-not-allowed" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-primary mb-1">Full Name</label>
                  <input type="text" required value={modifyData.name || ''} onChange={(e) => setModifyData({ ...modifyData, name: e.target.value })} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1">Staff ID</label>
                  <input type="text" required value={modifyData.staffId || ''} onChange={(e) => setModifyData({ ...modifyData, staffId: e.target.value })} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1">Phone Number</label>
                  <input type="tel" required value={modifyData.phone || ''} onChange={(e) => setModifyData({ ...modifyData, phone: e.target.value })} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" />
                </div>
              </div>

              <div className="pt-6 flex justify-between items-center border-t border-primary/10 mt-6">
                <button type="button" onClick={handleModifyDeleteClick} className="px-4 py-2 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-colors">
                  Delete Teacher
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setIsModifyModalOpen(false)} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md">
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-primary">Teachers Management</h2>
        <button 
          onClick={() => setIsInviteModalOpen(true)}
          className="bg-secondary text-white px-5 py-2.5 rounded-lg hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Invite Teacher
        </button>
      </div>
        
      {/* TABLE SECTION */}
      <div className="bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-tertiary/50 border-b border-primary/10 text-primary font-bold text-sm">
              <th className="p-4">Teacher</th>
              <th className="p-4">Staff ID</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Joined Date</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loadingData ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-primary/60 font-medium">Loading teachers...</td>
              </tr>
            ) : teachers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-primary/60 font-medium">No teachers found. Click "Invite Teacher" to add your staff!</td>
              </tr>
            ) : (
              teachers.map((teacher) => (
                <tr key={teacher.id} className="border-b border-primary/5 hover:bg-tertiary/30 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                        {teacher.avatarUrl ? (
                          <img src={teacher.avatarUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <svg className="h-6 w-6 text-primary/40" fill="currentColor" viewBox="0 0 24 24"><path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-primary">{teacher.name || 'Pending Setup'}</div>
                        <div className="text-sm text-primary/60">{teacher.email}</div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4 text-primary font-medium">{teacher.staffId || '-'}</td>
                  <td className="p-4 text-primary font-medium">{teacher.phone || '-'}</td>
                  <td className="p-4 text-primary/70 text-sm font-medium">{teacher.joinedAt}</td>
                  
                  <td className="p-4">
                    <span className={`px-3 py-1 text-xs font-bold rounded-full border
                      ${teacher.status === 'success' ? 'bg-green-100 text-green-800 border-green-200' : ''}
                      ${teacher.status === 'pending' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : ''}
                      ${teacher.status === 'expired' ? 'bg-red-100 text-red-800 border-red-200' : ''}
                    `}>
                      {teacher.status.charAt(0).toUpperCase() + teacher.status.slice(1)}
                    </span>
                  </td>
                  
                  {/* Changed from Delete Trash Icon to a Modify Pencil Icon */}
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => openModifyModal(teacher)}
                      className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10 inline-flex items-center gap-2 font-bold text-sm"
                      title="Modify Teacher"
                    >
                      Modify
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
    </>
  );
}