export enum View {
  DASHBOARD = 'DASHBOARD',
  TUTOR = 'TUTOR',
  QUIZ = 'QUIZ',
  AR_EXPLORE = 'AR_EXPLORE',
  LEARNING_PATH = 'LEARNING_PATH',
  PROFILE = 'PROFILE',
}

export enum Subject {
  MATH = 'Math',
  SCIENCE = 'Science',
  ENGLISH = 'English',
  HISTORY = 'History',
  CS = 'Computer Science'
}

export enum Difficulty {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced'
}

export type GradeLevel = '5' | '6' | '7' | '8' | '9' | '10' | '11' | '12';

export interface Attachment {
  type: 'image' | 'pdf' | 'audio';
  mimeType: string;
  data: string; // Base64 string
  name: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  attachments?: Attachment[];
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface QuizConfig {
  subject: Subject;
  difficulty: Difficulty;
  questionCount: number;
  grade: GradeLevel;
}

export interface QuizResult {
  score: number;
  total: number;
  subject: Subject;
  date: string;
}

export interface UserPreferences {
  learningStyle: string;
  grade: GradeLevel;
  interests: string[];
  notificationsEnabled: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  preferences: UserPreferences;
  createdAt: number;
}

export interface UserStats {
  quizzesTaken: number;
  averageScore: number;
  learningStreak: number;
  recentActivity: QuizResult[];
}

export interface LearningModule {
  id: string;
  title: string;
  description: string;
  topics: string[];
  resources: { title: string; type: 'video' | 'article' | 'exercise'; url: string }[];
  status: 'not-started' | 'in-progress' | 'completed';
}

export interface LearningPath {
  id: string;
  subject: Subject;
  difficulty: Difficulty;
  modules: LearningModule[];
  assessmentSummary: string;
  learningStyle: string;
}

export interface SavedConcept {
  id: string;
  concept: string;
  subject: Subject;
  imageUrl: string;
  explanation: string;
  timestamp: number;
}
