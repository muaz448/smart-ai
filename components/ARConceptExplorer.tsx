import React, { useState, useEffect } from 'react';
import { generateConceptVisual } from '../services/geminiService';
import { Button } from './Button';
import { Box, Sparkles, RefreshCw, Layers, BookOpen, Bookmark, Trash2, History, Check } from 'lucide-react';
import { Subject, SavedConcept } from '../types';
import { auth, db, collection, addDoc, onSnapshot, query, orderBy, deleteDoc, doc, handleFirestoreError, OperationType } from '../firebase';

export const ARConceptExplorer: React.FC = () => {
  const [concept, setConcept] = useState('');
  const [subject, setSubject] = useState<Subject>(Subject.SCIENCE);
  const [imageResult, setImageResult] = useState<{ imageUrl: string; explanation: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [savedConcepts, setSavedConcepts] = useState<SavedConcept[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'savedConcepts'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const concepts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as SavedConcept[];
      setSavedConcepts(concepts);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}/savedConcepts`);
    });

    return () => unsubscribe();
  }, []);

  const handleExplore = async () => {
    if (!concept.trim()) return;
    setIsLoading(true);
    setImageResult(null);
    setSaveSuccess(false);

    try {
      const result = await generateConceptVisual(concept, subject);
      setImageResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!imageResult || !auth.currentUser || isSaving) return;
    setIsSaving(true);

    try {
      const newSaved: Omit<SavedConcept, 'id'> = {
        concept,
        subject,
        imageUrl: imageResult.imageUrl,
        explanation: imageResult.explanation,
        timestamp: Date.now()
      };

      await addDoc(collection(db, 'users', auth.currentUser.uid, 'savedConcepts'), newSaved);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${auth.currentUser.uid}/savedConcepts`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSaved = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'savedConcepts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${auth.currentUser.uid}/savedConcepts/${id}`);
    }
  };

  const loadSaved = (saved: SavedConcept) => {
    setConcept(saved.concept);
    setSubject(saved.subject);
    setImageResult({
      imageUrl: saved.imageUrl,
      explanation: saved.explanation
    });
    setSaveSuccess(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[500px] lg:h-[calc(100vh-140px)]">
      {/* Sidebar Controls */}
      <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-full flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 mb-6 text-indigo-600">
          <Box className="w-6 h-6" />
          <h2 className="text-xl font-bold text-slate-900">Visual Explorer</h2>
        </div>
        
        <div className="overflow-y-auto flex-1 pr-2 -mr-2 space-y-6">
          <div>
            <p className="text-slate-600 text-sm mb-4">
              Enter a complex concept to generate an interactive visual breakdown.
            </p>

            <div className="space-y-4">
               <div>
                 <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Subject Area</label>
                 <div className="relative">
                   <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                   <select
                     value={subject}
                     onChange={(e) => setSubject(e.target.value as Subject)}
                     className="w-full border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 pl-10 text-sm appearance-none bg-white"
                   >
                     {Object.values(Subject).map(s => (
                       <option key={s} value={s}>{s}</option>
                     ))}
                   </select>
                 </div>
               </div>

               <div>
                 <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Concept Name</label>
                 <input
                   type="text"
                   value={concept}
                   onChange={(e) => setConcept(e.target.value)}
                   placeholder="e.g. DNA Structure"
                   className="w-full border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 p-2.5 text-sm"
                   onKeyDown={(e) => e.key === 'Enter' && handleExplore()}
                 />
               </div>
               <Button onClick={handleExplore} isLoading={isLoading} className="w-full">
                 <Sparkles className="w-4 h-4 mr-2" />
                 Generate Visual
               </Button>
            </div>
          </div>

          {/* Saved Concepts Section */}
          {savedConcepts.length > 0 && (
            <div className="pt-6 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <History className="w-4 h-4 text-slate-400" /> Saved Explorations
              </h4>
              <div className="space-y-2">
                {savedConcepts.map((saved) => (
                  <div 
                    key={saved.id}
                    onClick={() => loadSaved(saved)}
                    className="group flex items-center justify-between p-2 rounded-lg border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 cursor-pointer transition-all"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-slate-700 truncate">{saved.concept}</span>
                      <span className="text-[10px] text-slate-400 uppercase">{saved.subject}</span>
                    </div>
                    <button 
                      onClick={(e) => handleDeleteSaved(e, saved.id)}
                      className="p-1.5 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100">
            <h4 className="text-sm font-semibold text-indigo-900 mb-2 flex items-center gap-2">
              <Layers className="w-4 h-4" /> Suggested Topics
            </h4>
            <div className="flex flex-wrap gap-2">
              {['Volcano Eruption', 'Photosynthesis', 'Geometry Cube', 'Atom Structure'].map(topic => (
                <button 
                  key={topic}
                  onClick={() => setConcept(topic)}
                  className="text-xs bg-white text-indigo-600 px-2 py-1 rounded border border-indigo-200 hover:bg-indigo-600 hover:text-white transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Visual Area */}
      <div className="lg:col-span-2 bg-slate-900 rounded-xl shadow-lg border border-slate-800 overflow-hidden relative flex flex-col">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10 bg-slate-900/80 backdrop-blur-sm">
            <RefreshCw className="w-10 h-10 animate-spin text-indigo-400 mb-4" />
            <p className="font-medium">Constructing Visual Model...</p>
          </div>
        ) : !imageResult ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
            <Box className="w-16 h-16 mb-4 opacity-20" />
            <p>Ready to explore. Enter a concept on the left.</p>
          </div>
        ) : (
          <>
            {/* "AR" Viewport */}
            <div className="flex-1 relative bg-black flex items-center justify-center">
              <img 
                src={imageResult.imageUrl} 
                alt={concept} 
                className="max-h-full max-w-full object-contain"
              />
              <div className="absolute top-4 right-4 flex gap-2">
                <button 
                  onClick={handleSave}
                  disabled={isSaving || saveSuccess}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    saveSuccess 
                      ? 'bg-emerald-500 border-emerald-400 text-white' 
                      : 'bg-black/60 backdrop-blur text-white border-white/20 hover:bg-black/80'
                  }`}
                >
                  {saveSuccess ? (
                    <><Check size={14} /> Saved</>
                  ) : (
                    <><Bookmark size={14} /> {isSaving ? 'Saving...' : 'Save Concept'}</>
                  )}
                </button>
                <div className="bg-black/60 backdrop-blur text-white text-xs px-3 py-1.5 rounded-full border border-white/20">
                  AI Generated Visualization
                </div>
              </div>
            </div>
            
            {/* Explanation Overlay */}
            <div className="bg-slate-800 p-6 border-t border-slate-700">
              <h3 className="text-lg font-bold text-white mb-2">{concept}</h3>
              <p className="text-slate-300 text-sm leading-relaxed">
                {imageResult.explanation}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
