import React, { useState, useRef } from 'react';
import { UserPlus, Save, FileText, Upload, Plus, Trash2, X, Check, Edit2 } from 'lucide-react';
import { Question, Student, StudentAnswer, QuestionType } from '../types';
import { gradeEssayAnswer } from '../services/geminiService';
import * as XLSX from 'xlsx';

interface StudentInputProps {
  questions: Question[];
  students: Student[];
  onAddStudent: (s: Student) => void;
  onUpdateStudent: (s: Student) => void;
  onDeleteStudent: (id: string) => void;
  kkm: number;
}

const StudentInput: React.FC<StudentInputProps> = ({ 
    questions, 
    students, 
    onAddStudent,
    onUpdateStudent,
    onDeleteStudent,
    kkm 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for Modal Input
  const [modalName, setModalName] = useState('');
  const [modalAnswers, setModalAnswers] = useState<Record<string, string>>({});
  
  // State for Quick Input (Table Row)
  const [showInputRow, setShowInputRow] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickAnswers, setQuickAnswers] = useState<Record<string, string>>({});
  
  // State for Editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAnswers, setEditAnswers] = useState<Record<string, string>>({});

  const [isProcessing, setIsProcessing] = useState(false);

  // --- Handlers for Modal ---
  const handleModalAnswerChange = (questionId: string, val: string) => {
    setModalAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  const handleModalCheckboxChange = (questionId: string, option: string, checked: boolean) => {
    setModalAnswers(prev => {
        const currentVal = prev[questionId] || "";
        const currentArr = currentVal ? currentVal.split(',').map(s => s.trim()) : [];
        let newArr;
        if (checked) newArr = [...currentArr, option];
        else newArr = currentArr.filter(item => item !== option);
        return { ...prev, [questionId]: newArr.sort().join(',') };
    });
  };

  // --- Handlers for Quick Input ---
  const handleQuickAnswerChange = (questionId: string, val: string) => {
    setQuickAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  // --- Handlers for Editing ---
  const startEditing = (student: Student) => {
    setEditingId(student.id);
    setEditName(student.name);
    const answersMap: Record<string, string> = {};
    student.answers.forEach(a => {
        answersMap[a.questionId] = a.answer;
    });
    setEditAnswers(answersMap);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName('');
    setEditAnswers({});
  };

  const handleEditAnswerChange = (questionId: string, val: string) => {
    setEditAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  // --- Import Logic ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'array' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        if (data.length < 2) {
            alert("File kosong atau format salah");
            setIsProcessing(false);
            return;
        }

        // Find header row (row with 'Nama Siswa')
        let headerRowIndex = -1;
        for(let i=0; i<Math.min(data.length, 5); i++) {
            if (data[i].some((cell: any) => cell && cell.toString().toLowerCase().includes('nama siswa'))) {
                headerRowIndex = i;
                break;
            }
        }

        if (headerRowIndex === -1) {
             alert("Tidak ditemukan kolom 'Nama Siswa' pada file Excel. Gunakan Template.");
             setIsProcessing(false);
             return;
        }

        const headers = data[headerRowIndex].map((h: any) => h ? h.toString().trim() : '');
        const nameIndex = headers.findIndex((h: string) => h.toLowerCase().includes('nama siswa'));
        
        // Map "Soal X" headers to Question objects
        const questionMapping: { colIndex: number, question: Question }[] = [];
        
        questions.forEach(q => {
            const label = `Soal ${q.number}`;
            // Match "Soal 1" exactly or "Soal 1 (PG)" roughly
            const idx = headers.findIndex((h: string) => h.toLowerCase().startsWith(label.toLowerCase()));
            if (idx !== -1) {
                questionMapping.push({ colIndex: idx, question: q });
            }
        });

        let importedCount = 0;
        const maxScore = questions.reduce((acc, q) => acc + q.points, 0);

        // Iterate data rows
        for (let i = headerRowIndex + 1; i < data.length; i++) {
            const row = data[i];
            if (!row || row.length === 0) continue;

            const name = row[nameIndex];
            if (!name) continue;

            // Calculate Score & Process Answers
            let totalScore = 0;
            const processedAnswers: StudentAnswer[] = [];

            for (const qm of questionMapping) {
                const q = qm.question;
                const cellValue = row[qm.colIndex];
                const studentAns = cellValue ? cellValue.toString() : "";
                
                let isCorrect = false;
                let awardedPoints = 0;

                if (q.type === QuestionType.MULTIPLE_CHOICE) {
                    isCorrect = studentAns.trim().toUpperCase() === q.correctAnswer.trim().toUpperCase();
                    awardedPoints = isCorrect ? q.points : 0;
                } 
                else if (q.type === QuestionType.TRUE_FALSE) {
                    isCorrect = studentAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                    awardedPoints = isCorrect ? q.points : 0;
                }
                else if (q.type === QuestionType.COMPLEX_MULTIPLE_CHOICE) {
                    const normalize = (str: string) => str.split(',').map(s => s.trim().toUpperCase()).sort().join(',');
                    isCorrect = normalize(studentAns) === normalize(q.correctAnswer);
                    awardedPoints = isCorrect ? q.points : 0;
                }
                else if (q.type === QuestionType.MATCHING) {
                    const normalize = (str: string) => str.replace(/\s/g, '').toLowerCase();
                    isCorrect = normalize(studentAns) === normalize(q.correctAnswer);
                    awardedPoints = isCorrect ? q.points : 0;
                }
                else {
                    // Essay / Short Answer (Simple check for import to avoid massive API calls)
                    if (studentAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
                        isCorrect = true;
                        awardedPoints = q.points;
                    } else {
                        // For import, we default to 0 for essays if not exact match, 
                        // as AI grading 50 students x 10 essays would be too slow/expensive here.
                        // Ideally flag for manual review.
                        isCorrect = false;
                        awardedPoints = 0; 
                    }
                }

                totalScore += awardedPoints;
                processedAnswers.push({
                    questionId: q.id,
                    answer: studentAns,
                    isCorrect,
                    awardedPoints
                });
            }

            // Fill in missing answers for questions not in Excel
            questions.forEach(q => {
                if (!processedAnswers.find(pa => pa.questionId === q.id)) {
                    processedAnswers.push({
                        questionId: q.id,
                        answer: "",
                        isCorrect: false,
                        awardedPoints: 0
                    });
                }
            });

            const finalScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
            
            const newStudent: Student = {
                id: `imp-${Date.now()}-${i}`,
                name: name.toString(),
                answers: processedAnswers,
                totalScore: finalScore,
                status: finalScore >= kkm ? 'Lulus' : 'Remedial'
            };

            onAddStudent(newStudent);
            importedCount++;
        }

        alert(`Berhasil mengimpor ${importedCount} data siswa.`);
      } catch (error) {
        console.error(error);
        alert("Gagal membaca file Excel.");
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // --- Grading Logic (Shared for Manual Input) ---
  const processAndSaveStudent = async (
      name: string, 
      answersMap: Record<string, string>, 
      source: 'modal' | 'quick' | 'edit',
      existingId?: string
  ) => {
    if (!name.trim()) return;
    setIsProcessing(true);

    let totalScore = 0;
    const processedAnswers: StudentAnswer[] = [];
    const maxScore = questions.reduce((acc, q) => acc + q.points, 0);

    for (const q of questions) {
      const studentAns = answersMap[q.id] || "";
      let isCorrect = false;
      let awardedPoints = 0;

      if (q.type === QuestionType.MULTIPLE_CHOICE) {
        isCorrect = studentAns.trim().toUpperCase() === q.correctAnswer.trim().toUpperCase();
        awardedPoints = isCorrect ? q.points : 0;
      } 
      else if (q.type === QuestionType.TRUE_FALSE) {
        isCorrect = studentAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
        awardedPoints = isCorrect ? q.points : 0;
      }
      else if (q.type === QuestionType.COMPLEX_MULTIPLE_CHOICE) {
         const normalize = (str: string) => str.split(',').map(s => s.trim().toUpperCase()).sort().join(',');
         isCorrect = normalize(studentAns) === normalize(q.correctAnswer);
         awardedPoints = isCorrect ? q.points : 0;
      }
      else if (q.type === QuestionType.MATCHING) {
         const normalize = (str: string) => str.replace(/\s/g, '').toLowerCase();
         isCorrect = normalize(studentAns) === normalize(q.correctAnswer);
         awardedPoints = isCorrect ? q.points : 0;
      }
      else {
        // Essay / Short Answer
        if (studentAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
            isCorrect = true;
            awardedPoints = q.points;
        } else if (studentAns.trim() === "") {
            awardedPoints = 0;
            isCorrect = false;
        } else {
            awardedPoints = await gradeEssayAnswer(q.text, q.correctAnswer, studentAns, q.points);
            isCorrect = awardedPoints > (q.points / 2);
        }
      }

      totalScore += awardedPoints;
      processedAnswers.push({
        questionId: q.id,
        answer: studentAns,
        isCorrect,
        awardedPoints
      });
    }

    const finalScore = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const newStudent: Student = {
      id: existingId || Date.now().toString(),
      name: name,
      answers: processedAnswers,
      totalScore: finalScore,
      status: finalScore >= kkm ? 'Lulus' : 'Remedial'
    };

    if (source === 'edit') {
        onUpdateStudent(newStudent);
        setEditingId(null);
    } else if (source === 'modal') {
        onAddStudent(newStudent);
        setModalName('');
        setModalAnswers({});
        setIsModalOpen(false);
    } else {
        onAddStudent(newStudent);
        setQuickName('');
        setQuickAnswers({});
        setShowInputRow(false); // Hide row after add
    }
    
    setIsProcessing(false);
  };

  const getStudentAnswer = (student: Student, questionId: string) => {
    const ans = student.answers.find(a => a.questionId === questionId);
    return ans ? ans.answer : '-';
  };

  const handleDownloadTemplate = () => {
    const headers = ["No", "Nama Siswa", "NIS", ...questions.map(q => `Soal ${q.number}`)];
    const sampleStudents = [
        { no: "1", name: "Lilim", nis: "12345" },
        { no: "2", name: "Abdul", nis: "23456" },
        { no: "3", name: "Halim", nis: "34567" },
        { no: "4", name: "Khalisa", nis: "45678" },
        { no: "5", name: "Maulida", nis: "56789" }
    ];

    const dataRows = sampleStudents.map(student => {
        const studentAnswers = questions.map(q => {
             if (q.type === QuestionType.MULTIPLE_CHOICE) return ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)];
             if (q.type === QuestionType.TRUE_FALSE) return ['Benar', 'Salah'][Math.floor(Math.random() * 2)];
             return "Contoh Jawaban";
        });
        return [student.no, student.name, student.nis, ...studentAnswers];
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    ws['!cols'] = [{ wch: 5 }, { wch: 20 }, { wch: 10 }, ...questions.map(() => ({ wch: 10 }))];

    XLSX.utils.book_append_sheet(wb, ws, "Template Jawaban");
    XLSX.writeFile(wb, "template_jawaban_siswa.xlsx");
  };

  // --- Render Helpers ---

  // For the Quick Input Table Row
  const renderQuickInputCell = (q: Question) => {
    if (q.type === QuestionType.MULTIPLE_CHOICE) {
        return (
            <select
                value={quickAnswers[q.id] || ''}
                onChange={(e) => handleQuickAnswerChange(q.id, e.target.value)}
                className="w-full min-w-[60px] p-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            >
                <option value="">-</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
                <option value="E">E</option>
            </select>
        );
    }
    if (q.type === QuestionType.TRUE_FALSE) {
        return (
            <select
                value={quickAnswers[q.id] || ''}
                onChange={(e) => handleQuickAnswerChange(q.id, e.target.value)}
                className="w-full min-w-[80px] p-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            >
                <option value="">-</option>
                <option value="Benar">Benar</option>
                <option value="Salah">Salah</option>
            </select>
        );
    }
    // Text input for others
    return (
        <input 
            type="text"
            value={quickAnswers[q.id] || ''}
            onChange={(e) => handleQuickAnswerChange(q.id, e.target.value)}
            className="w-full min-w-[80px] p-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            placeholder="..."
        />
    );
  };

  // For the Edit Row
  const renderEditInputCell = (q: Question) => {
    if (q.type === QuestionType.MULTIPLE_CHOICE) {
        return (
            <select
                value={editAnswers[q.id] || ''}
                onChange={(e) => handleEditAnswerChange(q.id, e.target.value)}
                className="w-full min-w-[60px] p-1 border border-blue-300 bg-blue-50 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            >
                <option value="">-</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
                <option value="E">E</option>
            </select>
        );
    }
    if (q.type === QuestionType.TRUE_FALSE) {
        return (
            <select
                value={editAnswers[q.id] || ''}
                onChange={(e) => handleEditAnswerChange(q.id, e.target.value)}
                className="w-full min-w-[80px] p-1 border border-blue-300 bg-blue-50 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            >
                <option value="">-</option>
                <option value="Benar">Benar</option>
                <option value="Salah">Salah</option>
            </select>
        );
    }
    return (
        <input 
            type="text"
            value={editAnswers[q.id] || ''}
            onChange={(e) => handleEditAnswerChange(q.id, e.target.value)}
            className="w-full min-w-[80px] p-1 border border-blue-300 bg-blue-50 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
        />
    );
  };

  // For the Modal
  const renderModalInputForQuestion = (q: Question) => {
     if (q.type === QuestionType.MULTIPLE_CHOICE) {
        return (
            <select
                className="w-full p-2 border border-gray-300 rounded bg-white text-sm"
                value={modalAnswers[q.id] || ''}
                onChange={(e) => handleModalAnswerChange(q.id, e.target.value)}
            >
                <option value="">Pilih Jawaban...</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
                <option value="E">E</option>
            </select>
        );
     }
     if (q.type === QuestionType.TRUE_FALSE) {
        return (
            <select
                className="w-full p-2 border border-gray-300 rounded bg-white text-sm"
                value={modalAnswers[q.id] || ''}
                onChange={(e) => handleModalAnswerChange(q.id, e.target.value)}
            >
                <option value="">Pilih Jawaban...</option>
                <option value="Benar">Benar</option>
                <option value="Salah">Salah</option>
            </select>
        );
     }
     if (q.type === QuestionType.COMPLEX_MULTIPLE_CHOICE) {
        const options = ['A', 'B', 'C', 'D', 'E'];
        const currentSelection = (modalAnswers[q.id] || "").split(',').map(s => s.trim());
        return (
            <div className="flex flex-wrap gap-4 mt-2">
                {options.map(opt => (
                    <label key={opt} className="flex items-center space-x-2 cursor-pointer">
                        <input 
                            type="checkbox"
                            checked={currentSelection.includes(opt)}
                            onChange={(e) => handleModalCheckboxChange(q.id, opt, e.target.checked)}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
                        />
                        <span className="text-sm font-medium text-gray-700">{opt}</span>
                    </label>
                ))}
            </div>
        );
     }
     return (
        <textarea
            className="w-full p-2 border border-gray-300 rounded bg-white text-sm"
            rows={2}
            value={modalAnswers[q.id] || ''}
            onChange={(e) => handleModalAnswerChange(q.id, e.target.value)}
        />
     );
  };

  if (questions.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 p-8">
            <p className="bg-yellow-50 text-yellow-800 p-4 rounded-lg border border-yellow-200">
                ⚠️ Silakan input Kunci Jawaban terlebih dahulu di menu <strong>Input Kunci</strong>.
            </p>
        </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
        
        <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".xlsx, .xls"
        />

        {/* Header Actions */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">Input Jawaban Siswa</h2>
                    <p className="text-sm text-gray-500 mt-1">Input manual atau gunakan fitur Import Excel.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button 
                        onClick={handleDownloadTemplate}
                        className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors bg-white shadow-sm"
                    >
                        <FileText size={16} />
                        Template
                    </button>
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isProcessing}
                        className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg text-green-700 hover:bg-green-100 text-sm font-medium transition-colors"
                    >
                        {isProcessing ? <div className="w-4 h-4 border-2 border-green-700 border-t-transparent rounded-full animate-spin"></div> : <Upload size={16} />}
                        Import Excel
                    </button>
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 rounded-lg text-white hover:bg-blue-700 text-sm font-medium transition-colors shadow-md shadow-blue-200"
                    >
                        <Plus size={16} />
                        Tambah Manual
                    </button>
                </div>
            </div>

            {/* Table View */}
            <div className="border border-gray-100 rounded-lg overflow-hidden">
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left border-collapse min-w-max">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="py-4 px-4 text-sm font-bold text-gray-700 w-16 text-center sticky left-0 bg-gray-50 z-10 border-r border-gray-200">
                                    No
                                </th>
                                <th className="py-4 px-4 text-sm font-bold text-gray-700 w-64 sticky left-16 bg-gray-50 z-10 border-r border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                    Nama Siswa
                                </th>
                                {questions.map((q) => (
                                    <th key={q.id} className="py-3 px-3 text-center border-r border-gray-100 min-w-[100px]">
                                        <div className="flex flex-col items-center gap-1">
                                            <span className="text-xs font-bold text-gray-600">Soal {q.number}</span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                                q.type === QuestionType.MULTIPLE_CHOICE ? 'bg-gray-200 text-gray-600' : 
                                                q.type === QuestionType.TRUE_FALSE ? 'bg-gray-200 text-gray-600' : 'bg-gray-100 text-gray-500'
                                            }`}>
                                                {q.type === QuestionType.MULTIPLE_CHOICE ? 'PG' : 
                                                 q.type === QuestionType.TRUE_FALSE ? 'B/S' : 
                                                 q.type === QuestionType.COMPLEX_MULTIPLE_CHOICE ? 'KOMPLEK' :
                                                 q.type === QuestionType.MATCHING ? 'JODOH' : 'ESSAY'}
                                            </span>
                                        </div>
                                    </th>
                                ))}
                                <th className="py-4 px-4 text-sm font-bold text-gray-700 w-32 text-center">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            
                            {/* Rows: Existing Data */}
                            {students.map((student, index) => {
                                const isEditing = editingId === student.id;

                                return (
                                <tr key={student.id} className={`${isEditing ? 'bg-blue-50/50' : 'hover:bg-gray-50'} transition-colors`}>
                                    <td className={`py-3 px-4 text-center text-gray-500 font-medium sticky left-0 ${isEditing ? 'bg-blue-50' : 'bg-white'} border-r border-gray-100`}>
                                        {index + 1}
                                    </td>
                                    
                                    <td className={`py-3 px-4 text-gray-900 font-medium sticky left-16 ${isEditing ? 'bg-blue-50' : 'bg-white'} border-r border-gray-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]`}>
                                        {isEditing ? (
                                            <input 
                                                type="text" 
                                                className="w-full bg-white border border-blue-300 rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                            />
                                        ) : (
                                            student.name
                                        )}
                                    </td>

                                    {questions.map((q) => (
                                        <td key={q.id} className="py-3 px-3 text-center border-r border-gray-100">
                                            {isEditing ? (
                                                <div className="flex justify-center">
                                                    {renderEditInputCell(q)}
                                                </div>
                                            ) : (
                                                <div className="flex justify-center">
                                                    <span className="bg-white border border-gray-200 text-gray-700 px-3 py-1 rounded text-sm min-w-[40px]">
                                                        {getStudentAnswer(student, q.id)}
                                                    </span>
                                                </div>
                                            )}
                                        </td>
                                    ))}

                                    <td className="py-3 px-4 text-center">
                                        <div className="flex justify-center items-center gap-2">
                                            {isEditing ? (
                                                <>
                                                    <button 
                                                        onClick={() => processAndSaveStudent(editName, editAnswers, 'edit', student.id)}
                                                        className="p-1.5 text-white bg-green-500 hover:bg-green-600 rounded-lg transition-all shadow-sm"
                                                        title="Simpan"
                                                    >
                                                        <Check size={16} />
                                                    </button>
                                                    <button 
                                                        onClick={cancelEditing}
                                                        className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-lg transition-all"
                                                        title="Batal"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button 
                                                        onClick={() => startEditing(student)}
                                                        className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                                                        title="Edit"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button 
                                                        onClick={() => onDeleteStudent(student.id)}
                                                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                                        title="Hapus"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                                );
                            })}
                            
                            {/* Bottom Input Row */}
                            {showInputRow ? (
                                <tr className="bg-blue-50/30 shadow-inner">
                                    <td className="py-3 px-4 text-center font-bold text-blue-600 sticky left-0 bg-blue-50/30 border-r border-gray-100">
                                        {students.length + 1}
                                    </td>
                                    <td className="py-3 px-4 sticky left-16 bg-blue-50/30 border-r border-gray-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                        <input 
                                            type="text" 
                                            placeholder="Ketik Nama Siswa..." 
                                            className="w-full bg-white border border-gray-300 rounded px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                            value={quickName}
                                            onChange={(e) => setQuickName(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') processAndSaveStudent(quickName, quickAnswers, 'quick');
                                            }}
                                            autoFocus
                                        />
                                    </td>
                                    {questions.map((q) => (
                                        <td key={q.id} className="py-3 px-3 border-r border-gray-100 text-center">
                                            {renderQuickInputCell(q)}
                                        </td>
                                    ))}
                                    <td className="py-3 px-4 text-center">
                                        <div className="flex gap-1 justify-center">
                                            <button 
                                                onClick={() => processAndSaveStudent(quickName, quickAnswers, 'quick')}
                                                disabled={!quickName.trim() || isProcessing}
                                                className={`p-2 rounded-lg transition-all ${
                                                    quickName.trim() && !isProcessing
                                                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' 
                                                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                                }`}
                                                title="Simpan"
                                            >
                                                {isProcessing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Check size={16} />}
                                            </button>
                                            <button 
                                                onClick={() => setShowInputRow(false)}
                                                className="p-2 text-gray-500 hover:bg-gray-200 rounded-lg transition-all"
                                                title="Batal"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                <tr>
                                    <td colSpan={questions.length + 3} className="py-4 px-4 text-center">
                                        <button 
                                            onClick={() => setShowInputRow(true)}
                                            className="inline-flex items-center gap-2 px-6 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 font-semibold rounded-lg border border-dashed border-gray-300 hover:border-gray-400 transition-all w-full justify-center"
                                        >
                                            <Plus size={18} />
                                            Tambah Baris Kosong
                                        </button>
                                    </td>
                                </tr>
                            )}

                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        {/* Modal Manual Input (Legacy / Full Detail) */}
        {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <h3 className="font-bold text-lg text-gray-800">Tambah Data Manual</h3>
                        <button 
                            onClick={() => setIsModalOpen(false)}
                            className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                        >
                            <X size={20} className="text-gray-500" />
                        </button>
                    </div>
                    
                    <div className="p-6 overflow-y-auto custom-scrollbar">
                        <div className="mb-6">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Siswa</label>
                            <div className="relative">
                                <UserPlus className="absolute left-3 top-3 text-gray-400" size={18} />
                                <input 
                                    type="text" 
                                    className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition"
                                    placeholder="Masukkan nama lengkap"
                                    value={modalName}
                                    onChange={e => setModalName(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            {questions.map((q) => (
                                <div key={q.id} className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                                    <div className="flex justify-between mb-2">
                                        <span className="font-semibold text-gray-700 text-sm">
                                            Soal {q.number} ({q.type})
                                        </span>
                                        <span className="text-xs text-gray-400">{q.points} Poin</span>
                                    </div>
                                    <p className="text-gray-600 text-sm mb-3">{q.text}</p>
                                    {renderModalInputForQuestion(q)}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="p-6 border-t border-gray-100 bg-gray-50">
                        <button 
                            onClick={() => processAndSaveStudent(modalName, modalAnswers, 'modal')}
                            disabled={!modalName || isProcessing}
                            className={`w-full py-3 rounded-lg flex items-center justify-center font-bold text-white transition-all
                                ${!modalName || isProcessing 
                                    ? 'bg-gray-300 cursor-not-allowed' 
                                    : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200'}`}
                        >
                            {isProcessing ? (
                                <span className="animate-pulse">Sedang Memproses...</span>
                            ) : (
                                <>
                                    <Save className="mr-2" size={20} />
                                    Simpan Data
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default StudentInput;