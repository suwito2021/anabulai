import React from 'react';
import { Users, CheckCircle, TrendingUp, AlertCircle, Plus, UploadCloud, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import StatsCard from './StatsCard';
import { ClassStats, Student, Question } from '../types';

interface DashboardProps {
  stats: ClassStats;
  students: Student[];
  questions: Question[];
  examTitle: string;
  kkm: number;
  onLoadDemo: () => void;
  onNavigate: (view: any) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  stats, 
  students, 
  questions, 
  examTitle, 
  kkm, 
  onLoadDemo, 
  onNavigate 
}) => {
  
  // Calculate Score Distribution buckets matching screenshot ranges
  const distributionData = [
    { name: '0-50', value: 0, color: '#ef4444' }, // Red
    { name: '50-70', value: 0, color: '#eab308' }, // Yellow/Orange
    { name: '70-85', value: 0, color: '#3b82f6' }, // Blue
    { name: '85-100', value: 0, color: '#10b981' }, // Green
  ];

  students.forEach(s => {
    const score = s.totalScore || 0;
    if (score <= 50) distributionData[0].value++;
    else if (score <= 70) distributionData[1].value++;
    else if (score <= 85) distributionData[2].value++;
    else distributionData[3].value++;
  });

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      
      {/* Blue Banner */}
      <div className="bg-blue-700 rounded-xl p-8 text-white shadow-lg shadow-blue-900/10">
        <h1 className="text-3xl font-bold mb-2">Ujian Aktif: {examTitle}</h1>
        <div className="flex items-center gap-6 text-blue-100 text-sm font-medium">
            <span>Subject: Biologi</span>
            <span>Total Soal: {questions.length}</span>
            <span>KKM: {kkm}</span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard 
          label="Total Siswa" 
          value={stats.totalStudents} 
          icon={Users} 
          colorClass="bg-blue-50 text-blue-600"
        />
        <StatsCard 
          label="Rata-Rata Kelas" 
          value={stats.averageScore.toFixed(1)} 
          icon={TrendingUp} // Changed icon to bar chart style usually associated with trending/stats
          colorClass="bg-green-50 text-green-600"
        />
        <StatsCard 
          label="Ketuntasan" 
          value={`${stats.passRate.toFixed(0)} %`} 
          icon={CheckCircle} 
          colorClass="bg-orange-50 text-orange-600"
        />
        <StatsCard 
          label="Soal Tersulit" 
          value={stats.hardestQuestionId ? `No. ${questions.find(q => q.id === stats.hardestQuestionId)?.number}` : '-'} 
          icon={AlertCircle} 
          colorClass="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Chart Section */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-gray-800">Distribusi Nilai Siswa</h3>
          </div>
          
          <div className="h-80 w-full">
            {students.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#6b7280', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#6b7280', fontSize: 12 }} 
                  />
                  <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={60}>
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 rounded-lg">
                <p>Belum ada data siswa</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          
          {/* Aksi Cepat */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-800 mb-4">Aksi Cepat</h3>
            <div className="space-y-3">
              <button 
                onClick={onLoadDemo}
                className="w-full flex items-center justify-center gap-2 p-3 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-all text-sm font-medium"
              >
                <FileText size={16} />
                Load Data Demo
              </button>
              
              <button 
                onClick={() => onNavigate('students')}
                className="w-full flex items-center justify-center gap-2 p-3 bg-blue-600 rounded-lg text-white hover:bg-blue-700 transition-all text-sm font-medium shadow-sm"
              >
                <Plus size={16} />
                Input Data Siswa
              </button>
            </div>
          </div>

          {/* Status Sistem */}
          <div className="bg-blue-50/50 rounded-xl border border-blue-100 p-6">
            <h3 className="font-bold text-blue-800 mb-4 text-sm">Status Sistem</h3>
            <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                    <span className="text-blue-600">API Status</span>
                    <span className="font-bold text-blue-900">Online</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-blue-600">Database</span>
                    <span className="font-bold text-blue-900">Connected</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-blue-600">Version</span>
                    <span className="font-bold text-blue-900">v1.0.2</span>
                </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Dashboard;