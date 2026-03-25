import React from 'react';
import { UserStats, QuizResult } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Trophy, BookOpen, Target, Clock } from 'lucide-react';

interface DashboardProps {
  stats: UserStats;
}

export const Dashboard: React.FC<DashboardProps> = ({ stats }) => {
  const data = stats.recentActivity.slice(-5).map((r, i) => ({
    name: `Quiz ${i + 1}`,
    score: (r.score / r.total) * 100,
    subject: r.subject
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<BookOpen className="w-6 h-6 text-indigo-600" />} 
          label="Quizzes Taken" 
          value={stats.quizzesTaken} 
        />
        <StatCard 
          icon={<Target className="w-6 h-6 text-emerald-600" />} 
          label="Avg. Score" 
          value={`${Math.round(stats.averageScore)}%`} 
        />
        <StatCard 
          icon={<Trophy className="w-6 h-6 text-amber-500" />} 
          label="Current Streak" 
          value={`${stats.learningStreak} Days`} 
        />
         <StatCard 
          icon={<Clock className="w-6 h-6 text-blue-500" />} 
          label="Time Spent" 
          value="2.5 Hrs" 
        />
      </div>

      <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Performance History</h3>
        <div className="h-48 md:h-64 w-full">
          {data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{fontSize: 12}} stroke="#64748b" />
                <YAxis tick={{fontSize: 12}} stroke="#64748b" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                  cursor={{fill: 'transparent'}}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.score >= 70 ? '#10b981' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              No quiz data available yet. Start learning!
            </div>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Recent Achievements</h3>
        <div className="space-y-3">
          {stats.recentActivity.length === 0 ? (
            <p className="text-slate-500 text-sm">Complete quizzes to earn achievements.</p>
          ) : (
            stats.recentActivity.slice().reverse().slice(0, 3).map((activity, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${activity.score / activity.total > 0.7 ? 'bg-green-500' : 'bg-orange-500'}`} />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{activity.subject} Quiz</p>
                    <p className="text-xs text-slate-500">{activity.date}</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-slate-700">
                  {Math.round((activity.score / activity.total) * 100)}%
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string | number }> = ({ icon, label, value }) => (
  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
    <div className="p-3 bg-slate-50 rounded-lg">
      {icon}
    </div>
    <div>
      <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">{label}</p>
      <p className="text-xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);
