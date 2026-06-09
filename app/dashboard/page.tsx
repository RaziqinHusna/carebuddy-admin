'use client';

import { supabase } from '../utils/supabase'; 
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import WeeklyCharts from './components/WeeklyCharts';
import HistoricalCharts from './components/HistoricalCharts';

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

interface OutbreakItem {
  className: string;
  disease: string;
  count: number;
}

export default function DashboardPage() {
  const router = useRouter();

  // Layout Toggle State
  const [analyticsView, setAnalyticsView] = useState<'weekly' | 'historical'>('weekly');

  // --- DATA STATES ---
  const [loading, setLoading] = useState(true);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);
  
  const [totalStudents, setTotalStudents] = useState(0);
  const [absentToday, setAbsentToday] = useState(0);
  const [completedChecks, setCompletedChecks] = useState(0);
  
  const [weeklyCases, setWeeklyCases] = useState([
    { disease: 'HFMD', count: 0 },
    { disease: 'Head Lice', count: 0 },
    { disease: 'Flu', count: 0 },
  ]);

  // Classroom Specific Outbreak State
  const [activeOutbreaks, setActiveOutbreaks] = useState<OutbreakItem[]>([]);

  const [todayAttendanceData, setTodayAttendanceData] = useState<any[]>([]);
  const [weeklyTrendData, setWeeklyTrendData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [yearlyData, setYearlyData] = useState<any[]>([]);

  const COLORS = ['#2E7D32', '#d1544e'];
  const DISEASE_COLORS = { HFMD: '#E67E22', 'Head Lice': '#5A7184', Flu: '#d1544e' };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setErrorFeedback(null); 
    
    try {
      const now = new Date();
      const offset = now.getTimezoneOffset() * 60000;
      const localToday = new Date(now.getTime() - offset).toISOString().split('T')[0];

      const sunday = new Date(now);
      sunday.setDate(now.getDate() - now.getDay());
      const localStartOfWeek = new Date(sunday.getTime() - offset).toISOString().split('T')[0];

      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const firstDayOfMonth = new Date(currentYear, currentMonth, 1).toISOString();
      const firstDayOfYear = new Date(currentYear, 0, 1).toISOString().split('T')[0];

      // 1. Total Students
      const { count: studentCount, error: studentError } = await supabase
        .from('student')
        .select('*', { count: 'exact', head: true });
      
      if (studentError) throw new Error(`Student Database Error: ${studentError.message}`);
      
      const total = studentCount || 0;
      setTotalStudents(total);

      // 2. Attendance
      const { data: attendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select('status')
        .eq('date', localToday);

      if (attendanceError) throw new Error(`Attendance Database Error: ${attendanceError.message}`);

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

      setTodayAttendanceData([
        { name: 'Present/Late', value: totalPresent },
        { name: 'Absent', value: totalAbsent }
      ]);

      // 3. Weekly Health
      const { data: healthData, error: healthError } = await supabase
        .from('health_records')
        .select(`
          student_id, 
          type, 
          result, 
          created_at,
          student (
            class_id,
            class ( name )
          )
        `)
        .gte('created_at', localStartOfWeek);

      if (healthError) throw new Error(`Health Records Database Error: ${healthError.message}`);

      let hfmdCount = 0;
      let liceCount = 0;
      let fluCount = 0;
      const uniqueChecks = new Set();

      const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const weeklyTrend = weekDays.map(day => ({ name: day, HFMD: 0, 'Head Lice': 0, Flu: 0 }));
      const outbreakTracker: Record<string, OutbreakItem> = {};

      if (healthData) {
        healthData.forEach((record: any) => {
          uniqueChecks.add(`${record.student_id}_${record.type}`);
          const resultStr = record.result ? record.result.toLowerCase() : '';
          
          if (resultStr.includes('high risk') || resultStr.includes('monitor') || resultStr.includes('anomaly')) {
            const recordDate = new Date(record.created_at);
            const dayIndex = recordDate.getDay();

            let visualDiseaseName = record.type;
            if (record.type === 'SKIN') {
              hfmdCount++;
              weeklyTrend[dayIndex].HFMD++;
              visualDiseaseName = 'HFMD';
            } else if (record.type === 'SCALP') {
              liceCount++;
              weeklyTrend[dayIndex]['Head Lice']++;
              visualDiseaseName = 'Head Lice';
            } else if (record.type === 'FLU') {
              fluCount++;
              weeklyTrend[dayIndex].Flu++;
              visualDiseaseName = 'Flu';
            }

            const classId = record.student?.class_id;
            const className = record.student?.class?.name || 'Unassigned Class';

            if (classId) {
              const trackingKey = `${classId}_${record.type}`;
              if (!outbreakTracker[trackingKey]) {
                outbreakTracker[trackingKey] = {
                  className,
                  disease: visualDiseaseName,
                  count: 0
                };
              }
              outbreakTracker[trackingKey].count++;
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

      const localizedOutbreaks = Object.values(outbreakTracker).filter(item => item.count >= 3);
      setActiveOutbreaks(localizedOutbreaks);

      // 4. Monthly Health
      const { data: monthlyHealthData, error: monthlyHealthError } = await supabase
        .from('health_records')
        .select('created_at, result')
        .gte('created_at', firstDayOfMonth);

      if (monthlyHealthError) throw new Error(`Historical Monthly Database Error: ${monthlyHealthError.message}`);

      const monthWeeks = [
        { name: 'Week 1', Cases: 0 },
        { name: 'Week 2', Cases: 0 },
        { name: 'Week 3', Cases: 0 },
        { name: 'Week 4', Cases: 0 },
        { name: 'Week 5', Cases: 0 }
      ];

      if (monthlyHealthData) {
        monthlyHealthData.forEach(record => {
          const resultStr = record.result ? record.result.toLowerCase() : '';
          if (resultStr.includes('high risk') || resultStr.includes('monitor') || resultStr.includes('anomaly')) {
            const dayOfMonth = new Date(record.created_at).getDate();
            const weekIndex = Math.floor((dayOfMonth - 1) / 7);
            if (weekIndex < 5) monthWeeks[weekIndex].Cases++;
          }
        });
      }
      setMonthlyData(monthWeeks[4].Cases === 0 ? monthWeeks.slice(0, 4) : monthWeeks);

      // 5. Yearly Attendance
      const { data: yearlyAttData, error: yearlyAttError } = await supabase
        .from('attendance')
        .select('date, status')
        .gte('date', firstDayOfYear);

      if (yearlyAttError) throw new Error(`Historical Yearly Database Error: ${yearlyAttError.message}`);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const yearlyStats = monthNames.map(month => ({ month, total: 0, present: 0, Rate: 0 }));

      if (yearlyAttData) {
        yearlyAttData.forEach(record => {
          const monthIndex = new Date(record.date).getMonth();
          yearlyStats[monthIndex].total++;
          if (record.status === 'Present' || record.status === 'Late') {
            yearlyStats[monthIndex].present++;
          }
        });
      }

      const formattedYearlyData = yearlyStats.map(stat => ({
        month: stat.month,
        Rate: stat.total > 0 ? Math.round((stat.present / stat.total) * 100) : null
      })).filter(stat => stat.Rate !== null || stat.month === monthNames[currentMonth]);

      setYearlyData(formattedYearlyData);

    } catch (error: any) {
      console.error("Dashboard error:", error);
      setErrorFeedback(error.message || "Something went wrong fetching data from the database.");
    } finally {
      setLoading(false);
    }
  };

  // --- HIERARCHICAL EPIDEMIOLOGICAL CALCULATIONS ---
  const totalHfmdCases = weeklyCases.find(c => c.disease === 'HFMD')?.count || 0;
  const totalLiceCases = weeklyCases.find(c => c.disease === 'Head Lice')?.count || 0;
  const totalFluCases = weeklyCases.find(c => c.disease === 'Flu')?.count || 0;

  const hfmdAttackRate = totalStudents > 0 ? (totalHfmdCases / totalStudents) * 100 : 0;
  const liceAttackRate = totalStudents > 0 ? (totalLiceCases / totalStudents) * 100 : 0;
  const fluAttackRate = totalStudents > 0 ? (totalFluCases / totalStudents) * 100 : 0;

  const hfmdClusters = activeOutbreaks.filter(o => o.disease === 'HFMD').length;
  const liceClusters = activeOutbreaks.filter(o => o.disease === 'Head Lice').length;
  const fluClusters = activeOutbreaks.filter(o => o.disease === 'Flu').length;

  const isSchoolWideHFMD = hfmdClusters >= 2 || hfmdAttackRate >= 10;
  const isSchoolWideLice = liceClusters >= 2 || liceAttackRate >= 10;
  const isSchoolWideFlu = fluClusters >= 2 || fluAttackRate >= 10;

  const isSchoolWideOutbreakActive = isSchoolWideHFMD || isSchoolWideLice || isSchoolWideFlu;
  const isLocalizedClusterActive = activeOutbreaks.length > 0;

  const totalPossibleChecks = totalStudents * 3;

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      
      {/* HEADER CONTROLS */}
      <div className="flex justify-between items-center mb-4 shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-primary">Kindergarten Overview</h2>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-primary/5 p-1 rounded-xl border border-primary/10 flex gap-1">
            <button 
              onClick={() => setAnalyticsView('weekly')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                analyticsView === 'weekly' ? 'bg-white text-primary shadow-sm' : 'text-primary/50 hover:text-primary/80'
              }`}
            >
              Weekly Analytics
            </button>
            <button 
              onClick={() => setAnalyticsView('historical')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                analyticsView === 'historical' ? 'bg-white text-primary shadow-sm' : 'text-primary/50 hover:text-primary/80'
              }`}
            >
              Historical Logs
            </button>
          </div>
          <div className="text-xs font-bold text-primary/70 bg-white px-4 py-2.5 rounded-xl border border-primary/10 shadow-sm">
            {new Date().toLocaleDateString('en-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </div>

      {/* DYNAMIC ERROR FEEDBACK ALERT BANNER */}
      {errorFeedback && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-secondary/20 flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-base">⚠️</span>
            <p className="text-xs font-bold text-secondary">{errorFeedback}</p>
          </div>
          <button 
            onClick={fetchDashboardData}
            className="text-[10px] font-black uppercase tracking-wider bg-white px-3 py-1.5 rounded-lg border border-secondary/10 hover:bg-red-50 text-secondary shadow-sm transition-all"
          >
            Retry Connection
          </button>
        </div>
      )}
        
      {/* CORE CANVAS LAYOUT CONTAINER */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-0.5 custom-scrollbar">
        {loading ? (
          <LoadingSpinner message="Assembling CareBuddy Epidemiological Logs..." />
        ) : (
          <>
            {/* CARD RUNTIME SEGMENTS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5 shrink-0">
              <div className="bg-white p-4 rounded-xl shadow-sm border border-primary/5 flex flex-col justify-center">
                <h3 className="text-primary/50 text-xs font-bold uppercase tracking-wider mb-1">Active Students</h3>
                <p className="text-2xl font-black text-primary">{totalStudents}</p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-primary/5 flex flex-col justify-center">
                <h3 className="text-primary/50 text-xs font-bold uppercase tracking-wider mb-1">Absent Today</h3>
                <p className="text-2xl font-black text-primary">{absentToday}</p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-primary/5 flex flex-col justify-center">
                <h3 className="text-primary/50 text-xs font-bold uppercase tracking-wider mb-1">Weekly Diagnostics</h3>
                <p className="text-2xl font-black text-primary">
                  {completedChecks} <span className="text-sm text-primary/40 font-bold">/ {totalPossibleChecks}</span>
                </p>
              </div>

              <div className={`p-4 rounded-xl shadow-sm border flex flex-col justify-center transition-colors ${
                isSchoolWideOutbreakActive ? 'bg-red-50 border-red-200' :
                isLocalizedClusterActive ? 'bg-amber-50 border-amber-200' : 'bg-white border-primary/5'
              }`}>
                <div className="flex justify-between items-center">
                  <h3 className={`text-xs font-bold uppercase tracking-wider ${
                    isSchoolWideOutbreakActive ? 'text-red-700' :
                    isLocalizedClusterActive ? 'text-amber-700' : 'text-primary/50'
                  }`}>
                    Outbreak Status
                  </h3>
                  {(isLocalizedClusterActive || isSchoolWideOutbreakActive) && (
                    <span className="flex h-2 w-2 relative">
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isSchoolWideOutbreakActive ? 'bg-red-500' : 'bg-amber-500'}`} />
                      <span className={`relative inline-flex rounded-full h-2 w-2 ${isSchoolWideOutbreakActive ? 'bg-red-500' : 'bg-amber-500'}`} />
                    </span>
                  )}
                </div>
                {isSchoolWideOutbreakActive ? (
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-lg font-black text-red-600 tracking-tight">CRITICAL ALERT</span>
                    <span className="text-[10px] text-red-700/80 font-bold uppercase">School-Wide</span>
                  </div>
                ) : isLocalizedClusterActive ? (
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-lg font-black text-amber-600 tracking-tight">CLASSROOM WARNING</span>
                    <span className="text-[10px] text-amber-700/80 font-bold uppercase">({activeOutbreaks.length} Cluster{activeOutbreaks.length > 1 ? 's' : ''})</span>
                  </div>
                ) : (
                  <p className="text-lg font-extrabold text-green-600 mt-1">All Clear</p>
                )}
              </div>
            </div>

            {/* LOWER LAYER BASE BLOCKS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-2 shrink-0">
              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-5 relative min-h-[22rem]">
                {analyticsView === 'weekly' ? (
                  <WeeklyCharts 
                    loading={loading}
                    todayAttendanceData={todayAttendanceData}
                    weeklyTrendData={weeklyTrendData}
                    COLORS={COLORS}
                    DISEASE_COLORS={DISEASE_COLORS}
                  />
                ) : (
                  <HistoricalCharts 
                    loading={loading}
                    monthlyData={monthlyData}
                    yearlyData={yearlyData}
                    DISEASE_COLORS={DISEASE_COLORS}
                  />
                )}
              </div>

              {/* RIGHT PANEL SIDEBAR: WATCHLIST */}
              <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col h-full min-h-[22rem]">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-primary">Classroom Outbreak Watch</h3>
                  <p className="text-xs text-primary/50 font-medium">Active environmental transmissions monitored this week</p>
                </div>
                
                <div className="space-y-3 flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-0">
                  {isSchoolWideOutbreakActive && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1.5 shadow-sm shrink-0">
                      <p className="text-xs font-black tracking-tight flex items-center gap-1.5">🚨 SCHOOL-WIDE CONTAGION TRIGGERED</p>
                      <p className="text-[10px] leading-relaxed font-medium text-red-700/90">
                        Cross-classroom contamination or global contamination rate crosses 10 students detected. Initiate institutional response procedures.
                      </p>
                    </div>
                  )}

                  {activeOutbreaks.length > 0 ? (
                    activeOutbreaks.map((outbreak, index) => (
                      <div key={index} className="flex items-center justify-between p-2.5 rounded-xl border border-secondary/10 bg-secondary/5 transition-all">
                        <div className="flex items-center gap-2.5">
                          <div className="h-7 w-7 rounded-lg bg-secondary/20 text-secondary flex items-center justify-center font-bold text-xs shrink-0">⚠️</div>
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-primary block truncate">{outbreak.className}</span>
                            <span className="text-[10px] text-primary/60 font-semibold uppercase tracking-wider">{outbreak.disease}</span>
                          </div>
                        </div>
                        <div className="px-2.5 py-0.5 rounded-md text-xs font-black bg-secondary text-white shadow-sm shrink-0">
                          {outbreak.count} Cases
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center p-4 py-12">
                      <span className="text-2xl mb-2">🛡️</span>
                      <p className="text-xs font-bold text-green-600">Normal</p>
                      <p className="text-[10px] text-primary/40 font-medium mt-0.5">No classroom-level transmissions discovered.</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/10 text-[11px] text-primary/70 font-medium leading-normal shrink-0">
                  <span className="font-bold text-secondary">SOP Threshold Rules:</span>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[10px] text-primary/60">
                    <li><b>Classroom Cluster:</b> 3 matching health flags within a classroom.</li>
                    <li><b>School-Wide Alert:</b> 2 classes infected with same contagious disease <b>OR</b> global attack rate crosses 10 students.</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}