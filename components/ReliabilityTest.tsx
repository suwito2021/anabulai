import React, { useMemo } from 'react';
import { Student, Question } from '../types';
import { ShieldCheck, Info, HelpCircle, Activity, AlertCircle } from 'lucide-react';

interface ReliabilityTestProps {
  students: Student[];
  questions: Question[];
}

const ReliabilityTest: React.FC<ReliabilityTestProps> = ({ students, questions }) => {
  // --- Logic Calculation ---

  const reliabilityData = useMemo(() => {
    if (students.length < 2 || questions.length < 2) {
      return { alpha: 0, itemVariances: [], totalScoreVariance: 0, valid: false };
    }

    // 1. Calculate Variance for each Item (Question)
    // Variance formula (sample): sum((x - mean)^2) / (n - 1)
    const itemVariances = questions.map(q => {
      const scores = students.map(s => {
        const answer = s.answers.find(a => a.questionId === q.id);
        return answer?.awardedPoints || 0;
      });

      const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
      const squaredDiffs = scores.map(s => Math.pow(s - mean, 2));
      const variance = squaredDiffs.reduce((a, b) => a + b, 0) / (scores.length - 1);
      
      return {
        questionId: q.id,
        number: q.number,
        variance
      };
    });

    // 2. Calculate Variance of Total Scores
    const totalScores = students.map(s => s.answers.reduce((sum, a) => sum + (a.awardedPoints || 0), 0));
    const totalMean = totalScores.reduce((a, b) => a + b, 0) / totalScores.length;
    const totalSquaredDiffs = totalScores.map(s => Math.pow(s - totalMean, 2));
    const totalScoreVariance = totalSquaredDiffs.reduce((a, b) => a + b, 0) / (totalScores.length - 1);

    // 3. Cronbach's Alpha Formula
    // alpha = (K / (K - 1)) * (1 - (sum_item_variances / total_score_variance))
    const K = questions.length;
    const sumItemVariances = itemVariances.reduce((acc, curr) => acc + curr.variance, 0);
    
    let alpha = 0;
    if (totalScoreVariance > 0) {
        alpha = (K / (K - 1)) * (1 - (sumItemVariances / totalScoreVariance));
    }

    return {
      alpha,
      itemVariances,
      totalScoreVariance,
      valid: true
    };
  }, [students, questions]);

  const { alpha, itemVariances, valid } = reliabilityData;
  
  // --- UI Helpers ---

  const getInterpretation = (val: number) => {
    if (val > 0.90) return { label: 'Istimewa', desc: 'Konsistensi sangat tinggi', color: 'text-green-700 bg-green-50', border: 'border-green-200' };
    if (val >= 0.70) return { label: 'Tinggi', desc: 'Tes reliabel (Standar yang diharapkan)', color: 'text-blue-700 bg-blue-50', border: 'border-blue-500 ring-1 ring-blue-500' }; // Highlighted in screenshot
    if (val >= 0.50) return { label: 'Cukup', desc: 'Moderat, mungkin perlu perbaikan', color: 'text-yellow-700 bg-yellow-50', border: 'border-yellow-200' };
    return { label: 'Rendah', desc: 'Tes tidak konsisten, perlu revisi besar', color: 'text-red-700 bg-red-50', border: 'border-red-200' };
  };

  const interpretation = getInterpretation(alpha);
  const percent = Math.max(0, Math.min(100, alpha * 100)); // for gauge

  return (
    <div className="p-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
      
      {/* Header Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <ShieldCheck className="text-blue-600" size={24} />
             <h2 className="text-2xl font-bold text-gray-800">Uji Reliabilitas Tes</h2>
           </div>
           <p className="text-gray-500 text-sm">Menggunakan metode <strong>Cronbach's Alpha</strong> untuk mengukur konsistensi internal instrumen soal.</p>
        </div>
        <div className="flex divide-x divide-gray-200 border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2 bg-gray-50">
                <p className="text-[10px] uppercase font-bold text-gray-400">Responden</p>
                <p className="text-lg font-bold text-gray-800">{students.length} Siswa</p>
            </div>
            <div className="px-4 py-2 bg-gray-50">
                <p className="text-[10px] uppercase font-bold text-gray-400">Item Soal</p>
                <p className="text-lg font-bold text-gray-800">{questions.length} Butir</p>
            </div>
        </div>
      </div>

      {!valid ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-8 text-center text-yellow-800">
              <AlertCircle className="mx-auto mb-2" size={32} />
              <p className="font-bold">Data Tidak Cukup</p>
              <p className="text-sm">Dibutuhkan minimal 2 siswa dan 2 soal untuk menghitung reliabilitas.</p>
          </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Main Result (Gauge) */}
            <div className="bg-green-50/50 border border-green-100 rounded-xl p-8 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
                <h3 className="text-gray-600 font-medium mb-6">Koefisien Alpha</h3>
                
                {/* Custom SVG Gauge */}
                <div className="relative w-48 h-48">
                    <svg className="w-full h-full transform -rotate-90">
                        {/* Background Circle */}
                        <circle
                            cx="96"
                            cy="96"
                            r="88"
                            stroke="#e5e7eb"
                            strokeWidth="16"
                            fill="none"
                        />
                        {/* Progress Circle */}
                        <circle
                            cx="96"
                            cy="96"
                            r="88"
                            stroke={alpha >= 0.7 ? "#22c55e" : alpha >= 0.5 ? "#eab308" : "#ef4444"}
                            strokeWidth="16"
                            fill="none"
                            strokeDasharray={552} // 2 * pi * 88
                            strokeDashoffset={552 - (552 * percent) / 100}
                            className="transition-all duration-1000 ease-out"
                            strokeLinecap="round"
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className="text-4xl font-extrabold text-gray-800">{alpha.toFixed(3)}</span>
                    </div>
                </div>

                <div className={`mt-6 px-6 py-2 rounded-full font-bold text-sm shadow-sm ${alpha >= 0.7 ? 'bg-green-100 text-green-700' : alpha >= 0.5 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                    {interpretation.label} (Reliabel)
                </div>
            </div>

            {/* Interpretation Guide */}
            <div className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <HelpCircle size={20} className="text-blue-500" />
                    <h3 className="font-bold text-gray-800">Panduan Interpretasi</h3>
                </div>

                <div className="space-y-3">
                    {/* Item 1 */}
                    <div className={`flex justify-between items-center p-3 rounded-lg text-sm ${alpha > 0.90 ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
                        <div className="flex items-center gap-4">
                            <span className="font-mono font-bold w-12 text-gray-500">&gt; 0.90</span>
                            <span className="font-bold text-gray-800">Istimewa</span>
                        </div>
                        <span className="text-gray-500 text-xs">Konsistensi sangat tinggi</span>
                    </div>

                    {/* Item 2 */}
                    <div className={`flex justify-between items-center p-3 rounded-lg text-sm border ${alpha >= 0.70 && alpha <= 0.90 ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'bg-gray-50 border-transparent'}`}>
                        <div className="flex items-center gap-4">
                            <span className="font-mono font-bold w-12 text-gray-500">0.70 - 0.90</span>
                            <span className="font-bold text-gray-800">Tinggi</span>
                        </div>
                        <span className={`text-xs ${alpha >= 0.70 && alpha <= 0.90 ? 'text-blue-700' : 'text-gray-500'}`}>Tes reliabel (Standar yang diharapkan)</span>
                    </div>

                    {/* Item 3 */}
                    <div className={`flex justify-between items-center p-3 rounded-lg text-sm ${alpha >= 0.50 && alpha < 0.70 ? 'bg-yellow-50 border border-yellow-200' : 'bg-gray-50'}`}>
                        <div className="flex items-center gap-4">
                            <span className="font-mono font-bold w-12 text-gray-500">0.50 - 0.70</span>
                            <span className="font-bold text-gray-800">Cukup</span>
                        </div>
                        <span className="text-gray-500 text-xs">Moderat, mungkin perlu perbaikan</span>
                    </div>

                    {/* Item 4 */}
                    <div className={`flex justify-between items-center p-3 rounded-lg text-sm ${alpha < 0.50 ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                        <div className="flex items-center gap-4">
                            <span className="font-mono font-bold w-12 text-gray-500">&lt; 0.50</span>
                            <span className="font-bold text-gray-800">Rendah</span>
                        </div>
                        <span className="text-gray-500 text-xs">Tes tidak konsisten, perlu revisi besar</span>
                    </div>
                </div>

                <div className="mt-6 p-4 bg-blue-50 rounded-lg flex gap-3">
                    <Info className="text-blue-600 flex-shrink-0" size={18} />
                    <p className="text-xs text-blue-800 leading-relaxed">
                        <strong>Tips:</strong> Jika nilai Alpha rendah, periksa tabel varians di bawah. Soal dengan varians sangat kecil (misal: semua siswa menjawab benar) tidak berkontribusi pada reliabilitas dan mungkin perlu diganti.
                    </p>
                </div>
            </div>
        </div>
      )}

      {/* Variance Table */}
      {valid && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
             <div className="p-4 border-b border-gray-100 flex items-center gap-2">
                <Activity size={18} className="text-blue-500" />
                <h3 className="font-bold text-gray-800">Analisis Varians Butir Soal</h3>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase font-bold text-xs">
                        <tr>
                            <th className="px-6 py-3 border-b border-gray-200">No. Soal</th>
                            <th className="px-6 py-3 border-b border-gray-200">Varians Item (σ²)</th>
                            <th className="px-6 py-3 border-b border-gray-200">Kontribusi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {itemVariances.map((item) => (
                            <tr key={item.questionId} className="hover:bg-gray-50">
                                <td className="px-6 py-3 font-medium text-gray-900">Soal {item.number}</td>
                                <td className="px-6 py-3 text-gray-600 font-mono">{item.variance.toFixed(4)}</td>
                                <td className="px-6 py-3">
                                    {item.variance < 0.1 ? (
                                        <span className="text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded font-bold">Rendah</span>
                                    ) : (
                                        <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded font-bold">Baik</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                         <tr className="bg-gray-50 font-bold">
                             <td className="px-6 py-3 text-gray-800">Total Varians Item (∑σ²)</td>
                             <td className="px-6 py-3 text-gray-800 font-mono">{itemVariances.reduce((a, b) => a + b.variance, 0).toFixed(4)}</td>
                             <td></td>
                         </tr>
                         <tr className="bg-gray-50 font-bold">
                             <td className="px-6 py-3 text-gray-800">Varians Total Skor (σ²x)</td>
                             <td className="px-6 py-3 text-gray-800 font-mono">{reliabilityData.totalScoreVariance.toFixed(4)}</td>
                             <td></td>
                         </tr>
                    </tbody>
                </table>
             </div>
        </div>
      )}

    </div>
  );
};

export default ReliabilityTest;