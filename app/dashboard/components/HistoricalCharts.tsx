import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, LineChart, Line } from 'recharts';

interface HistoricalProps {
  loading: boolean;
  monthlyData: any[];
  yearlyData: any[];
  DISEASE_COLORS: Record<string, string>;
}

export default function HistoricalCharts({ loading, monthlyData, yearlyData, DISEASE_COLORS }: HistoricalProps) {
  
  // Mathematical check conditions determine if data streams are currently initialized
  const totalMonthlyCases = monthlyData.reduce((acc, curr) => acc + (curr.Cases || 0), 0);
  const hasYearlyRecords = yearlyData.some(stat => stat.Rate !== null && stat.Rate > 0);

  return (
    <>
      {/* Monthly Chart (Bar) */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col min-h-0 h-full">
        <div className="mb-2">
          <h3 className="text-sm font-bold text-primary">Monthly Case Distribution</h3>
          <p className="text-xs text-primary/50 font-medium">Aggregated case totals by weekly blocks</p>
        </div>
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          {!loading && totalMonthlyCases > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} />
                <Tooltip cursor={{fill: '#fcfcfc'}} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{fontSize: '11px'}}/>
                <Bar dataKey="Cases" fill={DISEASE_COLORS['HFMD']} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : !loading ? (
            <div className="text-center p-4 flex flex-col items-center">
              <img src="/logo.png" alt="" className="w-10 h-10 object-contain mb-2 opacity-30" />
              <p className="text-xs font-bold text-primary/50">No Historical Anomalies</p>
              <p className="text-[10px] text-primary/40 font-medium mt-0.5 max-w-[200px] text-center">
                No contagious symptom parameters crossed diagnostic thresholds this month.
              </p>
            </div>
          ) : (
            <div className="text-xs text-primary/40 font-bold animate-pulse">Loading Logs...</div>
          )}
        </div>
      </div>

      {/* Yearly Chart (Line) */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col min-h-0 h-full">
        <div className="mb-2">
          <h3 className="text-sm font-bold text-primary">Yearly Attendance Trajectory</h3>
          <p className="text-xs text-primary/50 font-medium">Macro percentage tracking trends</p>
        </div>
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          {!loading && hasYearlyRecords ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={yearlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} domain={[0, 100]} />
                <Tooltip formatter={(value) => [`${value}%`, 'Attendance Rate']} />
                <Line type="monotone" connectNulls dataKey="Rate" stroke="#2E7D32" strokeWidth={2.5} dot={{r: 3, strokeWidth: 1.5}} activeDot={{r: 5}} />
              </LineChart>
            </ResponsiveContainer>
          ) : !loading ? (
            <div className="text-center p-4 flex flex-col items-center">
              <span className="text-xl mb-1">📈</span>
              <p className="text-xs font-bold text-primary/50">Tracking Idle</p>
              <p className="text-[10px] text-primary/40 font-medium mt-0.5 max-w-[200px] text-center">
                Yearly trajectory tracking curves populate once seasonal school records initialize.
              </p>
            </div>
          ) : (
            <div className="text-xs text-primary/40 font-bold animate-pulse">Loading Trajectory...</div>
          )}
        </div>
      </div>
    </>
  );
}