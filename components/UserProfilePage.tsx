import React, { useState } from 'react';
import { UserProfile, UserPreferences, UserStats, GradeLevel } from '../types';
import { User, Mail, Settings, Bell, BookOpen, Award, History, Save, LogOut, Camera } from 'lucide-react';
import { motion } from 'motion/react';

interface UserProfilePageProps {
  profile: UserProfile;
  stats: UserStats;
  onUpdateProfile: (updatedProfile: UserProfile) => void;
  onLogout: () => void;
}

export const UserProfilePage: React.FC<UserProfilePageProps> = ({ profile, stats, onUpdateProfile, onLogout }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState<UserProfile>(profile);

  const handleSave = () => {
    onUpdateProfile(editedProfile);
    setIsEditing(false);
  };

  const learningStyles = [
    'Visual (Diagrams & Videos)',
    'Auditory (Listening & Discussion)',
    'Reading/Writing (Articles & Notes)',
    'Kinesthetic (Hands-on & Exercises)',
    'Interactive (Quizzes & Games)'
  ];

  const grades: GradeLevel[] = ['5', '6', '7', '8', '9', '10', '11', '12'];

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-8">
        <div className="relative group">
          <div className="w-32 h-32 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-4xl font-bold border-4 border-white shadow-md overflow-hidden">
            {profile.photoURL ? (
              <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
            ) : (
              profile.displayName.charAt(0)
            )}
          </div>
          {isEditing && (
            <button className="absolute bottom-0 right-0 p-2 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-colors">
              <Camera size={18} />
            </button>
          )}
        </div>
        
        <div className="flex-1 text-center md:text-left">
          <h2 className="text-3xl font-bold text-slate-800">{profile.displayName}</h2>
          <p className="text-slate-500 flex items-center justify-center md:justify-start gap-2 mt-1">
            <Mail size={16} />
            {profile.email}
          </p>
          <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-4">
            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium border border-indigo-100">
              Grade {profile.preferences.grade}
            </span>
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium border border-emerald-100">
              {profile.preferences.learningStyle}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
            className={`px-6 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 ${
              isEditing 
                ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {isEditing ? <Save size={18} /> : <Settings size={18} />}
            {isEditing ? 'Save Changes' : 'Edit Profile'}
          </button>
          <button 
            onClick={onLogout}
            className="px-6 py-2 text-rose-600 font-semibold hover:bg-rose-50 rounded-xl transition-colors flex items-center gap-2"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Preferences */}
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <BookOpen className="text-indigo-600" size={22} />
              Learning Preferences
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Learning Style</label>
                {isEditing ? (
                  <select
                    value={editedProfile.preferences.learningStyle}
                    onChange={(e) => setEditedProfile({
                      ...editedProfile,
                      preferences: { ...editedProfile.preferences, learningStyle: e.target.value }
                    })}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {learningStyles.map(ls => <option key={ls} value={ls}>{ls}</option>)}
                  </select>
                ) : (
                  <p className="p-3 bg-slate-50 rounded-xl text-slate-700 font-medium">{profile.preferences.learningStyle}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500 uppercase tracking-wider">Grade Level</label>
                {isEditing ? (
                  <select
                    value={editedProfile.preferences.grade}
                    onChange={(e) => setEditedProfile({
                      ...editedProfile,
                      preferences: { ...editedProfile.preferences, grade: e.target.value as GradeLevel }
                    })}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {grades.map(g => <option key={g} value={g}>Grade {g}</option>)}
                  </select>
                ) : (
                  <p className="p-3 bg-slate-50 rounded-xl text-slate-700 font-medium">Grade {profile.preferences.grade}</p>
                )}
              </div>

              <div className="md:col-span-2 space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                      <Bell size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">Learning Notifications</p>
                      <p className="text-xs text-slate-500">Get reminders for your daily streak</p>
                    </div>
                  </div>
                  <button
                    onClick={() => isEditing && setEditedProfile({
                      ...editedProfile,
                      preferences: { ...editedProfile.preferences, notificationsEnabled: !editedProfile.preferences.notificationsEnabled }
                    })}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
                      (isEditing ? editedProfile.preferences.notificationsEnabled : profile.preferences.notificationsEnabled) 
                        ? 'bg-indigo-600' 
                        : 'bg-slate-300'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                      (isEditing ? editedProfile.preferences.notificationsEnabled : profile.preferences.notificationsEnabled) 
                        ? 'right-1' 
                        : 'left-1'
                    }`} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <History className="text-indigo-600" size={22} />
              Academic Progress History
            </h3>
            <div className="space-y-4">
              {stats.recentActivity.map((activity, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${
                      activity.score / activity.total >= 0.8 ? 'bg-emerald-100 text-emerald-600' :
                      activity.score / activity.total >= 0.6 ? 'bg-amber-100 text-amber-600' :
                      'bg-rose-100 text-rose-600'
                    }`}>
                      <Award size={24} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{activity.subject} Assessment</p>
                      <p className="text-xs text-slate-500">{activity.date} • {activity.total} Questions</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-800">{Math.round((activity.score / activity.total) * 100)}%</p>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                      {activity.score}/{activity.total} Correct
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Achievements & Stats */}
        <div className="space-y-8">
          <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Learning Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 text-center">
                <p className="text-2xl font-bold text-indigo-700">{stats.quizzesTaken}</p>
                <p className="text-[10px] uppercase tracking-wider font-bold text-indigo-400">Quizzes</p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-center">
                <p className="text-2xl font-bold text-emerald-700">{stats.learningStreak}</p>
                <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-400">Day Streak</p>
              </div>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 text-center col-span-2">
                <p className="text-2xl font-bold text-amber-700">{Math.round(stats.averageScore)}%</p>
                <p className="text-[10px] uppercase tracking-wider font-bold text-amber-400">Average Mastery</p>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Badges</h3>
            <div className="grid grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="aspect-square rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center group cursor-help relative">
                  <Award className={`w-8 h-8 ${i <= 3 ? 'text-amber-500' : 'text-slate-200'}`} />
                  <div className="absolute bottom-full mb-2 hidden group-hover:block bg-slate-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap">
                    {i <= 3 ? 'Achievement Unlocked!' : 'Locked'}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
