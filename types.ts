export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  SHORT_ANSWER = 'SHORT_ANSWER',
  MATCHING = 'MATCHING',
  COMPLEX_MULTIPLE_CHOICE = 'COMPLEX_MULTIPLE_CHOICE'
}

export interface Question {
  id: string;
  number: number;
  text: string;
  type: QuestionType;
  correctAnswer: string;
  points: number;
}

export interface StudentAnswer {
  questionId: string;
  answer: string;
  isCorrect?: boolean; // Calculated
  awardedPoints?: number; // Calculated
}

export interface Student {
  id: string;
  name: string;
  answers: StudentAnswer[];
  totalScore?: number;
  status?: 'Lulus' | 'Remedial';
}

export interface ClassStats {
  totalStudents: number;
  averageScore: number;
  passRate: number; // percentage
  hardestQuestionId: string | null;
}

export interface UserData {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'admin' | 'teacher';
  status: 'active' | 'pending' | 'blocked';
  lastLogin?: any;
}

export type ViewState = 'dashboard' | 'keys' | 'students' | 'results' | 'reliability' | 'users';