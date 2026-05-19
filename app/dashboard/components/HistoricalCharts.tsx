import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, LineChart, Line } from 'recharts';

interface HistoricalProps {
  loading: boolean;
  monthlyData: any[];
  yearlyData: any[];
  DISEASE_COLORS: Record<string, string>;
}

export default function HistoricalCharts({ loading, monthlyData, yearlyData, DISEASE_COLORS }: HistoricalProps) {
  return (
    <>
      {/* Monthly Chart (Bar) */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col min-h-0 h-full">
        <div className="mb-2">
          <h3 className="text-sm font-bold text-primary">Monthly Case Distribution</h3>
          <p className="text-xs text-primary/50 font-medium">Aggregated case totals by weekly blocks</p>
        </div>
        <div className="flex-1 min-h-0 w-full">
          {!loading ? (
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
          ) : (
            <div className="flex items-center justify-center h-full text-xs text-primary/40 font-bold">Loading...</div>
          )}
        </div>
      </div>

      {/* Yearly Chart (Line) */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/5 flex flex-col min-h-0 h-full">
        <div className="mb-2">
          <h3 className="text-sm font-bold text-primary">Yearly Attendance Trajectory</h3>
          <p className="text-xs text-primary/50 font-medium">Macro percentage tracking trends</p>
        </div>
        <div className="flex-1 min-h-0 w-full">
          {!loading ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={yearlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#5A7184', fontSize: 11}} domain={[0, 100]} />
                <Tooltip formatter={(value) => [`${value}%`, 'Attendance Rate']} />
                <Line type="monotone" connectNulls dataKey="Rate" stroke="#2E7D32" strokeWidth={2.5} dot={{r: 3, strokeWidth: 1.5}} activeDot={{r: 5}} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-xs text-primary/40 font-bold">Loading...</div>
          )}
        </div>
      </div>
    </>
  );
}