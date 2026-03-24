'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabase'; // Adjust path if needed
import { useParams, useRouter } from 'next/navigation';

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

  // --- CUSTOM POPUP STATES ---
  const [toast, setToast] = useState<{ show: boolean; msg: string; type: 'success' | 'error' }>({ show: false, msg: '', type: 'success' });
  const [confirmDialog, setConfirmDialog] = useState<{ show: boolean; msg: string; onConfirm: () => void }>({ show: false, msg: '', onConfirm: () => {} });

  // --- MODAL VISIBILITY STATES ---
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);

  // --- FORM STATES (Used for both Add and Modify) ---
  const [activeStudent, setActiveStudent] = useState<Student | null>(null); // Holds data for Detail/Modify views
  const [fullName, setFullName] = useState('');
  const [mykidNumber, setMykidNumber] = useState('');
  const [parent1Name, setParent1Name] = useState('');
  const [parent1Phone, setParent1Phone] = useState('');
  const [parent1Email, setParent1Email] = useState('');
  const [parent2Name, setParent2Name] = useState('');
  const [parent2Phone, setParent2Phone] = useState('');
  const [parent2Email, setParent2Email] = useState('');
  
  // Health Issue Logic
  const [healthSelect, setHealthSelect] = useState('None');
  const [healthNotes, setHealthNotes] = useState('');
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 3000);
  };

  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // --- THE DEBUGGING FIX APPLIED HERE ---
      const { data: classData, error: classError } = await supabase.from('class').select('name').eq('id', classId).single();
      
      if (classError) {
        console.error("SUPABASE ERROR:", classError);
        setClassName("Error loading name");
      } else if (classData) {
        setClassName(classData.name);
      }
      // -----------------------------------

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setSelectedFile(e.target.files[0]);
  };

  const resetForm = () => {
    setFullName(''); setMykidNumber('');
    setParent1Name(''); setParent1Phone(''); setParent1Email('');
    setParent2Name(''); setParent2Phone(''); setParent2Email('');
    setHealthSelect('None'); setHealthNotes('');
    setSelectedFile(null); setActiveStudent(null);
  };

  // --- ADD STUDENT ---
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const finalHealthIssue = healthSelect === 'Others' ? healthNotes : healthSelect;

      const formData = new FormData();
      formData.append('classId', classId);
      formData.append('full_name', fullName);
      formData.append('mykid_number', mykidNumber);
      formData.append('parent1_name', parent1Name);
      formData.append('parent1_phone', parent1Phone);
      formData.append('parent1_email', parent1Email);
      formData.append('parent2_name', parent2Name);
      formData.append('parent2_phone', parent2Phone);
      formData.append('parent2_email', parent2Email);
      formData.append('health_issue', finalHealthIssue);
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
    setParent1Email(student.parent1_email);
    setParent2Name(student.parent2_name || '');
    setParent2Phone(student.parent2_phone || '');
    setParent2Email(student.parent2_email || '');
    
    // Check if the health issue is in our default list, otherwise set to 'Others'
    const defaultIssues = ['None', 'Asthma', 'Food Allergy', 'G6PD', 'Eczema'];
    if (defaultIssues.includes(student.health_issue)) {
      setHealthSelect(student.health_issue);
      setHealthNotes('');
    } else {
      setHealthSelect('Others');
      setHealthNotes(student.health_issue);
    }

    setIsModifyModalOpen(true);
  };

  const executeModifySave = async () => {
    if (!activeStudent) return;
    setConfirmDialog({ show: false, msg: '', onConfirm: () => {} });
    setIsSubmitting(true);

    try {
      const finalHealthIssue = healthSelect === 'Others' ? healthNotes : healthSelect;

      // Using JSON for updates (assuming file update is handled separately or you adapt API for FormData)
      const payload = {
        id: activeStudent.id,
        full_name: fullName, mykid_number: mykidNumber,
        parent1_name: parent1Name, parent1_phone: parent1Phone, parent1_email: parent1Email,
        parent2_name: parent2Name, parent2_phone: parent2Phone, parent2_email: parent2Email,
        health_issue: finalHealthIssue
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
        fetchData();
      }
    } catch (error) {
      showToast("Server error.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- RENDER HELPERS ---
  const openDetailModal = (student: Student) => {
    setActiveStudent(student);
    setIsDetailModalOpen(true);
  };

  

  return (
    <>
      {/* 1. TOAST */}
      {toast.show && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl font-medium border ${toast.type === 'error' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-green-50 text-green-800 border-green-200'}`}>
            <span>{toast.msg}</span>
            <button onClick={() => setToast({ ...toast, show: false })} className="ml-2 hover:opacity-70"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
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
              <button onClick={() => setConfirmDialog({ show: false, msg: '', onConfirm: () => {} })} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg">Cancel</button>
              <button onClick={confirmDialog.onConfirm} className="px-4 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90">Yes, Continue</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. STUDENT DETAIL MODAL (Read Only) */}
      {isDetailModalOpen && activeStudent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 my-8">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Student Profile</h3>
              <button onClick={() => setIsDetailModalOpen(false)} className="text-primary/50 hover:text-secondary"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center gap-4 border-b border-primary/10 pb-4">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border-2 border-primary/20">
                  {activeStudent.image_url ? <img src={activeStudent.image_url} alt="" className="h-full w-full object-cover" /> : <svg className="h-10 w-10 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                </div>
                <div>
                  <h4 className="text-2xl font-bold text-primary">{activeStudent.full_name}</h4>
                  <p className="text-primary/60 font-medium">MyKid: {activeStudent.mykid_number}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
                  <h5 className="font-bold text-primary text-sm mb-2 border-b border-primary/10 pb-1">Parent 1 Info</h5>
                  <p className="text-sm font-medium text-primary mt-2">{activeStudent.parent1_name}</p>
                  <p className="text-sm text-primary/70">{activeStudent.parent1_phone}</p>
                  <p className="text-sm text-primary/70">{activeStudent.parent1_email}</p>
                </div>
                
                <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
                  <h5 className="font-bold text-primary text-sm mb-2 border-b border-primary/10 pb-1">Parent 2 Info</h5>
                  {activeStudent.parent2_name ? (
                    <>
                      <p className="text-sm font-medium text-primary mt-2">{activeStudent.parent2_name}</p>
                      <p className="text-sm text-primary/70">{activeStudent.parent2_phone}</p>
                      <p className="text-sm text-primary/70">{activeStudent.parent2_email}</p>
                    </>
                  ) : <p className="text-sm text-primary/50 italic mt-2">Not provided</p>}
                </div>
              </div>

              <div>
                <h5 className="font-bold text-primary text-sm mb-1">Health Notes & Allergies</h5>
                <p className={`inline-block px-3 py-1 rounded-full text-sm font-bold border ${activeStudent.health_issue !== 'None' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                  {activeStudent.health_issue}
                </p>
              </div>
            </div>
            
            <div className="p-4 bg-tertiary border-t border-primary/10 flex justify-end">
              <button onClick={() => { setIsDetailModalOpen(false); openModifyModal(activeStudent); }} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg shadow-md hover:bg-secondary/90 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                Modify Student
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. ADD / MODIFY STUDENT MODAL FORM */}
      {(isAddModalOpen || isModifyModalOpen) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 my-8">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">{isModifyModalOpen ? 'Modify Student' : 'Register New Student'}</h3>
              <button onClick={() => { setIsAddModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="text-primary/50 hover:text-secondary transition-colors"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); isModifyModalOpen ? setConfirmDialog({ show: true, msg: "Save changes?", onConfirm: executeModifySave }) : handleAddSubmit(e); }} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              
              {/* Image Upload (Only in Add mode for simplicity, or handle via separate API) */}
              {!isModifyModalOpen && (
                <div>
                  <label className="block text-sm font-semibold text-primary mb-2">Student Photo (Optional)</label>
                  <div className="mt-1 flex justify-center px-6 pt-4 pb-4 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary transition-all relative">
                    <div className="space-y-1 text-center">
                      {selectedFile ? <div className="text-sm text-secondary font-medium">Selected: {selectedFile.name}</div> : <div className="flex flex-col items-center text-sm text-primary/60"><svg className="h-8 w-8 text-primary/30 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg><span className="font-medium text-secondary">Click to upload photo</span></div>}
                    </div>
                    <input type="file" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleFileChange} />
                  </div>
                </div>
              )}

              {/* Student Personal Details */}
              <div className="grid grid-cols-2 gap-4 border-b border-primary/10 pb-6">
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-sm font-semibold text-primary mb-1">Full Name</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="Student Name" />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-sm font-semibold text-primary mb-1">MyKid Number</label>
                  <input type="text" required value={mykidNumber} onChange={(e) => setMykidNumber(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="XXXXXX-XX-XXXX" />
                </div>
                
                {/* Health Issue Dropdown */}
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-primary mb-1">Health Issue / Allergies</label>
                  <select value={healthSelect} onChange={(e) => setHealthSelect(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none mb-2">
                    <option value="None">None</option>
                    <option value="Asthma">Asthma</option>
                    <option value="Food Allergy">Food Allergy</option>
                    <option value="G6PD">G6PD</option>
                    <option value="Eczema">Eczema</option>
                    <option value="Others">Others (Please specify)</option>
                  </select>
                  {healthSelect === 'Others' && (
                    <input type="text" required value={healthNotes} onChange={(e) => setHealthNotes(e.target.value)} className="w-full px-3 py-2 border border-primary/30 border-dashed rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none animate-in fade-in" placeholder="Type specific allergy or condition here..." />
                  )}
                </div>
              </div>

              {/* Parent Details Grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                {/* Parent 1 (Required) */}
                <div className="col-span-2 md:col-span-1 space-y-3">
                  <h4 className="font-bold text-secondary border-b border-primary/10 pb-1">Parent 1 (Primary)</h4>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Full Name</label>
                    <input type="text" required value={parent1Name} onChange={(e) => setParent1Name(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary outline-none" placeholder="Parent Name" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Phone Number</label>
                    <input type="tel" required value={parent1Phone} onChange={(e) => setParent1Phone(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary outline-none" placeholder="Phone Number" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Email</label>
                    <input type="email" required value={parent1Email} onChange={(e) => setParent1Email(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary outline-none" placeholder="Email Address" />
                  </div>
                </div>

                {/* Parent 2 (Optional) */}
                <div className="col-span-2 md:col-span-1 space-y-3">
                  <h4 className="font-bold text-primary/60 border-b border-primary/10 pb-1">Parent 2 (Optional)</h4>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Full Name</label>
                    <input type="text" value={parent2Name} onChange={(e) => setParent2Name(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary outline-none" placeholder="Parent Name" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Phone Number</label>
                    <input type="tel" value={parent2Phone} onChange={(e) => setParent2Phone(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary outline-none" placeholder="Phone Number" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Email</label>
                    <input type="email" value={parent2Email} onChange={(e) => setParent2Email(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary text-sm focus:ring-2 focus:ring-secondary outline-none" placeholder="Email Address" />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex justify-between items-center border-t border-primary/10 mt-6">
                {isModifyModalOpen ? (
                  <button type="button" onClick={() => setConfirmDialog({ show: true, msg: "Are you sure you want to permanently remove this student?", onConfirm: executeDelete })} className="px-4 py-2 text-red-600 font-bold hover:bg-red-50 rounded-lg transition-colors">
                    Delete Student
                  </button>
                ) : <div></div>}
                
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsAddModalOpen(false); setIsModifyModalOpen(false); resetForm(); }} className="px-4 py-2 text-primary font-bold hover:bg-primary/5 rounded-lg">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg shadow-md hover:bg-secondary/90 disabled:opacity-50">
                    {isSubmitting ? 'Saving...' : (isModifyModalOpen ? 'Save Changes' : 'Register Student')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* HEADER SECTION */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <button onClick={() => router.push('/dashboard/class')} className="text-primary/50 hover:text-secondary text-sm font-bold flex items-center gap-1 mb-1 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Back to Classes
          </button>
          <h2 className="text-3xl font-bold text-primary">{className}</h2>
        </div>
        <button onClick={() => { resetForm(); setIsAddModalOpen(true); }} className="bg-secondary text-white px-5 py-2.5 rounded-lg hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Student
        </button>
      </div>
        
      {/* TABLE SECTION */}
      <div className="bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden">
        <table className="w-full text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-tertiary/50 border-b border-primary/10 text-primary font-bold text-sm">
              <th className="p-4">Student</th> 
              <th className="p-4">MyKid Number</th>
              <th className="p-4">Primary Contact</th>
              <th className="p-4">Health Notes</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loadingData ? (
              <tr><td colSpan={5} className="p-8 text-center text-primary/60 font-medium">Loading students...</td></tr>
            ) : students.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-primary/60 font-medium">No students registered in this class yet.</td></tr>
            ) : (
              students.map((student) => (
                <tr key={student.id} className="border-b border-primary/5 hover:bg-tertiary/30 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0 border border-primary/20">
                        {student.image_url ? (
                          <img src={student.image_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <svg className="h-6 w-6 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        )}
                      </div>
                      <div className="font-bold text-primary">{student.full_name}</div>
                    </div>
                  </td>
                  <td className="p-4 text-primary font-medium">{student.mykid_number}</td>
                  <td className="p-4">
                    <div className="text-primary font-bold">{student.parent1_name}</div>
                    <div className="text-primary/60 text-sm">{student.parent1_phone}</div>
                  </td>
                  <td className="p-4">
                    {student.health_issue && student.health_issue !== 'None' ? (
                      <span className="px-3 py-1 bg-red-50 text-secondary border border-red-100 rounded-full text-xs font-bold">
                        {student.health_issue}
                      </span>
                    ) : (
                      <span className="text-primary/40 text-sm italic font-medium">None</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-1">
                      {/* VIEW DETAILS BUTTON */}
                      <button onClick={() => openDetailModal(student)} className="text-primary/40 hover:text-blue-600 transition-colors p-2 rounded-full hover:bg-blue-50" title="View Details">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      </button>
                      
                      {/* MODIFY BUTTON */}
                      <button onClick={() => openModifyModal(student)} className="text-primary/40 hover:text-secondary transition-colors p-2 rounded-full hover:bg-secondary/10" title="Modify Student">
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
    </>
  );
}