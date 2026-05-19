import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, CartesianGrid, XAxis, YAxis, Bar } from 'recharts';

interface WeeklyProps {
  loading: boolean;
  todayAttendanceData: any[];
  weeklyTrendData: any[];
  COLORS: string[];
  DISEASE_COLORS: Record<string, string>;
}

export default function WeeklyCharts({ loading, todayAttendanceData, weeklyTrendData, COLORS, DISEASE_COLORS }: WeeklyProps) {
  return (
    <>
      {/* Today Chart (Pie) */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col min-h-0 h-full">
        <div className="mb-2">
          <h3 className="text-sm font-bold text-primary">Daily Attendance Share</h3>
          <p className="text-xs text-primary/50 font-medium">Proportion of active students recorded</p>
        </div>
        <div className="flex-1 min-h-0 w-full">
          {!loading && todayAttendanceData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={todayAttendanceData} cx="50%" cy="45%" innerRadius="55%" outerRadius="75%" paddingAngle={4} dataKey="value">
                  {todayAttendanceData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={24} iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-xs text-primary/40 font-bold">No Records Found</div>
          )}
        </div>
      </div>
      
      {/* Weekly Chart (Bar) */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col min-h-0 h-full">
        <div className="mb-2">
          <h3 className="text-sm font-bold text-primary">Weekly Contagion Flags</h3>
          <p className="text-xs text-primary/50 font-medium">Daily symptomatic tracking distribution</p>
        </div>
        <div className="flex-1 min-h-0 w-full">
           {!loading ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTrendData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} />
                <Tooltip cursor={{fill: '#fcfcfc'}} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize: '11px'}}/>
                <Bar dataKey="HFMD" stackId="a" fill={DISEASE_COLORS['HFMD']} />
                <Bar dataKey="Head Lice" stackId="a" fill={DISEASE_COLORS['Head Lice']} />
                <Bar dataKey="Flu" stackId="a" fill={DISEASE_COLORS['Flu']} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
           ) : (
            <div className="flex items-center justify-center h-full text-xs text-primary/40 font-bold">Loading...</div>
           )}
        </div>
      </div>
    </>
  );
}