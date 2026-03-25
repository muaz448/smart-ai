import React, { useState, useEffect } from 'react';
import { LearningPath, UserStats, Subject, Difficulty, GradeLevel } from '@/types';
import { generateLearningPath } from '@/services/geminiService';
import { db, doc, setDoc, getDocs, collection, query, where, handleFirestoreError, OperationType } from '@/firebase';
import { BookOpen, CheckCircle2, Circle, Clock, ExternalLink, Loader2, Sparkles, GraduationCap, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LearningPathExplorerProps {
  userStats: UserStats;
  userId: string;
}

export const LearningPathExplorer: React.FC<LearningPathExplorerProps> = ({ userStats, userId }) => {
  const [loading, setLoading] = useState(false);
  const [path, setPath] = useState<LearningPath | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject>(Subject.MATH);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.INTERMEDIATE);
  const [grade, setGrade] = useState<GradeLevel>('10');
  const [learningStyle, setLearningStyle] = useState<string>('Visual and Interactive');

  const learningStyles = [
    'Visual (Diagrams & Videos)',
    'Auditory (Listening & Discussion)',
    'Reading/Writing (Articles & Notes)',
    'Kinesthetic (Hands-on & Exercises)',
    'Interactive (Quizzes & Games)'
  ];

  const generatePath = async () => {
    setLoading(true);
    try {
      const newPath = await generateLearningPath(selectedSubject, difficulty, grade, userStats, learningStyle);
      setPath(newPath);
      
      // Save to Firestore
      const pathRef = doc(db, 'users', userId, 'learningPaths', newPath.id);
      await setDoc(pathRef, newPath).catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${userId}/learningPaths/${newPath.id}`));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadLatestPath = async () => {
    setLoading(true);
    try {
      const pathsRef = collection(db, 'users', userId, 'learningPaths');
      const q = query(pathsRef, where('subject', '==', selectedSubject));
      const querySnapshot = await getDocs(q).catch(e => {
        handleFirestoreError(e, OperationType.LIST, `users/${userId}/learningPaths`);
        throw e;
      });
      
      if (querySnapshot && !querySnapshot.empty) {
        // Just take the first one for now, or could sort by date if we had a timestamp
        setPath(querySnapshot.docs[0].data() as LearningPath);
      } else {
        await generatePath();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLatestPath();
  }, [selectedSubject]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="text-indigo-600" size={24} />
              Personalized Learning Path
            </h2>
            <p className="text-slate-500 text-sm">AI-generated curriculum based on your performance</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select 
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value as Subject)}
              className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {Object.values(Subject).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select 
              value={learningStyle}
              onChange={(e) => setLearningStyle(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {learningStyles.map(ls => <option key={ls} value={ls}>{ls}</option>)}
            </select>
            <button
              onClick={generatePath}
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : <Brain size={18} />}
              Regenerate Path
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 text-slate-400"
            >
              <Loader2 className="animate-spin mb-4 text-indigo-600" size={48} />
              <p className="text-lg font-medium animate-pulse">Analyzing your learning style...</p>
              <p className="text-sm">Crafting the perfect curriculum for you</p>
            </motion.div>
          ) : path ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                <h3 className="text-indigo-900 font-semibold mb-2 flex items-center gap-2">
                  <GraduationCap size={20} />
                  Assessment Summary
                </h3>
                <p className="text-indigo-800/80 text-sm leading-relaxed">
                  {path.assessmentSummary}
                </p>
              </div>

              <div className="grid gap-6">
                {path.modules.map((module, idx) => (
                  <div key={module.id} className="relative pl-8 border-l-2 border-slate-100 last:border-l-0 pb-8 last:pb-0">
                    <div className="absolute -left-[11px] top-0 w-5 h-5 rounded-full bg-white border-2 border-indigo-500 flex items-center justify-center">
                      {module.status === 'completed' ? (
                        <CheckCircle2 className="text-indigo-500" size={14} />
                      ) : module.status === 'in-progress' ? (
                        <Clock className="text-indigo-500" size={14} />
                      ) : (
                        <Circle className="text-slate-300" size={14} />
                      )}
                    </div>
                    
                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 hover:border-indigo-200 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-bold text-slate-800">{module.title}</h4>
                          <p className="text-slate-500 text-sm mt-1">{module.description}</p>
                        </div>
                        <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded ${
                          module.status === 'completed' ? 'bg-green-100 text-green-700' :
                          module.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-200 text-slate-600'
                        }`}>
                          {module.status.replace('-', ' ')}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {module.topics.map(topic => (
                          <span key={topic} className="text-[11px] bg-white border border-slate-200 text-slate-600 px-2 py-1 rounded-md">
                            {topic}
                          </span>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Recommended Resources</p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {module.resources.map((res, ridx) => (
                            <a 
                              key={ridx}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all group"
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 rounded bg-slate-50 group-hover:bg-indigo-50 transition-colors">
                                  <BookOpen size={16} className="text-slate-400 group-hover:text-indigo-500" />
                                </div>
                                <div className="text-sm">
                                  <p className="font-medium text-slate-700 group-hover:text-indigo-700">{res.title}</p>
                                  <p className="text-[10px] text-slate-400 uppercase">{res.type}</p>
                                </div>
                              </div>
                              <ExternalLink size={14} className="text-slate-300 group-hover:text-indigo-400" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="text-center py-20 text-slate-400">
              <p>No learning path generated yet.</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
