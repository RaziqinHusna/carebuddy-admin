'use client';

import { supabase } from '../utils/supabase'; // Adjust path if necessary
import { useRouter } from 'next/navigation';

// --- DUMMY DATA (To visualize the layout before database connection) ---
const weeklyCases = [
  { disease: 'HFMD', count: 4 }, // Triggers outbreak!
  { disease: 'Head Lice', count: 2 },
  { disease: 'Flu', count: 1 },
  { disease: 'Chickenpox', count: 0 },
];

// Sort cases from highest to lowest automatically
const sortedCases = [...weeklyCases].sort((a, b) => b.count - a.count);

// Outbreak logic: Check if the top disease has 3 or more cases
const topDisease = sortedCases[0];
const hasOutbreak = topDisease.count >= 3;

export default function DashboardPage() {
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
        
        {/* Card 1: Active Students */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/10 flex flex-col justify-center">
          <div className="flex justify-between items-start">
            <h3 className="text-primary/60 text-sm font-bold uppercase tracking-wider">Active Students</h3>
            <svg className="w-5 h-5 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
          </div>
          <p className="text-3xl font-extrabold text-primary mt-2">142</p>
        </div>

        {/* Card 2: Today Absent */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/10 flex flex-col justify-center">
          <div className="flex justify-between items-start">
            <h3 className="text-primary/60 text-sm font-bold uppercase tracking-wider">Absent Today</h3>
            <svg className="w-5 h-5 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </div>
          <p className="text-3xl font-extrabold text-primary mt-2">12</p>
        </div>

        {/* Card 3: Weekly Health Checks Done */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-primary/10 flex flex-col justify-center">
          <div className="flex justify-between items-start">
            <h3 className="text-primary/60 text-sm font-bold uppercase tracking-wider">Weekly Checks</h3>
            <svg className="w-5 h-5 text-primary/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <p className="text-3xl font-extrabold text-primary mt-2">128 <span className="text-lg text-primary/40 font-medium">/ 142</span></p>
        </div>

        {/* Card 4: Dynamic Outbreak Warning */}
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
          {hasOutbreak ? (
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
        
        {/* Left Col (Takes up 2/3 space): Short Term Charts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today Chart Placeholder */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-64 flex flex-col">
            <h3 className="text-lg font-bold text-primary mb-4">Today: Attendance & Health Overview</h3>
            <div className="flex-1 border-2 border-dashed border-primary/10 rounded-lg flex items-center justify-center bg-tertiary/20">
              <p className="text-primary/50 font-medium text-sm">[ Today Chart Container ]</p>
            </div>
          </div>
          
          {/* Weekly Chart Placeholder */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-64 flex flex-col">
            <h3 className="text-lg font-bold text-primary mb-4">Weekly: Health Trend</h3>
            <div className="flex-1 border-2 border-dashed border-primary/10 rounded-lg flex items-center justify-center bg-tertiary/20">
              <p className="text-primary/50 font-medium text-sm">[ Weekly Chart Container ]</p>
            </div>
          </div>
        </div>

        {/* Right Col (Takes up 1/3 space): Ranked Case List */}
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
        {/* Monthly Chart Placeholder */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-80 flex flex-col">
          <h3 className="text-lg font-bold text-primary mb-4">Monthly Attendance & Cases</h3>
          <div className="flex-1 border-2 border-dashed border-primary/10 rounded-lg flex items-center justify-center bg-tertiary/20">
            <p className="text-primary/50 font-medium text-sm">[ Monthly Bar Chart Container ]</p>
          </div>
        </div>

        {/* Yearly Chart Placeholder */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-primary/10 h-80 flex flex-col">
          <h3 className="text-lg font-bold text-primary mb-4">Yearly Overview (Line Chart)</h3>
          <div className="flex-1 border-2 border-dashed border-primary/10 rounded-lg flex items-center justify-center bg-tertiary/20">
            <p className="text-primary/50 font-medium text-sm">[ Yearly Line Chart Container ]</p>
          </div>
        </div>
      </div>
    </>
  );
}