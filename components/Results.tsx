import React, { useState, useMemo } from 'react';
import { Student, Question, QuestionType } from '../types';
import { Download, Search, Settings, FileSpreadsheet, CheckCircle, XCircle, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis 
} from 'recharts';
import * as XLSX from 'xlsx';

interface ResultsProps {
  students: Student[];
  questions: Question[];
  kkm: number;
  onDeleteStudent: (id: string) => void;
}

const Results: React.FC<ResultsProps> = ({ students, questions, kkm, onDeleteStudent }) => {
  const [katrolMin, setKatrolMin] = useState(kkm);
  const [katrolMax, setKatrolMax] = useState(100);
  const [isKatrolOn, setIsKatrolOn] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Helper to get effective score
  const getEffectiveScore = (rawScore: number) => {
    if (!isKatrolOn) return rawScore;
    return (rawScore / 100) * (katrolMax - katrolMin) + katrolMin;
  };

  const getStatus = (score: number) => {
    return score >= kkm ? 'Tuntas' : 'Remedial';
  };

  // --- Topic Analysis (Radar Chart Data) ---
  const topicAnalysis = useMemo(() => {
    // Group questions by 'text' which acts as Topic in this app context
    const topicMap: Record<string, { total: number; correct: number }> = {};

    questions.forEach(q => {
        const topic = q.text; // Assuming question text is the topic name for demo
        if (!topicMap[topic]) topicMap[topic] = { total: 0, correct: 0 };
        
        // Check all students
        students.forEach(s => {
            const ans = s.answers.find(a => a.questionId === q.id);
            if (ans) {
                topicMap[topic].total += 1;
                if (ans.isCorrect) topicMap[topic].correct += 1;
            }
        });
    });

    const data = Object.keys(topicMap).map(topic => ({
        subject: topic.length > 15 ? topic.substring(0, 15) + '...' : topic,
        fullTopic: topic,
        A: topicMap[topic].total > 0 ? Math.round((topicMap[topic].correct / topicMap[topic].total) * 100) : 0,
        fullMark: 100
    }));

    return data;
  }, [questions, students]);

  // Identify Strongest and Weakest Topics
  const insights = useMemo(() => {
      if (topicAnalysis.length === 0) return { strongest: null, weakest: null };
      const sorted = [...topicAnalysis].sort((a, b) => b.A - a.A);
      return {
          strongest: sorted[0],
          weakest: sorted[sorted.length - 1]
      };
  }, [topicAnalysis]);

  // --- Detailed Item Analysis ---
  const itemDetails = useMemo(() => {
    return questions.map(q => {
        // Count distribution
        const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, Other: 0 };
        let correctCount = 0;

        students.forEach(s => {
            const ans = s.answers.find(a => a.questionId === q.id);
            if (ans) {
                const val = ans.answer.toUpperCase();
                if (counts[val] !== undefined) counts[val]++;
                else counts['Other']++;
                
                if (ans.isCorrect) correctCount++;
            }
        });

        const totalRespondents = students.length || 1;
        const difficultyIndex = correctCount / totalRespondents;
        const percentage = difficultyIndex * 100;

        let diffLabel = 'SEDANG';
        let diffColor = 'text-yellow-600 bg-yellow-50 border-yellow-200';
        
        if (percentage > 70) {
            diffLabel = 'MUDAH';
            diffColor = 'text-green-600 bg-green-50 border-green-200';
        } else if (percentage < 30) {
            diffLabel = 'SUKAR';
            diffColor = 'text-red-600 bg-red-50 border-red-200';
        }

        const statusLabel = percentage < 20 ? 'DITOLAK' : percentage < 40 ? 'REVISI' : 'DITERIMA';
        const statusColor = percentage < 20 ? 'bg-red-500' : percentage < 40 ? 'bg-yellow-500' : 'bg-green-500';

        return {
            ...q,
            counts,
            correctCount,
            percentage,
            diffLabel,
            diffColor,
            statusLabel,
            statusColor
        };
    }).sort((a, b) => a.number - b.number);
  }, [questions, students]);


  // --- Score Distribution ---
  const distributionData = useMemo(() => {
    const ranges = [
      { name: '0-50', min: 0, max: 50, fill: '#ef4444' },
      { name: '51-74', min: 51, max: 74, fill: '#f59e0b' },
      { name: '75-85', min: 75, max: 85, fill: '#3b82f6' },
      { name: '86-100', min: 86, max: 100, fill: '#10b981' },
    ];

    return ranges.map(range => {
      const count = students.filter(s => {
        const score = getEffectiveScore(s.totalScore || 0);
        return score >= range.min && score <= range.max;
      }).length;
      return { ...range, value: count };
    });
  }, [students, isKatrolOn, katrolMin, katrolMax]);


  // --- Handlers ---

  const handleDownloadExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Rekap
    const rekapData = students.map((s, i) => {
        const score = getEffectiveScore(s.totalScore || 0);
        return {
            "No": i + 1,
            "Nama Siswa": s.name,
            "Benar": s.answers.filter(a => a.isCorrect).length,
            "Total Soal": questions.length,
            "Nilai Murni": (s.totalScore || 0).toFixed(2),
            "Nilai Akhir": score.toFixed(2),
            "Status": getStatus(score)
        };
    });
    const wsRekap = XLSX.utils.json_to_sheet(rekapData);
    XLSX.utils.book_append_sheet(wb, wsRekap, "Rekap Nilai");

    // Sheet 2: Analisis Butir
    const analisisData = itemDetails.map(item => ({
        "No Soal": item.number,
        "Topik": item.text,
        "Tipe": item.type,
        "Kunci": item.correctAnswer,
        "Benar": item.correctCount,
        "Persentase": `${item.percentage.toFixed(1)}%`,
        "Tingkat Kesulitan": item.diffLabel,
        "Status": item.statusLabel
    }));
    const wsAnalisis = XLSX.utils.json_to_sheet(analisisData);
    XLSX.utils.book_append_sheet(wb, wsAnalisis, "Analisis Soal");

    XLSX.writeFile(wb, "Hasil_Analisis_Komprehensif.xlsx");
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 animate-fade-in text-gray-800">
      
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-gray-900">Hasil & Analisis Komprehensif</h2>
            <div className="flex gap-3 text-sm text-gray-500 mt-1">
                <span>Kelas: Semua</span>
                <span>•</span>
                <span>KKM: {kkm}</span>
                <span>•</span>
                <span>Soal: {questions.length}</span>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
             <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
                <Settings size={14} className="text-gray-400"/>
                <span className="text-xs font-bold text-gray-600">Katrol Nilai</span>
                <input 
                    type="number" value={katrolMin} onChange={e => setKatrolMin(Number(e.target.value))}
                    className="w-10 text-center text-xs border border-gray-200 rounded bg-gray-50"
                />
                <span className="text-gray-400 text-xs">-</span>
                <input 
                    type="number" value={katrolMax} onChange={e => setKatrolMax(Number(e.target.value))}
                    className="w-10 text-center text-xs border border-gray-200 rounded bg-gray-50"
                />
                <button 
                    onClick={() => setIsKatrolOn(!isKatrolOn)}
                    className={`ml-2 px-2 py-0.5 text-[10px] font-bold rounded ${isKatrolOn ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}
                >
                    {isKatrolOn ? 'ON' : 'OFF'}
                </button>
             </div>

             <button 
                onClick={handleDownloadExcel}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold shadow-sm transition-all"
             >
                <Download size={16} />
                Export Lengkap
             </button>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-lg p-3 text-sm text-gray-500 flex items-center gap-2">
         <div className="animate-spin w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full"></div>
         Mode Standar: Menampilkan nilai murni siswa berdasarkan jumlah jawaban benar.
      </div>

      {/* Top Section: Radar & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Radar Chart */}
         <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
                <TrendingUp size={18} className="text-blue-500" />
                Peta Diagnostik Penguasaan Materi
            </h3>
            <div className="h-64 w-full flex justify-center">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={topicAnalysis}>
                        <PolarGrid stroke="#e5e7eb" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#6b7280', fontSize: 10 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                            name="Penguasaan"
                            dataKey="A"
                            stroke="#3b82f6"
                            fill="#3b82f6"
                            fillOpacity={0.4}
                        />
                        <Tooltip />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
         </div>

         {/* Insights */}
         <div className="space-y-4">
            <h3 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Insight Pembelajaran</h3>
            
            {/* Strongest */}
            <div className="bg-green-50 rounded-xl p-5 border border-green-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <TrendingUp size={64} className="text-green-600" />
                </div>
                <div className="relative z-10">
                    <div className="flex items-center gap-2 text-green-700 font-bold mb-2 text-sm">
                        <TrendingUp size={16} />
                        Materi Terkuat
                    </div>
                    <p className="text-xl font-bold text-gray-800 mb-1">{insights.strongest?.fullTopic || "-"}</p>
                    <p className="text-sm text-green-700">Penguasaan Kelas: {insights.strongest?.A || 0}%</p>
                </div>
            </div>

            {/* Weakest */}
            <div className="bg-red-50 rounded-xl p-5 border border-red-100 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <AlertTriangle size={64} className="text-red-600" />
                </div>
                <div className="relative z-10">
                    <div className="flex items-center gap-2 text-red-700 font-bold mb-2 text-sm">
                        <TrendingDown size={16} />
                        Perlu Remedial (Terlemah)
                    </div>
                    <p className="text-xl font-bold text-gray-800 mb-1">{insights.weakest?.fullTopic || "-"}</p>
                    <p className="text-sm text-red-700">Penguasaan Kelas: {insights.weakest?.A || 0}%</p>
                    <p className="text-xs text-red-600 mt-2 leading-relaxed">Disarankan mengulang materi ini sebelum lanjut ke bab berikutnya.</p>
                </div>
            </div>
         </div>
      </div>

      {/* Middle Section: Item Analysis & Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Item Analysis List */}
        <div className="lg:col-span-2 space-y-4">
            <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-gray-800">Analisis Butir Soal</h3>
                <div className="flex gap-2 text-xs">
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Diterima</span>
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-yellow-500"></div> Revisi</span>
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Ditolak</span>
                </div>
            </div>
            
            <div className="h-[600px] overflow-y-auto custom-scrollbar pr-2 space-y-3">
                {itemDetails.map(item => (
                    <div key={item.id} className="bg-white rounded-lg border border-gray-100 shadow-sm p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-bold bg-gray-100 px-2 py-0.5 rounded text-gray-700">No. {item.number}</span>
                                    <span className="text-xs text-gray-500">Kunci: <strong className="text-gray-800">{item.correctAnswer}</strong></span>
                                </div>
                                <p className="text-xs text-gray-400">Topik: {item.text}</p>
                            </div>
                            <div className="flex gap-2">
                                <span className={`text-[10px] px-2 py-1 rounded border font-bold ${item.diffColor}`}>
                                    {item.diffLabel} ({item.percentage.toFixed(0)}%)
                                </span>
                                <span className={`text-[10px] px-2 py-1 rounded text-white font-bold ${item.statusColor}`}>
                                    {item.statusLabel}
                                </span>
                            </div>
                        </div>

                        {/* Distribution Bar */}
                        <div className="flex w-full h-6 rounded overflow-hidden text-[10px] font-bold text-white leading-6 text-center">
                            {['A','B','C','D','E'].map(opt => {
                                const count = item.counts[opt] || 0;
                                const total = students.length || 1;
                                const pct = (count / total) * 100;
                                if (pct === 0) return null;
                                
                                const isCorrect = opt === item.correctAnswer;
                                return (
                                    <div 
                                        key={opt}
                                        style={{ width: `${pct}%` }}
                                        className={`${isCorrect ? 'bg-green-500' : 'bg-blue-300'} border-r border-white/20`}
                                        title={`${opt}: ${count} Siswa`}
                                    >
                                        {opt}
                                        {pct > 10 && <span className="opacity-75 block text-[8px] -mt-1">{count}</span>}
                                    </div>
                                );
                            })}
                        </div>
                         <div className="flex justify-between text-[10px] text-gray-400 mt-1 px-1">
                             <span>A <br/> {item.counts['A']}</span>
                             <span>B <br/> {item.counts['B']}</span>
                             <span>C <br/> {item.counts['C']}</span>
                             <span>D <br/> {item.counts['D']}</span>
                             <span>E <br/> {item.counts['E']}</span>
                         </div>
                    </div>
                ))}
            </div>
        </div>

        {/* Score Distribution */}
        <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <h3 className="font-bold text-gray-800 mb-1">Sebaran Nilai Akhir</h3>
                <p className="text-xs text-gray-400 mb-6">Distribusi frekuensi nilai siswa</p>
                
                <div className="h-48 w-full mb-6">
                     <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={distributionData} barSize={40}>
                            <XAxis dataKey="name" tick={{fontSize: 10}} axisLine={false} tickLine={false} />
                            <Tooltip cursor={{fill: 'transparent'}} />
                            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                {distributionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Simple Table for distribution */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                    {distributionData.map(d => (
                        <div key={d.name} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <span className="text-gray-500">{d.name}</span>
                            <span className="font-bold text-gray-800">{d.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>

      </div>

      {/* Bottom Section: Student Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <h3 className="font-bold text-gray-800 text-lg">Detail Nilai Siswa</h3>
            <div className="relative w-full md:w-64">
                <Search size={16} className="absolute left-3 top-3 text-gray-400" />
                <input 
                    type="text" 
                    placeholder="Cari Siswa / NIS..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>
        </div>
        
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-bold border-b border-gray-100">
                    <tr>
                        <th className="px-6 py-4">Identitas Siswa</th>
                        <th className="px-6 py-4 text-center">Benar / Total</th>
                        <th className="px-6 py-4 text-center">Nilai Murni</th>
                        <th className="px-6 py-4 text-center">Nilai Akhir</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        {/* <th className="px-6 py-4 text-right">Aksi</th> */}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                    {filteredStudents.length > 0 ? filteredStudents.map(s => {
                        const rawScore = s.totalScore || 0;
                        const finalScore = getEffectiveScore(rawScore);
                        const status = getStatus(finalScore);
                        const correctCount = s.answers.filter(a => a.isCorrect).length;

                        return (
                            <tr key={s.id} className="hover:bg-gray-50/50">
                                <td className="px-6 py-4">
                                    <div className="font-bold text-gray-800">{s.name}</div>
                                    <div className="text-xs text-gray-400">{s.id}</div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className="font-bold text-green-600">{correctCount}</span>
                                    <span className="text-gray-400"> / {questions.length}</span>
                                </td>
                                <td className="px-6 py-4 text-center text-gray-500">
                                    {rawScore.toFixed(0)}
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className="font-bold text-gray-900 text-lg">{finalScore.toFixed(0)}</span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                                        status === 'Tuntas' 
                                        ? 'bg-green-100 text-green-700' 
                                        : 'bg-red-100 text-red-700'
                                    }`}>
                                        {status === 'Tuntas' ? <CheckCircle size={12}/> : <XCircle size={12}/>}
                                        {status}
                                    </span>
                                </td>
                                {/* <td className="px-6 py-4 text-right">
                                    <button onClick={() => onDeleteStudent(s.id)} className="text-gray-400 hover:text-red-500">
                                        <Trash size={16} />
                                    </button>
                                </td> */}
                            </tr>
                        )
                    }) : (
                        <tr>
                            <td colSpan={6} className="px-6 py-8 text-center text-gray-400">Tidak ada data siswa ditemukan.</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default Results;
