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

  // --- CONTROLLER FILTER STATES ---
  const [searchQuery, setSearchQuery] = useState('');

  // --- DYNAMIC COLUMN RESIZING CONFIGURATION PARAMETERS ---
  const [profileColumnWidth, setProfileColumnWidth] = useState(280); // Lowered default slightly to prevent initial scrolling on compact monitors
  const isDraggingResize = useRef(false);
  const dragStartingXCoord = useRef(0);
  const dragStartingWidth = useRef(0);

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

  // --- LOCAL ERRORS STATE ---
  const [errors, setErrors] = useState<Record<string, string>>({});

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

      // 2. Fetch Teachers for the Dropdown & Lookups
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
      const file = e.target.files[0];
      
      // 2MB in bytes = 2 * 1024 * 1024
      if (file.size > 2 * 1024 * 1024) {
        showToast("File is too large! Please upload an image under 2MB.", "error");
        e.target.value = ""; // Reset the input element field
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const resetForm = () => {
    setClassName('');
    setClassDescription('');
    setAssignedTeacher('');
    setSelectedFile(null);
    setActiveClass(null);
    setErrors({});
  };

  // --- STRICT FORM VALIDATOR WORKER ---
  const validateClassForm = () => {
    const newErrors: Record<string, string> = {};
    const nameTrimmed = className.trim();
    const nameRegex = /^[A-Za-z0-9\s'\-\.]+$/;

    if (!nameTrimmed) {
      newErrors.name = "Class name is required.";
    } else if (nameTrimmed.length < 3) {
      newErrors.name = "Name must be at least 3 characters long.";
    } else if (nameTrimmed.length > 50) {
      newErrors.name = "Name cannot exceed 50 characters.";
    } else if (!nameRegex.test(nameTrimmed)) {
      newErrors.name = "Special symbols (except dashes, dots, apostrophes) are restricted.";
    }

    if (!assignedTeacher) {
      newErrors.teacher = "Please assign a faculty manager to this classroom cohort.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- ADD CLASS LOGIC ---
  const handleAddClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateClassForm()) return;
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
      formData.append('name', className.trim());
      formData.append('description', classDescription.trim());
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
    setClassName(cls.name || '');
    setClassDescription(cls.description || '');
    setAssignedTeacher(cls.assigned_teacher || '');
    setIsModifyModalOpen(true);
  };

  const handleModifySaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateClassForm()) return;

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
        name: className.trim(),
        description: classDescription.trim(),
        assigned_teacher: assignedTeacher === '' ? null : assignedTeacher
      };

      const response = await fetch(`/api/classes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const text = await response.text();
      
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

  // --- FILTER EXECUTION BLOCK ---
  const filteredClasses = classes.filter((cls) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    const assignedTeacherObj = teachers.find(t => t.id === cls.assigned_teacher);
    const teacherName = (assignedTeacherObj?.name || '').toLowerCase();
    const teacherEmail = (assignedTeacherObj?.email || '').toLowerCase();
    const classNameStr = (cls.name || '').toLowerCase();

    return classNameStr.includes(query) || teacherName.includes(query) || teacherEmail.includes(query);
  });

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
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

      {/* 3. BRANDED NON-SCROLLABLE STATIC MODAL LAYER FOR ADD / MODIFY */}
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

            <form onSubmit={isModifyModalOpen ? handleModifySaveClick : handleAddClassSubmit} className="p-6 space-y-4 overflow-hidden">
              
              {/* Class Image Asset Upload Block */}
              {!isModifyModalOpen && (
                <div>
                  <label className="block text-sm font-semibold text-primary mb-1.5">Class Image</label>
                  <div className="flex justify-center px-4 py-3 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary hover:bg-secondary/5 transition-all relative group cursor-pointer">
                    <div className="space-y-0.5 text-center">
                      {selectedFile ? (
                        <div className="text-xs text-secondary font-medium truncate max-w-[280px]">Selected: {selectedFile.name}</div>
                      ) : (
                        <>
                          <div className="flex text-xs text-primary/60 justify-center font-semibold">
                            <span className="relative cursor-pointer text-secondary hover:text-secondary/80 focus-within:outline-none">
                              <span>Upload photo</span>
                              <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                            </span>
                          </div>
                          <p className="text-[10px] text-primary/40">PNG, JPG up to 2MB</p>
                        </>
                      )}
                    </div>
                    <label className="absolute inset-0 cursor-pointer">
                      <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                    </label>
                  </div>
                </div>
              )}

              {/* Class Name Input Bar with Validation Rules */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-semibold text-primary">Class Name <span className="text-secondary">*</span></label>
                  
                  <div className="relative group/tooltip inline-block">
                    <span className="cursor-help text-xs font-bold text-primary/40 hover:text-secondary transition-colors bg-primary/5 h-4 w-4 rounded-full flex items-center justify-center font-serif">i</span>
                    
                    {/* Downward opening tooltip to avoid modal header occlusion paths */}
                    <div className="absolute top-full right-0 mt-1 w-52 p-2.5 bg-primary text-[11px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-top-right">
                      Accepts letters, numbers, spaces, dashes, dots.<br />
                      <span className="text-secondary font-bold">Length bounded: 3 - 50 characters.</span>
                    </div>
                  </div>
                </div>
                <input type="text" value={className} onChange={(e) => setClassName(e.target.value)} className={`w-full px-3 py-2 border rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all ${errors.name ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="e.g. Starfish Class" />
                {errors.name && <p className="text-[10px] text-secondary font-bold mt-1">{errors.name}</p>}
              </div>
              
              {/* ASSIGNED FACULTY MANAGER DROPDOWN */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Assigned Teacher <span className="text-secondary">*</span></label>
                <select 
                  value={assignedTeacher} 
                  onChange={(e) => setAssignedTeacher(e.target.value)} 
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-secondary/20 outline-none transition-all bg-white ${errors.teacher ? 'border-secondary bg-red-50/30' : 'border-primary/20'} ${assignedTeacher === '' ? 'text-primary/40' : 'text-primary'}`}
                >
                  <option value="" disabled>Select a teacher...</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id} className="text-primary font-medium">
                      {teacher.name || 'Pending Teacher Onboarding'} ({teacher.email})
                    </option>
                  ))}
                </select>
                {errors.teacher && <p className="text-[10px] text-secondary font-bold mt-1">{errors.teacher}</p>}
              </div>

              {/* Optional Cohort Bounds Description */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-1">Description <span className="text-primary/30 font-normal text-xs"></span></label>
                <textarea value={classDescription} onChange={(e) => setClassDescription(e.target.value)} rows={2} className="w-full px-3 py-1.5 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary/20 outline-none bg-white resize-none" placeholder="e.g. Age 4-5 students..." />
              </div>

              {/* Action Buttons Footer Block */}
              <div className="pt-4 flex justify-between items-center border-t border-primary/10 mt-2">
                {isModifyModalOpen ? (
                  <button type="button" onClick={handleDeleteClick} className="px-4 py-2 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-colors text-sm">
                    Delete
                  </button>
                ) : <div></div>}
                
                <div className="flex gap-2 ml-auto">
                  <button type="button" onClick={() => { setIsModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors text-sm">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md text-sm">
                    {isSubmitting ? 'Saving...' : 'Save Class'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-5 shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-primary">Class Management</h2>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-secondary text-white px-5 py-2.5 rounded-xl hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2 text-sm">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Class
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
            placeholder="Search by class name or assigned teacher..."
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
      </div>
        
      {/* DATAGRID DISPLAY CANVAS WITH DRAG-RESIZABLE COLUMN PROFILING AND STRICT CONTAINER SCROLLING */}
      <div className="flex-1 bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-auto custom-scrollbar">
          {/* FIX: Changed layout class from 'table-fixed' to 'table-auto' so it fits by default and only scrolls when pulled wide */}
          <table className="w-full text-left border-collapse table-auto relative">
            <thead>
              <tr className="bg-tertiary/50 border-b border-primary/10 text-primary font-bold text-sm sticky top-0 z-10 backdrop-blur-md">
                {/* Dynamically assign variable pixel width configurations from hook state */}
                <th 
                  style={{ width: `${profileColumnWidth}px` }} 
                  className="p-4 min-w-[12rem] max-w-xl relative group/resize select-none"
                >
                  <span>Class Profile</span>
                  {/* Invisible structural draggable divider link mapping */}
                  <div 
                    onMouseDown={initiateColumnResize}
                    className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize bg-transparent group-hover/resize:bg-secondary/30 hover:!bg-secondary transition-colors z-20"
                  />
                </th> 
                {/* Removed fixed hardcoded width columns so they autoscale dynamically to fill container */}
                <th className="p-4">Assigned Teacher</th>
                <th className="p-4">Description</th>
                <th className="p-4">Created Date</th>
                <th className="p-4 text-right pr-6 w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingData ? (
                <tr>
                  <td colSpan={6} className="p-12">
                    <div className="h-40 w-full flex items-center justify-center">
                      <LoadingSpinner message="Loading Classes..." />
                    </div>
                  </td>
                </tr>
              ) : classes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12">
                    <div className="mx-auto max-w-sm flex flex-col items-center text-center p-6 bg-tertiary/30 rounded-2xl border border-primary/5 shadow-inner">
                      <img 
                        src="/logo.png" 
                        alt="CareBuddy Workspace" 
                        className="w-14 h-14 object-contain mb-3 animate-pulse"
                      />
                      <h4 className="text-sm font-bold text-primary">No Active Classes Created</h4>
                      <p className="text-xs font-medium text-primary/50 mt-1 mb-4 max-w-[260px]">
                        Your kindergarten dashboard has no active cohorts. Click below to add your first classroom.
                      </p>
                      <button 
                        onClick={() => setIsModalOpen(true)}
                        className="px-4 py-1.5 text-xs font-bold bg-white text-secondary hover:bg-secondary/5 rounded-xl border border-secondary/20 transition-all shadow-sm"
                      >
                        Create First Class
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredClasses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12">
                    <div className="mx-auto max-w-sm flex flex-col items-center text-center p-6 bg-tertiary/30 rounded-2xl border border-primary/5 shadow-inner">
                      <img 
                        src="/logo.png" 
                        alt="CareBuddy Filtering" 
                        className="w-14 h-14 object-contain mb-3 opacity-60"
                      />
                      <h4 className="text-sm font-bold text-primary">No Class Matches Discovered</h4>
                      <p className="text-xs font-medium text-primary/50 mt-1 mb-4 max-w-[260px]">
                         
                      </p>
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="px-4 py-1.5 text-xs font-bold bg-white text-secondary hover:bg-secondary/5 rounded-xl border border-secondary/20 transition-all shadow-sm"
                      >
                        Reset
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredClasses.map((cls) => {
                  const assignedTeacherObj = teachers.find(t => t.id === cls.assigned_teacher);

                  return (
                    <tr 
                      key={cls.id} 
                      onClick={() => router.push(`/dashboard/class/${cls.id}`)}
                      className="border-b border-primary/5 hover:bg-tertiary/30 transition-colors cursor-pointer"
                    >
                      {/* Enforces clean string clipping if column is compressed tiny by user */}
                      <td style={{ maxWidth: `${profileColumnWidth}px` }} className="p-4 overflow-hidden">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                            {cls.image_url ? (
                              <img src={cls.image_url} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <svg className="h-6 w-6 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                            )}
                          </div>
                          <div className="font-bold text-primary truncate" title={cls.name}>{cls.name}</div>
                        </div>
                      </td>

                      <td className="p-4 overflow-hidden">
                        {assignedTeacherObj ? (
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-primary truncate max-w-[200px]" title={assignedTeacherObj.name}>{assignedTeacherObj.name || 'Pending Teacher'}</span>
                            <span className="text-xs text-primary/60 truncate max-w-[200px]" title={assignedTeacherObj.email}>{assignedTeacherObj.email}</span>
                          </div>
                        ) : (
                          <span className="text-primary/40 italic text-sm font-medium">Unassigned</span>
                        )}
                      </td>

                      {/* whitespace-normal with max-w-[300px] ensures long text breaks lines smoothly inside flexible rows */}
                      <td className="p-4 text-primary/70 text-sm font-medium whitespace-normal max-w-[300px] truncate" title={cls.description}>
                        {cls.description}
                      </td>
                      
                      <td className="p-4 text-primary/70 text-sm font-medium">
                        {new Date(cls.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </td>
                      
                      <td className="p-4 text-right pr-6" onClick={(e) => e.stopPropagation()}>
                        <button 
                          onClick={() => openModifyModal(cls)}
                          className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10 inline-flex items-center justify-center shrink-0"
                          title="Modify Class Parameters"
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
      </div>
    </div>
  );
}