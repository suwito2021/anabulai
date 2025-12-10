import React, { useState, useEffect } from 'react';
import { Key, Plus, Trash2, Save, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { Question, QuestionType } from '../types';

interface KeyInputProps {
  questions: Question[];
  setQuestions: (q: Question[]) => void;
  examTitle: string;
  setExamTitle: (t: string) => void;
  kkm: number;
  setKkm: (k: number) => void;
}

interface NotificationState {
    show: boolean;
    message: string;
    subMessage: string;
    type: 'success' | 'error';
    visible: boolean; // for animation class
}

const KeyInput: React.FC<KeyInputProps> = ({ 
  questions, 
  setQuestions,
  examTitle,
  setExamTitle,
  kkm,
  setKkm
}) => {
  const [localTitle, setLocalTitle] = useState(examTitle);
  const [selectedType, setSelectedType] = useState('Pilihan Ganda');
  const [targetCount, setTargetCount] = useState<string>('');
  
  // Notification State
  const [notification, setNotification] = useState<NotificationState>({
    show: false,
    message: '',
    subMessage: '',
    type: 'success',
    visible: false
  });
  
  useEffect(() => {
    setLocalTitle(examTitle);
  }, [examTitle]);

  const showSuccessPopup = (title: string, msg: string) => {
      // 1. Show and Start Animation
      setNotification({
          show: true,
          message: title,
          subMessage: msg,
          type: 'success',
          visible: true
      });

      // 2. Schedule Hide Animation (after 5 seconds)
      setTimeout(() => {
          setNotification(prev => ({ ...prev, visible: false }));
          
          // 3. Remove from DOM after animation finishes (300ms)
          setTimeout(() => {
              setNotification(prev => ({ ...prev, show: false }));
          }, 300);
      }, 5000);
  };

  const typeOptions = [
    "Pilihan Ganda",
    "Pilihan Ganda Komplek",
    "Menjodohkan",
    "Benar/Salah",
    "Isian Singkat",
    "Essay"
  ];

  const handleGenerate = () => {
    
    let count = parseInt(targetCount) || 0;
    if (count <= 0) return;

    const newQuestions: Question[] = [];
    const startNum = questions.length + 1;

    for (let i = 0; i < count; i++) {
        let type = QuestionType.MULTIPLE_CHOICE;
        let correctAnswer = 'A';

        if (selectedType === 'Isian Singkat' || selectedType === 'Essay') {
            type = QuestionType.SHORT_ANSWER;
            correctAnswer = '';
        } else if (selectedType === 'Benar/Salah') {
             type = QuestionType.TRUE_FALSE; 
             correctAnswer = 'Benar';
        } else if (selectedType === 'Menjodohkan') {
            type = QuestionType.MATCHING;
            correctAnswer = 'A-1, B-2';
        } else if (selectedType === 'Pilihan Ganda Komplek') {
            type = QuestionType.COMPLEX_MULTIPLE_CHOICE;
            correctAnswer = 'A, B';
        }

        newQuestions.push({
            id: `q-${Date.now()}-${startNum + i}-${Math.random().toString(36).substr(2, 9)}`,
            number: startNum + i,
            text: '', // Changed from `Soal ${startNum + i}` to empty for Topic input
            type: type,
            correctAnswer: correctAnswer,
            points: 10
        });
    }

    // Append new questions to existing ones
    setQuestions([...questions, ...newQuestions]);
    setTargetCount(''); // Reset count input
    
    // Show Popup
    showSuccessPopup("Soal Berhasil Dibuat!", `Berhasil menambahkan ${count} soal bertipe ${selectedType}.`);
  };

  const handleSave = () => {
      setExamTitle(localTitle);
      // Show Popup
      showSuccessPopup("Konfigurasi Tersimpan", "Perubahan nama ujian, KKM, dan detail soal berhasil disimpan ke sistem.");
  };

  const handleDelete = (id: string) => {
    const filtered = questions.filter(q => q.id !== id);
    const renumbered = filtered.map((q, idx) => ({ ...q, number: idx + 1 }));
    setQuestions(renumbered);
  };

  const handleUpdateQuestion = (id: string, field: keyof Question, value: any) => {
    setQuestions(questions.map(q => {
      if (q.id === id) {
        if (field === 'type') {
            const newType = value as QuestionType;
            let newAnswer = q.correctAnswer;
            // Reset answer format if type changes
            if (newType === QuestionType.MULTIPLE_CHOICE) {
                 if (!['A','B','C','D','E'].includes(newAnswer)) newAnswer = 'A';
            } else if (newType === QuestionType.TRUE_FALSE) {
                 newAnswer = 'Benar';
            } else if (newType === QuestionType.MATCHING) {
                 newAnswer = 'A-1, B-2';
            } else if (newType === QuestionType.COMPLEX_MULTIPLE_CHOICE) {
                 newAnswer = 'A, B';
            } else {
                 newAnswer = '';
            }
            return { ...q, type: newType, correctAnswer: newAnswer };
        }
        return { ...q, [field]: value };
      }
      return q;
    }));
  };

  const renderAnswerInput = (q: Question) => {
    const commonClasses = "w-full p-2 bg-blue-50/50 border border-blue-200 rounded-md text-sm text-blue-700 font-bold focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none transition-all text-center";

    // If it's standard Multiple Choice
    if (q.type === QuestionType.MULTIPLE_CHOICE) {
        return (
            <select 
                value={q.correctAnswer}
                onChange={(e) => handleUpdateQuestion(q.id, 'correctAnswer', e.target.value)}
                className={commonClasses}
            >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
                <option value="E">E</option>
            </select>
        );
    } 

    // If it's True/False
    if (q.type === QuestionType.TRUE_FALSE) {
        return (
            <select 
                value={q.correctAnswer}
                onChange={(e) => handleUpdateQuestion(q.id, 'correctAnswer', e.target.value)}
                className={commonClasses}
            >
                <option value="Benar">Benar</option>
                <option value="Salah">Salah</option>
            </select>
        );
    }
    
    // For Essay, Short Answer, Matching, Complex MC -> Use Text Input
    let placeholder = "Kunci...";
    if (q.type === QuestionType.MATCHING) placeholder = "A-1, B-2";
    if (q.type === QuestionType.COMPLEX_MULTIPLE_CHOICE) placeholder = "A, B";

    return (
        <input 
            type="text" 
            value={q.correctAnswer}
            onChange={(e) => handleUpdateQuestion(q.id, 'correctAnswer', e.target.value)}
            className={commonClasses}
            placeholder={placeholder}
        />
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in relative">
      
      {/* Configuration Card (White Background) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <div className="flex items-center gap-3 mb-6">
             <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                <Key size={24} />
             </div>
             <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-800">Konfigurasi Ujian</h2>
                <div className="flex items-center gap-3">
                    <p className="text-sm text-gray-500">Atur parameter ujian dan buat template soal.</p>
                </div>
             </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-1 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Nama Ujian</label>
                <input 
                    type="text" 
                    value={localTitle}
                    onChange={(e) => setLocalTitle(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder-gray-400"
                    placeholder="Contoh: UTS Matematika"
                />
            </div>

            <div className="md:col-span-1 space-y-2">
                <label className="text-sm font-semibold text-gray-700">KKM</label>
                <input 
                    type="number" 
                    value={kkm}
                    onChange={(e) => setKkm(Number(e.target.value))}
                    className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
            </div>

            <div className="md:col-span-1 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Bentuk Soal</label>
                <select 
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                    {typeOptions.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
            </div>

            <div className="md:col-span-1 space-y-2">
                <label className="text-sm font-semibold text-gray-700">Tambahkan Soal</label>
                <div className="flex gap-2">
                    <input 
                        type="number" 
                        value={targetCount}
                        onChange={(e) => setTargetCount(e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2.5 text-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                        placeholder="Jml"
                    />
                    <button 
                        onClick={handleGenerate}
                        className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition-all shadow-md shadow-orange-100 whitespace-nowrap"
                    >
                        Buat
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* Grid Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
            <h3 className="font-bold text-gray-800 text-lg">Input Jawaban & Pemetaan Topik ({questions.length} Soal)</h3>
            
            <div className="flex gap-2">
                <button 
                        onClick={() => {
                            const newQ = {
                                id: Date.now().toString(),
                                number: questions.length + 1,
                                text: '', // Empty for Topic Input
                                type: QuestionType.MULTIPLE_CHOICE,
                                correctAnswer: 'A',
                                points: 10
                            };
                            setQuestions([...questions, newQ]);
                        }}
                        className="flex items-center gap-2 text-green-600 hover:text-green-700 font-medium text-sm bg-green-50 hover:bg-green-100 px-4 py-2 rounded-lg border border-green-200 transition-colors"
                    >
                        <Plus size={16} />
                        Manual Tambah
                </button>
                <button 
                    onClick={handleSave}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-bold text-sm rounded-lg transition-all"
                >
                    <Save size={16} />
                    Simpan
                </button>
            </div>
        </div>

        {questions.length === 0 ? (
             <div className="bg-white rounded-xl border border-dashed border-gray-200 p-12 text-center">
                <div className="flex flex-col items-center justify-center text-gray-400">
                    <div className="bg-gray-50 p-4 rounded-full mb-3">
                        <AlertCircle size={24} className="text-gray-400" />
                    </div>
                    <p className="font-medium text-gray-500">Belum ada soal.</p>
                    <p className="text-sm mt-1 text-gray-400">Gunakan konfigurasi di atas untuk membuat soal.</p>
                </div>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {questions.map((q) => (
                    <div key={q.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm relative group hover:shadow-md transition-all">
                        {/* Delete Button (hover or always visible) */}
                        <button 
                            onClick={() => handleDelete(q.id)}
                            className="absolute -top-2 -right-2 bg-white text-gray-400 hover:text-red-500 hover:bg-red-50 border border-gray-200 rounded-full p-1.5 shadow-sm opacity-0 group-hover:opacity-100 transition-all z-10"
                            title="Hapus Soal"
                        >
                            <Trash2 size={14} />
                        </button>

                        <div className="flex gap-3 items-start mb-3">
                            <div className="bg-gray-100 text-gray-600 font-bold text-sm px-3 py-2 rounded-l-lg rounded-r-sm min-w-[3.5rem] text-center flex items-center justify-center">
                                No. {q.number}
                            </div>
                            <div className="flex-1">
                                {renderAnswerInput(q)}
                            </div>
                        </div>

                        <div className="w-full">
                            <input 
                                type="text"
                                value={q.text}
                                onChange={(e) => handleUpdateQuestion(q.id, 'text', e.target.value)}
                                className="w-full text-sm p-2.5 border border-gray-200 rounded-lg text-gray-600 placeholder-gray-400 focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none transition-all"
                                placeholder="Masukkan Topik / Materi"
                            />
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>

      {/* COOL SUCCESS NOTIFICATION POPUP */}
      {notification.show && (
          <div className={`fixed bottom-8 right-8 z-50 transition-all duration-500 transform ${notification.visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
              <div className="bg-white/90 backdrop-blur-md px-6 py-5 rounded-xl shadow-2xl border-l-4 border-green-500 flex items-center gap-4 min-w-[320px] ring-1 ring-gray-100/50">
                  <div className="bg-gradient-to-br from-green-400 to-green-600 p-2.5 rounded-full text-white shadow-lg shadow-green-500/30">
                      <CheckCircle2 size={24} />
                  </div>
                  <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold text-gray-900 text-sm">{notification.message}</h4>
                        <Sparkles size={14} className="text-yellow-500 animate-pulse" />
                      </div>
                      <p className="text-xs text-gray-500 leading-tight">{notification.subMessage}</p>
                  </div>
                  {/* Progress Line */}
                  <div className="absolute bottom-0 left-0 h-1 bg-green-500 w-full animate-[width_5s_linear_reverse_forwards] origin-left rounded-b-xl opacity-30"></div>
              </div>
          </div>
      )}

    </div>
  );
};

export default KeyInput;