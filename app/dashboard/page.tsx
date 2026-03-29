'use client';

import { supabase } from '../utils/supabase'; // Adjust path if necessary
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';

export default function DashboardPage() {
  const router = useRouter();

  // --- STATE VARIABLES ---
  const [loading, setLoading] = useState(true);
  const [totalStudents, setTotalStudents] = useState(0);
  const [absentToday, setAbsentToday] = useState(0);
  const [completedChecks, setCompletedChecks] = useState(0);
  
  const [weeklyCases, setWeeklyCases] = useState([
    { disease: 'HFMD', count: 0 },
    { disease: 'Head Lice', count: 0 },
    { disease: 'Flu', count: 0 },
  ]);

  // Chart Data States
  const [todayAttendanceData, setTodayAttendanceData] = useState<any[]>([]);
  const [weeklyTrendData, setWeeklyTrendData] = useState<any[]>([]);

  // Theme Colors matching CareBuddy mobile app
  const COLORS = ['#2E7D32', '#d1544e']; // Green (Present), Red (Absent)
  const DISEASE_COLORS = { HFMD: '#E67E22', 'Head Lice': '#5A7184', Flu: '#d1544e' };

  // --- FETCH DATA ON MOUNT ---
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const offset = now.getTimezoneOffset() * 60000;
      const localToday = new Date(now.getTime() - offset).toISOString().split('T')[0];

      const sunday = new Date(now);
      sunday.setDate(now.getDate() - now.getDay());
      const localStartOfWeek = new Date(sunday.getTime() - offset).toISOString().split('T')[0];

      // 1. Fetch Total Students
      const { count: studentCount } = await supabase
        .from('student')
        .select('*', { count: 'exact', head: true });
      const total = studentCount || 0;
      setTotalStudents(total);

      // 2. Fetch Today's Attendance
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('status')
        .eq('date', localToday);

      let presentCount = 0;
      let lateCount = 0;
      if (attendanceData) {
        attendanceData.forEach(record => {
          if (record.status === 'Present') presentCount++;
          if (record.status === 'Late') lateCount++;
        });
      }
      
      const totalPresent = presentCount + lateCount;
      const totalAbsent = total - totalPresent;
      setAbsentToday(totalAbsent);

      // Set Data for Today's Pie Chart
      setTodayAttendanceData([
        { name: 'Present/Late', value: totalPresent },
        { name: 'Absent', value: totalAbsent }
      ]);

      // 3. Fetch Weekly Health Records
      const { data: healthData } = await supabase
        .from('health_records')
        .select('student_id, type, result, created_at')
        .gte('created_at', localStartOfWeek);

      let hfmdCount = 0;
      let liceCount = 0;
      let fluCount = 0;
      const uniqueChecks = new Set();

      // Setup array for Weekly Bar Chart (Sun-Sat)
      const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const weeklyTrend = weekDays.map(day => ({ name: day, HFMD: 0, 'Head Lice': 0, Flu: 0 }));

      if (healthData) {
        healthData.forEach(record => {
          uniqueChecks.add(`${record.student_id}_${record.type}`);
          const resultStr = record.result.toLowerCase();
          
          if (resultStr.includes('high risk') || resultStr.includes('monitor') || resultStr.includes('anomaly')) {
            // Get day of week for the chart
            const recordDate = new Date(record.created_at);
            const dayIndex = recordDate.getDay();

            if (record.type === 'SKIN') {
              hfmdCount++;
              weeklyTrend[dayIndex].HFMD++;
            }
            if (record.type === 'SCALP') {
              liceCount++;
              weeklyTrend[dayIndex]['Head Lice']++;
            }
            if (record.type === 'FLU') {
              fluCount++;
              weeklyTrend[dayIndex].Flu++;
            }
          }
        });
      }

      setCompletedChecks(uniqueChecks.size);
      setWeeklyTrendData(weeklyTrend);
      
      setWeeklyCases([
        { disease: 'HFMD', count: hfmdCount },
        { disease: 'Head Lice', count: liceCount },
        { disease: 'Flu', count: fluCount },
      ]);

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- OUTBREAK LOGIC ---
  const sortedCases = [...weeklyCases].sort((a, b) => b.count - a.count);
  const topDisease = sortedCases[0];
  const hasOutbreak = topDisease && topDisease.count >= 3;
  const totalPossibleChecks = totalStudents * 3;

  // --- MOCK LONG-TERM DATA (For UI completeness during demo) ---
  const mockMonthlyData = [
    { name: 'Week 1', Attendance: 95, Cases: 2 },
    { name: 'Week 2', Attendance: 92, Cases: 5 },
    { name: 'Week 3', Attendance: 88, Cases: 12 }, // Outbreak week
    { name: 'Week 4', Attendance: 96, Cases: 1 },
  ];

  const mockYearlyData = [
    { month: 'Jan', Rate: 96 }, { month: 'Feb', Rate: 95 }, { month: 'Mar', Rate: 91 },
    { month: 'Apr', Rate: 97 }, { month: 'May', Rate: 94 }, { month: 'Jun', Rate: 98 },
  ];

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-primary">Kindergarten Overview</h2>
        <div className="text-sm font-medium text-primary/60 bg-white px-4 py-2 rounded-lg border border-primary/10 shadow-sm">
          Today: {new Date().toLocaleDateString('en-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>
        
      {/* --- TOP ROW: QUICK STATS CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/10 flex flex-col justify-center">
          <h3 className="text-primary/60 text-sm font-bold uppercase tracking-wider mb-2">Active Students</h3>
          <p className="text-3xl font-extrabold text-primary">{loading ? '...' : totalStudents}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/10 flex flex-col justify-center">
          <h3 className="text-primary/60 text-sm font-bold uppercase tracking-wider mb-2">Absent Today</h3>
          <p className="text-3xl font-extrabold text-primary">{loading ? '...' : absentToday}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/10 flex flex-col justify-center">
          <h3 className="text-primary/60 text-sm font-bold uppercase tracking-wider mb-2">Weekly Checks</h3>
          <p className="text-3xl font-extrabold text-primary">
            {loading ? '...' : `${completedChecks} `}
            <span className="text-lg text-primary/40 font-medium">/ {totalPossibleChecks}</span>
          </p>
        </div>
        <div className={`p-5 rounded-xl shadow-sm border flex flex-col justify-center transition-colors ${
          hasOutbreak ? 'bg-secondary/10 border-secondary/30' : 'bg-white border-primary/10'
        }`}>
          <div className="flex justify-between items-start">
            <h3 className={`text-sm font-bold uppercase tracking-wider ${hasOutbreak ? 'text-secondary' : 'text-primary/60'}`}>
              Outbreak Status
            </h3>
            {hasOutbreak && (
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
              </span>
            )}
          </div>
          {loading ? (
             <p className="text-xl font-extrabold text-primary/40 mt-2">Loading...</p>
          ) : hasOutbreak ? (
            <div className="mt-2">
              <p className="text-2xl font-extrabold text-secondary leading-none">WARNING</p>
              <p className="text-sm text-secondary/80 font-bold mt-1">{topDisease.disease} ({topDisease.count} Cases)</p>
            </div>
          ) : (
            <p className="text-xl font-extrabold text-green-600 mt-2">All Clear</p>
          )}
        </div>
      </div>

      {/* --- MIDDLE ROW: LISTS & SHORT-TERM CHARTS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 space-y-6">
          
          {/* Today Chart (Pie) */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-72 flex flex-col">
            <h3 className="text-lg font-bold text-primary mb-2">Today: Attendance Breakdown</h3>
            <div className="flex-1 w-full h-full">
              {!loading && todayAttendanceData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={todayAttendanceData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {todayAttendanceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-primary/40 font-bold">No Data Yet</div>
              )}
            </div>
          </div>
          
          {/* Weekly Chart (Bar) */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-72 flex flex-col">
            <h3 className="text-lg font-bold text-primary mb-2">This Week: Health Flags Timeline</h3>
            <div className="flex-1 w-full h-full">
               {!loading ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} />
                    <Tooltip cursor={{fill: '#f5f5f5'}} />
                    <Legend iconType="circle" wrapperStyle={{fontSize: '12px'}}/>
                    <Bar dataKey="HFMD" stackId="a" fill={DISEASE_COLORS['HFMD']} radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Head Lice" stackId="a" fill={DISEASE_COLORS['Head Lice']} radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Flu" stackId="a" fill={DISEASE_COLORS['Flu']} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
               ) : (
                <div className="flex items-center justify-center h-full text-primary/40 font-bold">Loading...</div>
               )}
            </div>
          </div>
        </div>

        {/* Right Col: Ranked Case List */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 flex flex-col h-full">
          <h3 className="text-lg font-bold text-primary mb-1">Weekly Potential Cases</h3>
          <p className="text-xs text-primary/50 font-medium mb-5">Ranked by highest occurrence</p>
          <div className="space-y-4 flex-1">
            {sortedCases.map((item, index) => (
              <div key={item.disease} className="flex items-center justify-between p-3 rounded-lg border border-primary/5 bg-tertiary/10">
                <div className="flex items-center gap-3">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    index === 0 && item.count > 0 ? 'bg-secondary/20 text-secondary' : 'bg-primary/10 text-primary'
                  }`}>
                    {index + 1}
                  </div>
                  <span className="font-bold text-primary">{item.disease}</span>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                  item.count >= 3 ? 'bg-secondary text-white shadow-sm' : 
                  item.count > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                }`}>
                  {item.count} {item.count === 1 ? 'Case' : 'Cases'}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/10 text-xs text-primary/70 font-medium leading-relaxed">
            <span className="font-bold text-secondary">Note:</span> 3 or more potential cases of a single highly contagious disease within a week triggers an automatic outbreak warning.
          </div>
        </div>
      </div>

      {/* --- BOTTOM ROW: LONG-TERM TREND CHARTS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Monthly Chart (Composed Bar/Line) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-80 flex flex-col">
          <h3 className="text-lg font-bold text-primary mb-4">Monthly Overview (Mock)</h3>
          <div className="flex-1 w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockMonthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} />
                <YAxis yAxisId="left" allowDecimals={false} axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} domain={[0, 100]} />
                <Tooltip cursor={{fill: '#f5f5f5'}} />
                <Legend wrapperStyle={{fontSize: '12px'}}/>
                <Bar yAxisId="left" dataKey="Cases" fill={DISEASE_COLORS['HFMD']} radius={[4, 4, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Yearly Chart (Line) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-80 flex flex-col">
          <h3 className="text-lg font-bold text-primary mb-4">Yearly Attendance Trend (Mock)</h3>
          <div className="flex-1 w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockYearlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 12}} domain={['dataMin - 5', 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="Rate" stroke="#2E7D32" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}