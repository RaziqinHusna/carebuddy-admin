'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabase';
import { useParams, useRouter } from 'next/navigation';

type Student = {
  id: string;
  name: string;
  mykid_number: string;
  parent_name: string;
  parent_contact: string;
  allergies: string;
  image_url: string;
};

export default function ClassDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params.id as string;

  const [className, setClassName] = useState('Loading Class...');
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [mykidNumber, setMykidNumber] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentContact, setParentContact] = useState('');
  const [allergies, setAllergies] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. Fetch the class name for the header, and the list of students
  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Get Class Name directly from Supabase for the header
      const { data: classData } = await supabase.from('class').select('name').eq('id', classId).single();
      if (classData) setClassName(classData.name);

      // Get Students from our new API
      const response = await fetch(`/api/students?classId=${classId}`);
      const data = await response.json();
      
      if (data.students) {
        setStudents(data.students);
      }
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [classId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleAddStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('classId', classId);
      formData.append('name', studentName);
      formData.append('mykid_number', mykidNumber);
      formData.append('parent_name', parentName);
      formData.append('parent_contact', parentContact);
      formData.append('allergies', allergies);
      if (selectedFile) formData.append('file', selectedFile);

      const response = await fetch('/api/students', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.error) {
        alert(`Failed to add student: ${result.error}`);
      } else {
        // Reset form
        setStudentName(''); setMykidNumber(''); setParentName(''); 
        setParentContact(''); setAllergies(''); setSelectedFile(null);
        setIsModalOpen(false);
        fetchData(); 
      }
    } catch (error) {
      alert("Something went wrong connecting to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (studentId: string, name: string) => {
    const isConfirmed = window.confirm(`Are you sure you want to remove ${name} from this class?`);
    if (!isConfirmed) return;

    try {
      const response = await fetch(`/api/students?id=${studentId}`, { method: 'DELETE' });
      const result = await response.json();

      if (result.error) {
        alert(`Failed to delete: ${result.error}`);
      } else {
        fetchData();
      }
    } catch (error) {
      alert("Something went wrong.");
    }
  };

  return (
    <>
      {/* --- ADD STUDENT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-primary/20 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 my-8">
            <div className="bg-tertiary px-6 py-4 border-b border-primary/10 flex justify-between items-center">
              <h3 className="text-xl font-bold text-primary">Register New Student</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-primary/50 hover:text-secondary transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleAddStudentSubmit} className="p-6 space-y-4">
              
              {/* Image Upload */}
              <div>
                <label className="block text-sm font-semibold text-primary mb-2">Student Photo (Optional)</label>
                <div className="mt-1 flex justify-center px-6 pt-4 pb-4 border-2 border-primary/20 border-dashed rounded-xl hover:border-secondary transition-all relative">
                  <div className="space-y-1 text-center">
                    {selectedFile ? (
                      <div className="text-sm text-secondary font-medium">Selected: {selectedFile.name}</div>
                    ) : (
                      <div className="flex flex-col items-center text-sm text-primary/60">
                        <svg className="h-8 w-8 text-primary/30 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        <span className="font-medium text-secondary">Click to upload photo</span>
                      </div>
                    )}
                  </div>
                  <input type="file" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleFileChange} />
                </div>
              </div>

              {/* Student Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-sm font-semibold text-primary mb-1">Full Name</label>
                  <input type="text" required value={studentName} onChange={(e) => setStudentName(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="Student Name" />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-sm font-semibold text-primary mb-1">MyKid Number</label>
                  <input type="text" required value={mykidNumber} onChange={(e) => setMykidNumber(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="XXXXXX-XX-XXXX" />
                </div>
                
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-sm font-semibold text-primary mb-1">Parent/Guardian Name</label>
                  <input type="text" required value={parentName} onChange={(e) => setParentName(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="Parent Name" />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <label className="block text-sm font-semibold text-primary mb-1">Contact Number</label>
                  <input type="text" required value={parentContact} onChange={(e) => setParentContact(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="01X-XXXXXXX" />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-primary mb-1">Allergies / Health Notes</label>
                  <input type="text" value={allergies} onChange={(e) => setAllergies(e.target.value)} className="w-full px-3 py-2 border border-primary/20 rounded-lg text-primary focus:ring-2 focus:ring-secondary outline-none" placeholder="E.g. Peanut allergy, Asthma..." />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-primary/10 mt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-primary font-medium hover:bg-primary/5 rounded-lg transition-colors">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-secondary text-white font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 transition-colors shadow-md">
                  {isSubmitting ? 'Saving...' : 'Register Student'}
                </button>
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
        <button onClick={() => setIsModalOpen(true)} className="bg-secondary text-white px-5 py-2.5 rounded-lg hover:bg-secondary/90 transition-colors shadow-md font-bold flex items-center gap-2">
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
              <th className="p-4">Parent Info</th>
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
                      <div className="font-bold text-primary">{student.name}</div>
                    </div>
                  </td>
                  <td className="p-4 text-primary font-medium">{student.mykid_number}</td>
                  <td className="p-4">
                    <div className="text-primary font-bold">{student.parent_name}</div>
                    <div className="text-primary/60 text-sm">{student.parent_contact}</div>
                  </td>
                  <td className="p-4">
                    {student.allergies ? (
                      <span className="px-3 py-1 bg-red-50 text-secondary border border-red-100 rounded-full text-xs font-bold">
                        {student.allergies}
                      </span>
                    ) : (
                      <span className="text-primary/40 text-sm italic">None</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <button 
                      onClick={() => handleDelete(student.id, student.name)}
                      className="text-primary/40 hover:text-red-600 transition-colors p-2 rounded-full hover:bg-red-50"
                      title="Remove Student"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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