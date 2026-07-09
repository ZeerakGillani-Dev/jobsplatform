
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, Users, Tags, FileText, Kanban, BarChart3,
  MessageCircle, Lightbulb, LifeBuoy, Activity, LogOut, UserPlus, BriefcaseBusiness, Briefcase
} from 'lucide-react';

export default function Sidebar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-indigo-500/15 text-indigo-400'
        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
    }`;

  return (
    <aside className="w-60 h-screen bg-[var(--tsh-surface)] border-r border-[var(--tsh-border)] flex flex-col fixed left-0 top-0 z-40">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-[var(--tsh-border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white font-bold text-xs">
            TSH
          </div>
          <div>
            <div className="text-sm font-semibold text-white leading-tight">The Software House</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">HR Platform</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold px-3 mb-2">Main</div>
        <NavLink to="/dashboard" className={linkClass}>
          <LayoutDashboard size={18} /> Dashboard
        </NavLink>
        <NavLink to="/profiles" className={linkClass}>
          <Users size={18} /> Profiles
        </NavLink>
        <NavLink to="/applications/new" className={linkClass}>
          <FileText size={18} /> New Application
        </NavLink>
        <NavLink to="/kanban" className={linkClass}>
          <Kanban size={18} /> Applications Board
        </NavLink>
        <NavLink to="/jobs" className={linkClass}>
          <Briefcase size={18} /> Jobs
        </NavLink>
        <NavLink to="/matching-jobs" className={linkClass}>
          <BriefcaseBusiness size={18} /> Matching Jobs
        </NavLink>

        {isAdmin && (
          <>
            <div className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold px-3 mt-6 mb-2">Admin</div>
            <NavLink to="/admin/dashboard" className={linkClass}>
              <BarChart3 size={18} /> Global Dashboard
            </NavLink>
            <NavLink to="/admin/tags" className={linkClass}>
              <Tags size={18} /> Manage Tags
            </NavLink>
            <NavLink to="/admin/users" className={linkClass}>
              <UserPlus size={18} /> Manage Users
            </NavLink>
            <NavLink to="/admin/approvals" className={linkClass}>
              <Users size={18} /> Approvals
            </NavLink>
          </>
        )}

        <div className="text-[10px] uppercase tracking-widest text-slate-600 font-semibold px-3 mt-6 mb-2">Support</div>
        <NavLink to="/chat" className={linkClass}>
          <MessageCircle size={18} /> Chat
        </NavLink>
        <NavLink to="/feature-requests" className={linkClass}>
          <Lightbulb size={18} /> Feature Requests
        </NavLink>
        <NavLink to="/tickets" className={linkClass}>
          <LifeBuoy size={18} /> Support Tickets
        </NavLink>
        <NavLink to="/activity" className={linkClass}>
          <Activity size={18} /> Activity Log
        </NavLink>
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-[var(--tsh-border)]">
        <div className="flex items-center gap-3 px-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-slate-200 truncate">{user?.firstName} {user?.lastName}</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">{user?.role}</div>
          </div>
        </div>
        <button onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </aside>
  );
}
