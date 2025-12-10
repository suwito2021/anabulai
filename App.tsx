
import React, { useState, useMemo, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import KeyInput from './components/KeyInput';
import StudentInput from './components/StudentInput';
import Results from './components/Results';
import ReliabilityTest from './components/ReliabilityTest';
import UserManagement from './components/UserManagement';
import Login from './components/Login';
import { ViewState, Question, Student, ClassStats, QuestionType } from './types';
import { auth, logout, db } from './firebase'; // Import db
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'; 
import { LogOut, XCircle, Clock, CheckCircle2 } from 'lucide-react';

// --- KONFIGURASI ADMIN ---
// Email ini akan selalu bisa masuk (Bypassing database check)
const SUPER_ADMINS = [
  "admin@sekolah.sch.id",
  // Masukkan email anda disini
];

const App: React.FC = () => {
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accessStatus, setAccessStatus] = useState<'allowed' | 'pending' | 'denied'>('denied');
  const [isAdmin, setIsAdmin] = useState(false);

  // App State
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [examTitle, setExamTitle] = useState('Try Out Biologi');
  const [kkm, setKkm] = useState(70);

  // Check Auth Status on Mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser && currentUser.email) {
        let isSuperAdmin = SUPER_ADMINS.includes(currentUser.email);
        
        // 1. Cek apakah Super Admin (Hardcoded)
        if (isSuperAdmin) {
            setAccessStatus('allowed');
            setIsAdmin(true);
            setAuthLoading(false);
            return;
        }

        // 2. Cek Database Firestore
        try {
            const userRef = doc(db, "users", currentUser.uid);
            const userSnap = await getDoc(userRef);

            if (userSnap.exists()) {
                // User lama: Cek statusnya
                const userData = userSnap.data();
                if (userData.status === 'active') {
                    setAccessStatus('allowed');
                    // Check if role is admin in DB
                    if (userData.role === 'admin') setIsAdmin(true);
                } else if (userData.status === 'pending') {
                    setAccessStatus('pending');
                } else {
                    setAccessStatus('denied');
                }
            } else {
                // User baru: Register otomatis sebagai 'pending'
                await setDoc(userRef, {
                    email: currentUser.email,
                    displayName: currentUser.displayName,
                    photoURL: currentUser.photoURL,
                    role: 'teacher',
                    status: 'pending', // Default status menunggu persetujuan
                    createdAt: serverTimestamp(),
                    lastLogin: serverTimestamp()
                });
                setAccessStatus('pending');
            }
        } catch (error) {
            console.error("Error fetching user data:", error);
            // Fallback jika database belum disetup / error koneksi
            // Untuk user pertama kali, kita bisa izinkan pending agar tidak stuck jika rules belum diset
            setAccessStatus('denied');
        }
      } else {
        setAccessStatus('denied');
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await logout();
    setUser(null);
  };

  // Derived Stats
  const stats: ClassStats = useMemo(() => {
    const totalStudents = students.length;
    if (totalStudents === 0) {
      return { totalStudents: 0, averageScore: 0, passRate: 0, hardestQuestionId: null };
    }

    const totalScore = students.reduce((acc, s) => acc + (s.totalScore || 0), 0);
    const passed = students.filter(s => s.status === 'Lulus').length;
    
    // Find hardest question (most wrong answers)
    const questionFailCounts: Record<string, number> = {};
    students.forEach(s => {
        s.answers.forEach(a => {
            if (!a.isCorrect) {
                questionFailCounts[a.questionId] = (questionFailCounts[a.questionId] || 0) + 1;
            }
        });
    });

    let hardestQId: string | null = null;
    let maxFails = -1;
    
    Object.entries(questionFailCounts).forEach(([qid, count]) => {
        if (count > maxFails) {
            maxFails = count;
            hardestQId = qid;
        }
    });

    return {
      totalStudents,
      averageScore: totalScore / totalStudents,
      passRate: (passed / totalStudents) * 100,
      hardestQuestionId: hardestQId
    };
  }, [students]);

  const addStudent = (s: Student) => {
    setStudents(prev => [s, ...prev]);
  };

  const updateStudent = (updatedStudent: Student) => {
    setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));
  };

  const deleteStudent = (id: string) => {
      setStudents(prev => prev.filter(s => s.id !== id));
  };

  const loadDemoData = () => {
    // 1. Define Questions (10 questions, 100 points max)
    const demoQuestions: Question[] = [
        { id: 'q1', number: 1, text: 'Sel', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'A', points: 10 },
        { id: 'q2', number: 2, text: 'Jaringan', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'B', points: 10 },
        { id: 'q3', number: 3, text: 'Sistem Gerak', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'C', points: 10 },
        { id: 'q4', number: 4, text: 'Sistem Peredaran Darah', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'D', points: 10 },
        { id: 'q5', number: 5, text: 'Sistem Pencernaan', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'E', points: 10 },
        { id: 'q6', number: 6, text: 'Sistem Pernapasan', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'A', points: 10 },
        { id: 'q7', number: 7, text: 'Sistem Ekskresi', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'C', points: 10 },
        { id: 'q8', number: 8, text: 'Sistem Koordinasi', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'B', points: 10 },
        { id: 'q9', number: 9, text: 'Sistem Reproduksi', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'D', points: 10 },
        { id: 'q10', number: 10, text: 'Ekosistem', type: QuestionType.MULTIPLE_CHOICE, correctAnswer: 'A', points: 10 },
    ];
    setQuestions(demoQuestions);
    setExamTitle("Try Out Biologi");
    setKkm(70);

    // 2. Define 7 Students
    const names = [
        "Andi Saputra", "Budi Santoso", "Citra Kirana", "Dewi Persik", "Eko Patrio", "Fajar Sadboy", "Gita Gutawa"
    ];

    const maxPoints = demoQuestions.reduce((sum, q) => sum + q.points, 0);

    const demoStudents: Student[] = names.map((name, i) => {
        let probability = 0.7;
        if (i < 3) probability = 0.95; 
        else if (i < 5) probability = 0.8; 
        else probability = 0.3; 

        let currentPoints = 0;
        const studentAnswers = demoQuestions.map(q => {
            const isCorrect = Math.random() < probability;
            let answer = q.correctAnswer;
            if (!isCorrect) {
                const opts = ['A','B','C','D','E'].filter(o => o !== q.correctAnswer);
                answer = opts[Math.floor(Math.random() * opts.length)];
            }
            const points = isCorrect ? q.points : 0;
            currentPoints += points;
            return {
                questionId: q.id,
                answer: answer,
                isCorrect: isCorrect,
                awardedPoints: points
            };
        });

        const finalScore = maxPoints > 0 ? (currentPoints / maxPoints) * 100 : 0;

        return {
            id: `std-${i+1}`,
            name: name,
            answers: studentAnswers,
            totalScore: finalScore,
            status: finalScore >= 70 ? 'Lulus' : 'Remedial'
        };
    });

    setStudents(demoStudents);
  };

  // --- RENDER LOGIC FOR AUTH ---

  if (authLoading) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
        </div>
    );
  }

  // 1. Not Logged In -> Show Login Page
  if (!user) {
    return <Login onLoginSuccess={(u) => setUser(u)} />;
  }

  // 2. Logged In but Pending -> Show Waiting Screen
  if (accessStatus === 'pending') {
      return (
          <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
              <div className="bg-white p-8 rounded-xl shadow-lg max-w-md text-center border border-gray-100">
                  <div className="bg-yellow-100 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 animate-pulse">
                      <Clock size={32} className="text-yellow-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">Pendaftaran Berhasil</h2>
                  <p className="text-gray-600 mb-6 text-sm">
                      Halo <strong>{user.displayName}</strong>, akun Anda telah terdaftar dan sedang dalam status <strong>Menunggu Persetujuan</strong>. 
                      Silakan hubungi Administrator untuk mengaktifkan akun Anda.
                  </p>
                  <button 
                    onClick={handleLogout}
                    className="text-gray-500 hover:text-gray-800 text-sm underline"
                  >
                    Keluar / Gunakan Akun Lain
                  </button>
              </div>
          </div>
      );
  }

  // 3. Logged In but Denied (Rare case, mostly connection error) -> Show Access Denied
  if (accessStatus === 'denied') {
      return (
          <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
              <div className="bg-white p-8 rounded-xl shadow-lg max-w-md text-center">
                  <div className="bg-red-100 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                      <XCircle size={32} className="text-red-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">Akses Ditolak</h2>
                  <p className="text-gray-600 mb-6">
                      Mohon maaf, terjadi kesalahan saat memverifikasi status akun <strong>{user.email}</strong>. 
                      Pastikan Anda terhubung ke internet.
                  </p>
                  <button 
                    onClick={handleLogout}
                    className="bg-gray-800 text-white px-6 py-2 rounded-lg hover:bg-gray-900 transition-colors"
                  >
                    Keluar
                  </button>
              </div>
          </div>
      );
  }

  // 4. Logged In & Allowed -> Show App
  return (
    <div className="flex bg-[#f8fafc] min-h-screen font-sans">
      <Sidebar 
        currentView={currentView} 
        onChangeView={setCurrentView} 
        isOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isAdmin={isAdmin}
      />
      
      <main className={`w-full transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
        {/* Header */}
        <header className="bg-white border-b border-gray-100 px-8 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
            <div className="flex items-center gap-4">
                 <h2 className="text-xl font-bold text-gray-800">
                    {currentView === 'keys' ? 'Konfigurasi' : 
                     currentView === 'students' ? 'Input Data Siswa' :
                     currentView === 'results' ? 'Hasil & Analisis' : 
                     currentView === 'reliability' ? 'Uji Reliabilitas' :
                     currentView === 'users' ? 'Manajemen Pengguna' : 'Dashboard Overview'}
                </h2>
            </div>
            
            <div className="flex items-center space-x-4">
                <div className="text-right hidden md:block">
                    <p className="text-sm font-bold text-gray-900">{user.displayName || "Pengguna"}</p>
                    <p className="text-xs text-gray-500">{user.email} {isAdmin && '(Admin)'}</p>
                </div>
                {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full border-2 border-white shadow-sm" />
                ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold border-2 border-white shadow-sm">
                        {user.displayName ? user.displayName.charAt(0) : "U"}
                    </div>
                )}
                
                <button 
                    onClick={handleLogout}
                    className="ml-2 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Keluar"
                >
                    <LogOut size={20} />
                </button>
            </div>
        </header>

        {/* Dynamic Content */}
        <div className="min-h-[calc(100vh-80px)]">
            {currentView === 'dashboard' && (
                <Dashboard 
                    stats={stats} 
                    students={students} 
                    questions={questions}
                    examTitle={examTitle}
                    kkm={kkm}
                    onLoadDemo={loadDemoData}
                    onNavigate={setCurrentView}
                />
            )}
            {currentView === 'keys' && (
                <KeyInput 
                  questions={questions} 
                  setQuestions={setQuestions} 
                  examTitle={examTitle}
                  setExamTitle={setExamTitle}
                  kkm={kkm}
                  setKkm={setKkm}
                />
            )}
            {currentView === 'students' && (
                <StudentInput 
                  questions={questions} 
                  students={students}
                  onAddStudent={addStudent} 
                  onUpdateStudent={updateStudent}
                  onDeleteStudent={deleteStudent}
                  kkm={kkm} 
                />
            )}
            {currentView === 'results' && (
                <Results 
                  students={students} 
                  questions={questions}
                  kkm={kkm}
                  onDeleteStudent={deleteStudent} 
                />
            )}
            {currentView === 'reliability' && (
                <ReliabilityTest 
                  students={students}
                  questions={questions}
                />
            )}
             {/* Only Render if Admin */}
            {currentView === 'users' && isAdmin && (
                <UserManagement />
            )}
        </div>
      </main>
    </div>
  );
};

export default App;