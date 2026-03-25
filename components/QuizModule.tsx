import React, { useState, useRef } from 'react';
import { Subject, Difficulty, QuizQuestion, QuizResult, GradeLevel, Attachment } from '../types';
import { generateQuizQuestions } from '../services/geminiService';
import { Button } from './Button';
import { CheckCircle, XCircle, AlertCircle, Upload, Link as LinkIcon, FileText } from 'lucide-react';

interface QuizModuleProps {
  onComplete: (result: QuizResult) => void;
}

export const QuizModule: React.FC<QuizModuleProps> = ({ onComplete }) => {
  const [step, setStep] = useState<'config' | 'loading' | 'active' | 'results'>('config');
  
  // Config State
  const [mode, setMode] = useState<'standard' | 'custom'>('standard');
  const [subject, setSubject] = useState<Subject>(Subject.MATH);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.BEGINNER);
  const [grade, setGrade] = useState<GradeLevel>('10');
  const [qCount, setQCount] = useState(5);
  
  // Custom Content State
  const [customText, setCustomText] = useState('');
  const [customFile, setCustomFile] = useState<Attachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Quiz State
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);

  // Result State
  const [score, setScore] = useState(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      setCustomFile({
        type: file.type.includes('image') ? 'image' : 'pdf',
        mimeType: file.type,
        data: base64Data,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  const startQuiz = async () => {
    setStep('loading');
    try {
      const context = mode === 'custom' ? {
        text: customText,
        attachments: customFile ? [customFile] : undefined
      } : undefined;

      const qs = await generateQuizQuestions(subject, difficulty, qCount, grade, context);
      
      if (qs && qs.length > 0) {
        setQuestions(qs);
        setSelectedAnswers(new Array(qs.length).fill(-1));
        setCurrentIndex(0);
        setScore(0);
        setStep('active');
      } else {
        alert("Could not generate quiz. Please try again with different settings or clearer content.");
        setStep('config');
      }
    } catch (e) {
      console.error(e);
      setStep('config');
    }
  };

  const handleAnswerSelect = (optionIndex: number) => {
    if (selectedAnswers[currentIndex] !== -1) return; // Prevent changing answer
    
    const newAnswers = [...selectedAnswers];
    newAnswers[currentIndex] = optionIndex;
    setSelectedAnswers(newAnswers);
    setShowExplanation(true);

    if (optionIndex === questions[currentIndex].correctAnswerIndex) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    setShowExplanation(false);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    setStep('results');
    onComplete({
      score,
      total: questions.length,
      subject,
      date: new Date().toLocaleDateString()
    });
  };

  const resetQuiz = () => {
    setStep('config');
    setQuestions([]);
    setScore(0);
    setCustomFile(null);
    setCustomText('');
  };

  if (step === 'config') {
    return (
      <div className="max-w-xl mx-auto bg-white p-5 md:p-8 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-6">Create a Practice Test</h2>
        
        {/* Mode Tabs */}
        <div className="flex p-1 bg-slate-100 rounded-lg mb-6">
          <button 
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === 'standard' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            onClick={() => setMode('standard')}
          >
            Standard Quiz
          </button>
          <button 
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === 'custom' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            onClick={() => setMode('custom')}
          >
            Upload Topic/File
          </button>
        </div>

        <div className="space-y-6">
          
          {mode === 'standard' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Subject</label>
              <div className="grid grid-cols-2 gap-3">
                {Object.values(Subject).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSubject(s)}
                    className={`p-3 rounded-lg text-sm font-medium transition-all ${
                      subject === s 
                        ? 'bg-indigo-600 text-white ring-2 ring-indigo-600 ring-offset-2' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'custom' && (
             <div className="space-y-4">
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-2">Paste Text or YouTube Link</label>
                 <textarea
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Paste article text, notes, or a YouTube URL..."
                    className="w-full border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-3 text-sm h-24"
                 />
               </div>
               
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-2">Or Upload Material (PDF/Image)</label>
                 <input 
                   type="file" 
                   ref={fileInputRef} 
                   onChange={handleFileChange}
                   accept="application/pdf,image/*" 
                   className="hidden" 
                 />
                 <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 cursor-pointer hover:bg-slate-50 hover:border-indigo-400 transition-colors"
                 >
                   {customFile ? (
                     <div className="flex items-center gap-2 text-indigo-600 font-medium">
                       <FileText size={20} />
                       {customFile.name}
                     </div>
                   ) : (
                     <>
                        <Upload size={24} className="mb-2" />
                        <span className="text-sm">Click to upload PDF or Image</span>
                     </>
                   )}
                 </div>
               </div>
             </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Grade Level</label>
              <select 
                value={grade} 
                onChange={(e) => setGrade(e.target.value as GradeLevel)}
                className="w-full border-slate-300 rounded-lg text-sm p-2.5"
              >
                {['5','6','7','8','9','10','11','12'].map(g => (
                  <option key={g} value={g}>Grade {g}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Difficulty</label>
              <select 
                value={difficulty} 
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full border-slate-300 rounded-lg text-sm p-2.5"
              >
                {Object.values(Difficulty).map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
             <label className="block text-sm font-medium text-slate-700 mb-2">Number of Questions: {qCount}</label>
             <input 
               type="range" 
               min="3" 
               max="15" 
               value={qCount} 
               onChange={(e) => setQCount(parseInt(e.target.value))}
               className="w-full accent-indigo-600"
             />
          </div>

          <Button onClick={startQuiz} className="w-full py-3 text-lg">
            {mode === 'custom' ? 'Generate Test from Material' : 'Start Practice Quiz'}
          </Button>
        </div>
      </div>
    );
  }

  if (step === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
        <p className="text-slate-600 animate-pulse">
          {mode === 'custom' ? 'Analyzing your material and generating test...' : 'Generating tailored questions...'}
        </p>
      </div>
    );
  }

  if (step === 'active') {
    const question = questions[currentIndex];
    const hasAnswered = selectedAnswers[currentIndex] !== -1;
    const isCorrect = hasAnswered && selectedAnswers[currentIndex] === question.correctAnswerIndex;

    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200">
        <div className="bg-slate-50 px-4 md:px-6 py-3 md:py-4 border-b border-slate-100 flex justify-between items-center">
          <span className="text-[10px] md:text-sm font-semibold text-slate-500 uppercase tracking-wider">
            {mode === 'custom' ? 'Custom Test' : subject} &bull; Grade {grade}
          </span>
          <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm md:text-base">
            <span>{currentIndex + 1} / {questions.length}</span>
          </div>
        </div>

        <div className="p-5 md:p-8">
          <h3 className="text-lg md:text-xl font-medium text-slate-900 mb-6 leading-relaxed">
            {question.question}
          </h3>

          <div className="space-y-3">
            {question.options.map((option, idx) => {
              let btnClass = "w-full text-left p-4 rounded-lg border-2 transition-all ";
              
              if (hasAnswered) {
                if (idx === question.correctAnswerIndex) {
                   btnClass += "border-emerald-500 bg-emerald-50 text-emerald-700";
                } else if (idx === selectedAnswers[currentIndex]) {
                   btnClass += "border-red-500 bg-red-50 text-red-700";
                } else {
                   btnClass += "border-slate-100 text-slate-400 opacity-50";
                }
              } else {
                btnClass += "border-slate-100 hover:border-indigo-200 hover:bg-slate-50 text-slate-700";
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleAnswerSelect(idx)}
                  disabled={hasAnswered}
                  className={btnClass}
                >
                  <div className="flex items-center justify-between">
                    <span>{option}</span>
                    {hasAnswered && idx === question.correctAnswerIndex && <CheckCircle className="w-5 h-5 text-emerald-500" />}
                    {hasAnswered && idx === selectedAnswers[currentIndex] && idx !== question.correctAnswerIndex && <XCircle className="w-5 h-5 text-red-500" />}
                  </div>
                </button>
              );
            })}
          </div>

          {showExplanation && (
            <div className={`mt-6 p-4 rounded-lg flex items-start gap-3 ${isCorrect ? 'bg-emerald-50' : 'bg-indigo-50'}`}>
              <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isCorrect ? 'text-emerald-600' : 'text-indigo-600'}`} />
              <div>
                <p className={`font-semibold mb-1 ${isCorrect ? 'text-emerald-800' : 'text-indigo-800'}`}>
                  {isCorrect ? 'Correct!' : 'Explanation'}
                </p>
                <p className="text-slate-700 text-sm leading-relaxed">{question.explanation}</p>
              </div>
            </div>
          )}

          <div className="mt-8 flex justify-end">
            <Button 
              onClick={handleNext} 
              disabled={!hasAnswered}
              variant={hasAnswered ? 'primary' : 'secondary'}
              className="px-8"
            >
              {currentIndex === questions.length - 1 ? 'Finish Test' : 'Next Question'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Results View
  const percentage = Math.round((score / questions.length) * 100);
  return (
    <div className="max-w-lg mx-auto bg-white p-8 rounded-xl shadow-lg border border-slate-200 text-center">
      <div className="mb-6 inline-flex p-4 rounded-full bg-indigo-50">
        <div className={`text-4xl font-bold ${percentage >= 70 ? 'text-emerald-600' : 'text-indigo-600'}`}>
          {percentage}%
        </div>
      </div>
      
      <h2 className="text-2xl font-bold text-slate-900 mb-2">
        {percentage >= 80 ? 'Excellent Job!' : percentage >= 60 ? 'Good Effort!' : 'Keep Practicing!'}
      </h2>
      <p className="text-slate-600 mb-8">
        You scored {score} out of {questions.length} on this Grade {grade} {mode === 'custom' ? 'custom' : subject} test.
      </p>

      <div className="grid grid-cols-2 gap-4 mb-8">
         <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-500 uppercase">Correct</p>
            <p className="text-xl font-bold text-emerald-600">{score}</p>
         </div>
         <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-500 uppercase">Incorrect</p>
            <p className="text-xl font-bold text-red-500">{questions.length - score}</p>
         </div>
      </div>

      <div className="flex gap-3 justify-center">
        <Button onClick={resetQuiz} variant="outline">Try Another</Button>
        <Button onClick={() => setStep('config')}>New Topic</Button>
      </div>
    </div>
  );
};