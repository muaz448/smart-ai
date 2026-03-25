import React, { useState, useRef, useEffect } from 'react';
import { Message, Subject, Attachment } from '../types';
import { sendChatMessage } from '../services/geminiService';
import { Send, User, Bot, Loader2, Mic, Paperclip, X, FileText, Image as ImageIcon, Volume2 } from 'lucide-react';
import { Button } from './Button';

export const TutorChat: React.FC = () => {
  const [subject, setSubject] = useState<Subject>(Subject.MATH);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'model',
      text: `Hello! I'm your personal AI Tutor. You can upload images, PDFs, or use your voice to ask me questions. I'll help you analyze materials and check your understanding.`,
      timestamp: Date.now()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle File Upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      
      const newAttachment: Attachment = {
        type: file.type.includes('image') ? 'image' : 'pdf',
        mimeType: file.type,
        data: base64Data,
        name: file.name
      };
      setAttachments(prev => [...prev, newAttachment]);
    };
    reader.readAsDataURL(file);
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Handle Voice Recording
  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        const chunks: BlobPart[] = [];

        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/webm' }); // Chrome uses webm
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64String = reader.result as string;
            const base64Data = base64String.split(',')[1];
            
            const newAttachment: Attachment = {
              type: 'audio',
              mimeType: 'audio/webm',
              data: base64Data,
              name: 'Voice Message'
            };
            // Automatically send audio message
            handleSend(undefined, [newAttachment]);
          };
          reader.readAsDataURL(blob);
          
          // Stop all tracks
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Error accessing microphone:", err);
        alert("Could not access microphone.");
      }
    }
  };

  // Text to Speech
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (overrideInput?: string, overrideAttachments?: Attachment[]) => {
    const textToSend = overrideInput !== undefined ? overrideInput : input;
    const attsToSend = overrideAttachments !== undefined ? overrideAttachments : attachments;

    if ((!textToSend.trim() && attsToSend.length === 0) || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend || (attsToSend[0]?.type === 'audio' ? '🎤 Audio Message' : 'Attached File'),
      timestamp: Date.now(),
      attachments: attsToSend
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setAttachments([]);
    setIsLoading(true);

    try {
      // Pass full history including new message to the service
      const responseText = await sendChatMessage([...messages, userMsg], textToSend, subject, attsToSend);
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };
      
      setMessages(prev => [...prev, aiMsg]);
      // Optional: Auto-speak response if it was a voice interaction
      if (attsToSend.some(a => a.type === 'audio')) {
        speakText(responseText);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] md:h-[calc(100vh-140px)] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header / Subject Selector */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-600" />
          <h2 className="font-semibold text-slate-800">Personal AI Tutor</h2>
        </div>
        <select 
          value={subject}
          onChange={(e) => setSubject(e.target.value as Subject)}
          className="text-sm border-slate-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-white py-1 px-3"
        >
          {Object.values(Subject).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex items-start gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
              {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            <div className="flex flex-col gap-1 items-start">
              <div 
                className={`p-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-slate-100 text-slate-800 rounded-tl-none'
                }`}
              >
                {/* Render Attachments in Message */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-2 space-y-2">
                    {msg.attachments.map((att, i) => (
                      <div key={i} className="flex items-center gap-2 bg-black/10 p-2 rounded">
                         {att.type === 'image' && <ImageIcon size={14} />}
                         {att.type === 'pdf' && <FileText size={14} />}
                         {att.type === 'audio' && <Mic size={14} />}
                         <span className="text-xs truncate max-w-[150px]">{att.name}</span>
                      </div>
                    ))}
                  </div>
                )}
                {msg.text}
              </div>
              
              {/* Speak Button for AI messages */}
              {msg.role === 'model' && (
                <button 
                  onClick={() => speakText(msg.text)}
                  className="text-slate-400 hover:text-indigo-600 p-1 ml-1"
                  title="Read Aloud"
                >
                  <Volume2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start gap-3">
             <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Bot size={16} />
            </div>
            <div className="bg-slate-100 p-3 rounded-2xl rounded-tl-none">
              <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-100 bg-white">
        
        {/* Attachment Preview */}
        {attachments.length > 0 && (
          <div className="flex gap-2 mb-2 overflow-x-auto py-2">
            {attachments.map((att, i) => (
              <div key={i} className="relative bg-slate-100 px-3 py-1 rounded-full flex items-center gap-2 text-xs border border-slate-200">
                {att.type === 'image' ? <ImageIcon size={12} /> : att.type === 'pdf' ? <FileText size={12} /> : <Mic size={12} />}
                <span className="truncate max-w-[100px]">{att.name}</span>
                <button onClick={() => removeAttachment(i)} className="hover:text-red-500"><X size={12} /></button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 items-center">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*,application/pdf" 
            className="hidden" 
          />
          
          <Button 
            variant="outline" 
            className="h-12 w-12 !p-0 rounded-full border-slate-300 text-slate-500"
            onClick={() => fileInputRef.current?.click()}
            title="Upload PDF or Image"
          >
            <Paperclip size={18} />
          </Button>

          <Button 
            variant={isRecording ? 'danger' : 'outline'}
            className={`h-12 w-12 !p-0 rounded-full border-slate-300 ${isRecording ? 'animate-pulse' : 'text-slate-500'}`}
            onClick={toggleRecording}
            title="Voice Assistant"
          >
            <Mic size={18} />
          </Button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isRecording ? "Listening..." : "Ask your tutor or upload a PDF/Image..."}
            className="flex-1 resize-none border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm p-3 h-12 max-h-32"
            rows={1}
            disabled={isRecording}
          />
          <Button 
            onClick={() => handleSend()} 
            disabled={(!input.trim() && attachments.length === 0) || isLoading}
            className="h-12 w-12 !p-0 rounded-full"
          >
            <Send size={18} />
          </Button>
        </div>
      </div>
    </div>
  );
};