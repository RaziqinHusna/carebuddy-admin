'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../../utils/supabase'; 
import { useParams, useRouter } from 'next/navigation';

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

type Student = {
  id: string;
  full_name: string;
  mykid_number: string;
  parent1_name: string;
  parent1_phone: string;
  parent1_email: string;
  parent2_name?: string;
  parent2_phone?: string;
  parent2_email?: string;
  health_issue: string;
  image_url: string;
};

export default function ClassDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params.id as string;

  const [className, setClassName] = useState('Loading Class...');
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // --- CONTROLLER FILTER STATES ---
  const [searchQuery, setSearchQuery] = useState('');
  const [allergyFilter, setAllergyFilter] = useState<string>('all');

  // --- DYNAMIC COLUMN RESIZING CONFIGURATION PARAMETERS ---
  const [studentColumnWidth, setStudentColumnWidth] = useState(280);
  const isDraggingResize = useRef(false);
  const dragStartingXCoord = useRef(0);
  const dragStartingWidth = useRef(0);

  // --- CUSTOM POPUP STATES ---
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: 'success' | 'error' }>({ show: false, msg: '', type: 'success' });
  const [confirmDialog, setConfirmDialog] = useState<{ show: boolean; msg: string; onConfirm: () => void }>({ show: false, msg: '', onConfirm: () => {} });

  // --- MODAL VISIBILITY STATES ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);

  // --- FORM STATES ---
  const [activeStudent, setActiveStudent] = useState<Student | null>(null); 
  const [fullName, setFullName] = useState('');
  const [mykidNumber, setMykidNumber] = useState('');
  const [parent1Name, setParent1Name] = useState('');
  const [parent1Phone, setParent1Phone] = useState('');
  const [parent1Email, setParent1Email] = useState('');
  const [parent2Name, setParent2Name] = useState('');
  const [parent2Phone, setParent2Phone] = useState('');
  const [parent2Email, setParent2Email] = useState('');
  
  // Replace your old healthSelect and healthNotes state with this:
  const [selectedHealthIssues, setSelectedHealthIssues] = useState<string[]>([]);
  const [customHealthInput, setCustomHealthInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
    
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- LOCAL ERRORS STATE ---
  const [errors, setErrors] = useState<Record<string, string>>({});

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: classData, error: classError } = await supabase.from('class').select('name').eq('id', classId).single();
      
      if (classError) {
        console.error("SUPABASE ERROR:", classError);
        setClassName("Error loading name");
      } else if (classData) {
        setClassName(classData.name);
      }

      const response = await fetch(`/api/students?classId=${classId}`);
      const data = await response.json();
      
      if (data.students) setStudents(data.students);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      showToast("Failed to fetch student data.", "error");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [classId]);

  // --- MOUSE TRACKING RESIZE MIGRATION INTERFACES ---
  const initiateColumnResize = (e: React.MouseEvent) => {
    isDraggingResize.current = true;
    dragStartingXCoord.current = e.clientX;
    dragStartingWidth.current = studentColumnWidth;

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    window.addEventListener('mousemove', processColumnResizeMove);
    window.addEventListener('mouseup', terminateColumnResize);
  };

  const processColumnResizeMove = (e: MouseEvent) => {
    if (!isDraggingResize.current) return;
    const computedDeltaX = e.clientX - dragStartingXCoord.current;
    const dynamicNewWidth = Math.max(160, Math.min(600, dragStartingWidth.current + computedDeltaX));
    setStudentColumnWidth(dynamicNewWidth);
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
    setFullName(''); setMykidNumber('');
    setParent1Name(''); setParent1Phone(''); setParent1Email('');
    setParent2Name(''); setParent2Phone(''); setParent2Email('');
    setSelectedHealthIssues([]);
    setCustomHealthInput('');
    setShowCustomInput(false);
    setSelectedFile(null); setActiveStudent(null);
    setErrors({});
  };

  // --- STRICT VALIDATION ROUTINE ---
  const validateStudentForm = () => {
    const newErrors: Record<string, string> = {};
    const nameRegex = /^[A-Za-z\s'\-\.]+$/;
    const mykidRegex = /^\d{6}-\d{2}-\d{4}$/;
    const phoneRegex = /^01[0-9]-\d{7,8}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Student Specs
    if (!fullName.trim()) newErrors.fullName = "Student name is required.";
    else if (!nameRegex.test(fullName.trim())) newErrors.fullName = "Numbers/symbols are restricted.";

    if (!mykidNumber.trim()) newErrors.mykid = "MyKid identity payload is required.";
    else if (!mykidRegex.test(mykidNumber.trim())) newErrors.mykid = "Format layout must match: XXXXXX-XX-XXXX";

    // Parent 1 Specs (Email is optional, Name/Phone are required)
    if (!parent1Name.trim()) newErrors.p1Name = "Primary parent identity string is required.";
    if (!parent1Phone.trim()) newErrors.p1Phone = "Primary primary alert connection phone context required.";
    else if (!phoneRegex.test(parent1Phone.trim())) newErrors.p1Phone = "Format layout must match: 01x-xxxxxxx";

    if (parent1Email.trim() && !emailRegex.test(parent1Email.trim())) {
      newErrors.p1Email = "Provide a valid tracking email sequence layout.";
    }

    // Parent 2 Specs (Entire row is optional; validate context only if text fields are initiated)
    if (parent2Name.trim() || parent2Phone.trim() || parent2Email.trim()) {
      if (!parent2Name.trim()) newErrors.p2Name = "Provide clear identification name mappings.";
      if (!parent2Phone.trim()) newErrors.p2Phone = "Provide clear emergency phone records.";
      else if (!phoneRegex.test(parent2Phone.trim())) newErrors.p2Phone = "Format layout must match: 01x-xxxxxxx";
      
      if (parent2Email.trim() && !emailRegex.test(parent2Email.trim())) {
        newErrors.p2Email = "Provide a valid tracking email sequence layout.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- ADD STUDENT ---
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStudentForm()) return;
    setIsSubmitting(true);

    try {
      // 1. Compile standard toggled badges + dynamic custom note strings
      const compiledIssues = [...selectedHealthIssues];
      if (showCustomInput && customHealthInput.trim()) {
        compiledIssues.push(customHealthInput.trim());
      }
      const healthIssuePayloadString = compiledIssues.length > 0 ? compiledIssues.join(', ') : 'None';

      const formData = new FormData();
      formData.append('classId', classId);
      formData.append('full_name', fullName.trim());
      formData.append('mykid_number', mykidNumber.trim());
      formData.append('parent1_name', parent1Name.trim());
      formData.append('parent1_phone', parent1Phone.trim());
      formData.append('parent1_email', parent1Email.trim());
      formData.append('parent2_name', parent2Name.trim());
      formData.append('parent2_phone', parent2Phone.trim());
      formData.append('parent2_email', parent2Email.trim());
      formData.append('health_issue', healthIssuePayloadString); // <-- UPDATED WITH SYSTEM STRING JOIN PIPELINE
      if (selectedFile) formData.append('file', selectedFile);

      const response = await fetch('/api/students', { method: 'POST', body: formData });
      const result = await response.json();

      if (result.error) {
        showToast(`Failed to add: ${result.error}`, "error");
      } else {
        showToast("Student registered successfully!");
        resetForm();
        setIsAddModalOpen(false);
        fetchData(); 
      }
    } catch (error) {
      showToast("Server error.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- MODIFY STUDENT ---
  const openModifyModal = (student: Student) => {
    setActiveStudent(student);
    setFullName(student.full_name);
    setMykidNumber(student.mykid_number);
    setParent1Name(student.parent1_name);
    setParent1Phone(student.parent1_phone);
    setParent1Email(student.parent1_email || '');
    setParent2Name(student.parent2_name || '');
    setParent2Phone(student.parent2_phone || '');
    setParent2Email(student.parent2_email || '');
    
    // --- UPDATED: PARSE SAVED ARRAY SUBSTRINGS BACK INTO SEPARATE ACCENTED STATE SEGMENTS ---
    if (student.health_issue && student.health_issue !== 'None') {
      const parsedIssues = student.health_issue.split(', ').map(i => i.trim());
      const defaultCoreIssues = ['Asthma', 'Food Allergy', 'G6PD', 'Eczema'];
      
      const standardFound = parsedIssues.filter(i => defaultCoreIssues.includes(i));
      const customFound = parsedIssues.filter(i => !defaultCoreIssues.includes(i));

      setSelectedHealthIssues(standardFound);
      if (customFound.length > 0) {
        setShowCustomInput(true);
        setCustomHealthInput(customFound.join(', '));
      } else {
        setShowCustomInput(false);
        setCustomHealthInput('');
      }
    } else {
      setSelectedHealthIssues([]);
      setShowCustomInput(false);
      setCustomHealthInput('');
    }

    setIsModifyModalOpen(true);
  };

  const handleModifySaveClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStudentForm()) return;
    setConfirmDialog({ show: true, msg: "Save changes?", onConfirm: executeModifySave });
  };

  const executeModifySave = async () => {
    if (!activeStudent) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      // 1. Compile standard toggled badges + dynamic custom note strings for modified profile records
      const compiledIssues = [...selectedHealthIssues];
      if (showCustomInput && customHealthInput.trim()) {
        compiledIssues.push(customHealthInput.trim());
      }
      const healthIssuePayloadString = compiledIssues.length > 0 ? compiledIssues.join(', ') : 'None';

      const payload = {
        id: activeStudent.id,
        full_name: fullName.trim(), 
        mykid_number: mykidNumber.trim(),
        parent1_name: parent1Name.trim(), 
        parent1_phone: parent1Phone.trim(), 
        parent1_email: parent1Email.trim(),
        parent2_name: parent2Name.trim(), 
        parent2_phone: parent2Phone.trim(), 
        parent2_email: parent2Email.trim(),
        health_issue: healthIssuePayloadString // <-- UPDATED WITH SYSTEM STRING JOIN PIPELINE
      };

      const response = await fetch(`/api/students`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      if (result.error) {
        showToast(`Failed to update: ${result.error}`, "error");
      } else {
        showToast("Student details updated.");
        setIsModifyModalOpen(false);
        resetForm();
        fetchData();
      }
    } catch (error) {
      showToast("Server error.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDelete = async () => {
    if (!activeStudent) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/students?id=${activeStudent.id}`, { method: 'DELETE' });
      const result = await response.json();

      if (result.error) {
        showToast(`Failed to delete: ${result.error}`, "error");
      } else {
        showToast("Student removed successfully.");
        setIsModifyModalOpen(false);
        setIsDetailModalOpen(false);
        resetForm();
        fetchData();
      }
    } catch (error) {
      showToast("Server error.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDetailModal = (student: Student) => {
    setActiveStudent(student);
    setIsDetailModalOpen(true);
  };

  // --- FILTER PARSER PIPELINE ---
  const filteredStudents = students.filter((student) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      !query ||
      (student.full_name || '').toLowerCase().includes(query) ||
      (student.mykid_number || '').toLowerCase().includes(query) ||
      (student.health_issue || '').toLowerCase().includes(query);

    // --- UPDATED: RE-ENGINEERED TO SUPPORT COHORT STRINGS INSIDE COMMA-DELIMITED CELLS ---
    const matchesAllergy = allergyFilter === 'all' || 
      (allergyFilter === 'None' && (!student.health_issue || student.health_issue === 'None')) ||
      (allergyFilter === 'Allergies' && student.health_issue && student.health_issue !== 'None');

    return matchesSearch && matchesAllergy;
  });

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* 1. TOAST */}
      {toast.show && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl font-medium border ${toast.type === 'error' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-green-50 text-green-800 border-green-200'}`}>
            <span>{toast.msg}</span>
            <button onClick={() => setToast({ ...toast, show: false })} className="ml-2 hover:opacity-70">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
      )}

      {/* 2. CONFIRM DIALOG */}
      {confirmDialog.show && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-primary mb-2">Are you sure?</h3>
            <p className="text-primary/70 mb-6 font-medium leading-relaxed">{confirmDialog.msg}</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDialog({ show: false, msg: '', onConfirm: () => {} })} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg text-sm">Cancel</button>
              <button onClick={confirmDialog.onConfirm} className="px-4 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 text-sm">Yes, Continue</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. STUDENT DETAIL MODAL (Read Only Container) */}
      {isDetailModalOpen && activeStudent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Student Profile</h3>
              <button onClick={() => setIsDetailModalOpen(false)} className="text-primary/50 hover:text-secondary">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 border-b border-primary/10 pb-3">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-primary/20 shrink-0">
                  {activeStudent.image_url ? <img src={activeStudent.image_url} alt="" className="h-full w-full object-cover" /> : <svg className="h-8 w-8 text-primary/40" fill="currentColor" viewBox="0 0 24 24"><path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xl font-bold text-primary truncate" title={activeStudent.full_name}>{activeStudent.full_name}</h4>
                  <p className="text-primary/60 text-xs font-semibold">MyKid: {activeStudent.mykid_number}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-primary/5 p-3 rounded-xl border border-primary/10 text-xs">
                  <h5 className="font-bold text-secondary border-b border-primary/10 pb-0.5 mb-1.5">Parent 1 (Primary)</h5>
                  <p className="font-bold text-primary truncate">{activeStudent.parent1_name}</p>
                  <p className="text-primary/70 font-medium mt-0.5">{activeStudent.parent1_phone}</p>
                  <p className="text-primary/50 font-medium truncate">{activeStudent.parent1_email || 'No email saved'}</p>
                </div>
                
                <div className="bg-primary/5 p-3 rounded-xl border border-primary/10 text-xs">
                  <h5 className="font-bold text-primary/60 border-b border-primary/10 pb-0.5 mb-1.5">Parent 2</h5>
                  {activeStudent.parent2_name ? (
                    <>
                      <p className="font-bold text-primary truncate">{activeStudent.parent2_name}</p>
                      <p className="text-primary/70 font-medium mt-0.5">{activeStudent.parent2_phone}</p>
                      <p className="text-primary/50 font-medium truncate">{activeStudent.parent2_email || '-'}</p>
                    </>
                  ) : <p className="text-primary/40 italic mt-2 font-medium">Not provided</p>}
                </div>
              </div>

              <div className="pt-2">
                <h5 className="font-bold text-primary text-xs mb-1">Health Notes & Allergies</h5>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${activeStudent.health_issue !== 'None' ? 'bg-red-50 text-secondary border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                  {activeStudent.health_issue}
                </span>
              </div>
            </div>
            
            <div className="p-4 bg-tertiary border-t border-primary/10 flex justify-end">
              <button onClick={() => { setIsDetailModalOpen(false); openModifyModal(activeStudent); }} className="px-5 py-2 bg-secondary text-white font-bold rounded-xl shadow-md hover:bg-secondary/90 flex items-center gap-2 text-xs">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                Modify
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. FIXED: ADD / MODIFY NON-SCROLLABLE STATIC MODAL */}
      {(isAddModalOpen || isModifyModalOpen) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">{isModifyModalOpen ? 'Modify Student' : 'Register New Student'}</h3>
              <button onClick={() => { setIsAddModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={isModifyModalOpen ? handleModifySaveClick : handleAddSubmit} className="p-6 space-y-4 overflow-hidden">
              
              {/* Top Details Horizontal Split */}
              <div className="grid grid-cols-3 gap-4 items-start">
                {/* Photo Drag Picker */}
                {!isModifyModalOpen ? (
                  <div className="col-span-1">
                    <label className="block text-xs font-bold text-primary mb-1">Student Photo</label>
                    <div className="flex justify-center p-3 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary transition-all relative group cursor-pointer h-24 items-center">
                      <div className="text-center space-y-0.5">
                        {selectedFile ? (
                          <div className="text-[10px] text-secondary font-bold truncate max-w-[120px]">Done: {selectedFile.name}</div>
                        ) : (
                          <>
                            <span className="text-[10px] font-bold text-secondary block">Upload file</span>
                            <span className="text-[9px] text-primary/40 block">Max size 2MB</span>
                          </>
                        )}
                      </div>
                      <input type="file" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleFileChange} />
                    </div>
                  </div>
                ) : (
                  <div className="col-span-1">
                    <label className="block text-xs font-bold text-primary/40 mb-1">Photo</label>
                    {/* FIXED: Altered layout from object-cover to object-contain bg-primary/5 to resolve forehead cutoff */}
                    <div className="h-24 bg-primary/5 rounded-xl border border-primary/10 flex items-center justify-center overflow-hidden">
                      {activeStudent?.image_url ? (
                        <img src={activeStudent.image_url} alt="Profile" className="h-full w-full object-contain bg-primary/5" />
                      ) : (
                        <span className="text-[10px] text-primary/30 italic">No image assets</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Main Identity Parameter Columns */}
                <div className="col-span-2 grid grid-cols-1 gap-3">
                  <div>
                    <div className="flex justify-between items-center mb-0.5">
                      <label className="text-xs font-bold text-primary">Full Name <span className="text-secondary">*</span></label>
                      <div className="relative group/tooltip inline-block">
                        <span className="cursor-help text-[10px] font-bold text-primary/40 hover:text-secondary bg-primary/5 h-3.5 w-3.5 rounded-full flex items-center justify-center font-serif">i</span>
                        <div className="absolute top-full right-0 mt-1 w-52 p-2 bg-primary text-[11px] font-medium text-white rounded-lg shadow-xl opacity-0 scale-95 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 transition-all z-50 leading-normal origin-top-right">
                          Accepts system letters, spaces, hyphens, and dots. Length bounded: 2 - 100 characters.
                        </div>
                      </div>
                    </div>
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className={`w-full px-3 py-1.5 border text-xs rounded-lg text-primary outline-none focus:ring-2 focus:ring-secondary/20 transition-all ${errors.fullName ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Full name" />
                    {errors.fullName && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-primary mb-0.5">MyKid Number <span className="text-secondary">*</span></label>
                    <input type="text" value={mykidNumber} onChange={(e) => setMykidNumber(e.target.value)} className={`w-full px-3 py-1.5 border text-xs rounded-lg text-primary outline-none focus:ring-2 focus:ring-secondary/20 transition-all ${errors.mykid ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="e.g. 150214-07-0422" />
                    {errors.mykid && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.mykid}</p>}
                  </div>
                </div>
              </div>

              {/* Dynamic Health Multi-Select Pill Layout */}
              <div className="bg-primary/5 p-3 rounded-xl border border-primary/10 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-primary">Medical Risks & Allergies <span className="text-primary/40 font-normal text-[10px]">(Select all that apply)</span></label>
                  {selectedHealthIssues.length > 0 || showCustomInput ? (
                    <button 
                      type="button" 
                      onClick={() => { setSelectedHealthIssues([]); setShowCustomInput(false); setCustomHealthInput(''); }}
                      className="text-[10px] font-bold text-secondary hover:underline"
                    >
                      Clear Selections
                    </button>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['Asthma', 'Food Allergy', 'G6PD', 'Eczema'].map((issue) => {
                    const isTargetActive = selectedHealthIssues.includes(issue);
                    return (
                      <button
                        key={issue}
                        type="button"
                        onClick={() => {
                          if (isTargetActive) {
                            setSelectedHealthIssues(selectedHealthIssues.filter(i => i !== issue));
                          } else {
                            setSelectedHealthIssues([...selectedHealthIssues, issue]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                          isTargetActive
                            ? 'bg-secondary text-white border-secondary shadow-sm scale-95'
                            : 'bg-white text-primary/70 border-primary/10 hover:border-primary/30'
                        }`}
                      >
                        {isTargetActive ? '✓ ' : ''}{issue}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      if (showCustomInput) {
                        setCustomHealthInput('');
                      }
                      setShowCustomInput(!showCustomInput);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border border-dashed transition-all ${
                      showCustomInput
                        ? 'bg-primary text-white border-primary shadow-sm scale-95'
                        : 'bg-white text-primary/40 border-primary/20 hover:text-primary/70'
                    }`}
                  >
                    {showCustomInput ? '✕ Close Other' : '+ Add Others...'}
                  </button>
                </div>

                {showCustomInput && (
                  <div className="animate-in slide-in-from-top-1 fade-in duration-200">
                    <input 
                      type="text" 
                      required
                      value={customHealthInput} 
                      onChange={(e) => setCustomHealthInput(e.target.value)} 
                      className="w-full px-2.5 py-1 border border-primary/30 border-dashed text-xs rounded-lg text-primary outline-none bg-white focus:ring-2 focus:ring-secondary/20 font-medium" 
                      placeholder="Specify custom complications (e.g. Epilepsy, Peanut Allergy)" 
                    />
                  </div>
                )}
              </div>

              {/* Dual Column Parent Contact Context Layer */}
              <div className="grid grid-cols-2 gap-4 border-t border-primary/10 pt-3">
                {/* Parent 1 Column */}
                <div className="space-y-2 border-r border-primary/10 pr-2">
                  <h4 className="text-xs font-bold text-secondary flex items-center gap-1">Parent 1 (Primary Contact)</h4>
                  <div>
                    <input type="text" value={parent1Name} onChange={(e) => setParent1Name(e.target.value)} className={`w-full px-2.5 py-1.5 border text-xs rounded-lg outline-none ${errors.p1Name ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Full Name *" />
                    {errors.p1Name && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.p1Name}</p>}
                  </div>
                  <div>
                    <input type="tel" value={parent1Phone} onChange={(e) => setParent1Phone(e.target.value)} className={`w-full px-2.5 py-1.5 border text-xs rounded-lg outline-none ${errors.p1Phone ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Phone (e.g. 012-3456789) *" />
                    {errors.p1Phone && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.p1Phone}</p>}
                  </div>
                  <div>
                    <input type="email" value={parent1Email} onChange={(e) => setParent1Email(e.target.value)} className={`w-full px-2.5 py-1.5 border text-xs rounded-lg outline-none ${errors.p1Email ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Email Address (Optional)" />
                    {errors.p1Email && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.p1Email}</p>}
                  </div>
                </div>

                {/* Parent 2 Column */}
                <div className="space-y-2 pl-2">
                  <h4 className="text-xs font-bold text-primary/60">Parent 2 (Secondary Backup)</h4>
                  <div>
                    <input type="text" value={parent2Name} onChange={(e) => setParent2Name(e.target.value)} className={`w-full px-2.5 py-1.5 border text-xs rounded-lg outline-none ${errors.p2Name ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Full Name" />
                    {errors.p2Name && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.p2Name}</p>}
                  </div>
                  <div>
                    <input type="tel" value={parent2Phone} onChange={(e) => setParent2Phone(e.target.value)} className={`w-full px-2.5 py-1.5 border text-xs rounded-lg outline-none ${errors.p2Phone ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Phone (e.g. 012-3456789)" />
                    {errors.p2Phone && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.p2Phone}</p>}
                  </div>
                  <div>
                    <input type="email" value={parent2Email} onChange={(e) => setParent2Email(e.target.value)} className={`w-full px-2.5 py-1.5 border text-xs rounded-lg outline-none ${errors.p2Email ? 'border-secondary bg-red-50/30' : 'border-primary/20'}`} placeholder="Email Address" />
                    {errors.p2Email && <p className="text-[9px] text-secondary font-bold mt-0.5">{errors.p2Email}</p>}
                  </div>
                </div>
              </div>

              {/* Modal Buttons Footer Controls */}
              <div className="pt-4 flex justify-between items-center border-t border-primary/10 mt-2 shrink-0">
                {isModifyModalOpen ? (
                  <button type="button" onClick={() => setConfirmDialog({ show: true, msg: "Are you sure you want to permanently remove this student?", onConfirm: executeDelete })} className="px-4 py-2 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-colors text-xs">
                    Delete
                  </button>
                ) : <div></div>}
                
                <div className="flex gap-2 ml-auto">
                  <button type="button" onClick={() => { setIsAddModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg transition-colors text-xs">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md text-xs">
                    {isSubmitting ? 'Saving...' : (isModifyModalOpen ? 'Save Changes' : 'Register Student')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* HEADER SECTION */}
      <div className="mb-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <button onClick={() => router.push('/dashboard/class')} className="text-primary/50 hover:text-secondary text-xs font-bold flex items-center gap-1 mb-1 transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
            Back to Classes
          </button>
          <h2 className="text-2xl font-extrabold tracking-tight text-primary">{className}</h2>
        </div>
        <button onClick={() => { resetForm(); setIsAddModalOpen(true); }} className="bg-secondary text-white px-5 py-2.5 rounded-xl hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2 text-sm">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Student
        </button>
      </div>

      {/* SEARCH & FILTERS TOOLBAR */}
      <div style={{ backgroundColor: '#fefbf8' }} className="p-3 rounded-xl shadow-md mb-5 flex flex-col md:flex-row gap-3 shrink-0 items-center border border-primary/5">
        <div className="relative w-full md:flex-1">
          <svg className="w-4 h-4 text-primary/40 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, MyKid, or allergy..."
            className="w-full pl-9 pr-8 py-2 text-sm text-primary placeholder-primary/40 bg-white border border-stone-200 focus:border-secondary focus:ring-2 focus:ring-secondary/10 rounded-xl outline-none transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/30 hover:text-secondary transition-colors" title="Clear Search">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto shrink-0 justify-end">
          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-xs font-bold text-primary/50 uppercase tracking-wider hidden md:inline">Medical:</span>
            <select
              value={allergyFilter}
              onChange={(e) => setAllergyFilter(e.target.value)}
              className="w-full md:w-40 px-3 py-2 text-xs font-bold bg-white border border-stone-200 rounded-xl text-primary focus:ring-2 focus:ring-secondary/20 outline-none cursor-pointer shadow-sm"
            >
              <option value="all">All Records</option>
              <option value="None">No Medical Risk</option>
              <option value="Allergies">Has Medical Risk</option>
            </select>
          </div>
        </div>
      </div>
        
      {/* DATAGRID DISPLAY CANVAS */}
      <div className="flex-1 bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-auto custom-scrollbar">
          <table className="w-full text-left border-collapse table-auto relative">
            <thead>
              <tr className="bg-tertiary/50 border-b border-primary/10 text-primary font-bold text-sm sticky top-0 z-10 backdrop-blur-md">
                <th 
                  style={{ width: `${studentColumnWidth}px` }} 
                  className="p-4 min-w-[12rem] max-w-xl relative group/resize select-none"
                >
                  <span>Student</span>
                  <div 
                    onMouseDown={initiateColumnResize}
                    className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize bg-transparent group-hover/resize:bg-secondary/30 hover:!bg-secondary transition-colors z-20"
                  />
                </th> 
                <th className="p-4">MyKid Number</th>
                <th className="p-4">Primary Contact</th>
                <th className="p-4">Health Notes</th>
                <th className="p-4 text-right pr-6 w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingData ? (
                <tr>
                  <td colSpan={6} className="p-12">
                    <div className="h-40 w-full flex items-center justify-center">
                      <LoadingSpinner message="Gathering Faculty Registries..." />
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12">
                    <div className="mx-auto max-w-sm flex flex-col items-center text-center p-6 bg-tertiary/30 rounded-2xl border border-primary/5 shadow-inner">
                      <img src="/logo.png" alt="CareBuddy Workspace" className="w-14 h-14 object-contain mb-3 animate-pulse" />
                      <h4 className="text-sm font-bold text-primary">No Active Students Registered</h4>
                      <p className="text-xs font-medium text-primary/50 mt-1 mb-4 max-w-[260px]">Click below to register your first student record.</p>
                      <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-1.5 text-xs font-bold bg-white text-secondary hover:bg-secondary/5 rounded-xl border border-secondary/20 transition-all shadow-sm">Register Student</button>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12">
                    <div className="mx-auto max-w-sm flex flex-col items-center text-center p-6 bg-tertiary/30 rounded-2xl border border-primary/5 shadow-inner">
                      <img src="/logo.png" alt="CareBuddy Filtering" className="w-14 h-14 object-contain mb-3 opacity-60" />
                      <h4 className="text-sm font-bold text-primary">No Student Matches Discovered</h4>
                      <p className="text-xs font-medium text-primary/50 mt-1 mb-4 max-w-[260px]"> </p>
                      <button onClick={() => { setSearchQuery(''); setAllergyFilter('all'); }} className="px-4 py-1.5 text-xs font-bold bg-white text-secondary hover:bg-secondary/5 rounded-xl border border-secondary/20 transition-all shadow-sm">Reset Filters</button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="border-b border-primary/5 hover:bg-tertiary/30 transition-colors">
                    <td style={{ maxWidth: `${studentColumnWidth}px` }} className="p-4 overflow-hidden">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                          {student.image_url ? <img src={student.image_url} alt="" className="h-full w-full object-cover" /> : <svg className="h-6 w-6 text-primary/40" fill="currentColor" viewBox="0 0 24 24"><path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
                        </div>
                        <div className="font-bold text-primary truncate" title={student.full_name}>{student.full_name}</div>
                      </div>
                    </td>
                    <td className="p-4 text-primary font-medium">{student.mykid_number}</td>
                    <td className="p-4">
                      <div className="text-primary font-bold truncate max-w-[160px]" title={student.parent1_name}>{student.parent1_name}</div>
                      <div className="text-primary/60 text-xs mt-0.5">{student.parent1_phone}</div>
                    </td>
                    <td className="p-4 whitespace-normal max-w-[200px]">
                      {student.health_issue && student.health_issue !== 'None' ? (
                        <span className="px-2.5 py-0.5 bg-red-50 text-secondary border border-red-100 rounded-full text-[11px] font-bold">
                          {student.health_issue}
                        </span>
                      ) : <span className="text-primary/40 text-xs italic font-medium">None</span>}
                    </td>
                    <td className="p-4 text-right pr-6" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openDetailModal(student)} className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10" title="View Profile Canvas">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        </button>
                        <button onClick={() => openModifyModal(student)} className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10" title="Modify Details">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </button>
                      </div>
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