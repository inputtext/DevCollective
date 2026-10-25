import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen, BriefcaseBusiness, CalendarDays, ChevronRight, CircleHelp, LayoutDashboard,
  Map, PanelLeftClose, PanelLeftOpen, Plus, Settings2, ShieldCheck, Sparkles,
  Trophy, UserRound, UserRoundCheck, Users, Rocket,
} from 'lucide-react';
import { useAuth, type PageTab } from '../context/AuthContext';
import { BrandMark } from './BrandMark';
import { useAdminAccess } from '../hooks/useAdminAccess';

type SidebarItem = {
  id: PageTab | 'study-buddy' | 'learning-tracks';
  label: string;
  icon: React.ReactNode;
};

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, user, sidebarCollapsed, toggleSidebar } = useAuth();
  const { isAdmin } = useAdminAccess();
  const [railWidth, setRailWidth] = useState(() => {
    try { return Math.min(360, Math.max(224, Number(window.localStorage.getItem('dc_sidebar_width')) || 268)); }
    catch { return 268; }
  });
  const [resizing, setResizing] = useState(false);
  const widthRef = useRef(railWidth);
  const dragOrigin = useRef<{ x: number; width: number } | null>(null);
  const stopDragging = useRef<(() => void) | null>(null);
  useEffect(() => { widthRef.current = railWidth; }, [railWidth]);
  useEffect(() => () => stopDragging.current?.(), []);

  const setWidth = (next: number) => {
    const max = Math.min(360, Math.max(224, window.innerWidth - 540));
    const result = Math.max(224, Math.min(max, next));
    widthRef.current = result;
    setRailWidth(result);
  };
  const saveWidth = (next: number) => {
    setWidth(next);
    try { window.localStorage.setItem('dc_sidebar_width', String(widthRef.current)); } catch { /* storage disabled */ }
  };
  const onResizeStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (sidebarCollapsed || event.button !== 0) return;
    event.preventDefault();
    dragOrigin.current = { x: event.clientX, width: widthRef.current };
    setResizing(true);
    const previousCursor = document.body.style.cursor;
    const previousSelection = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    const onMove = (move: PointerEvent) => {
      if (dragOrigin.current) setWidth(dragOrigin.current.width + move.clientX - dragOrigin.current.x);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousSelection;
      dragOrigin.current = null;
      stopDragging.current = null;
      setResizing(false);
    };
    const onEnd = () => { saveWidth(widthRef.current); cleanup(); };
    stopDragging.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  };

  const groups: { heading: string; items: SidebarItem[] }[] = [
    {
      heading: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> },
        { id: 'community', label: 'Community', icon: <Users /> },
        { id: 'events', label: 'Events', icon: <CalendarDays /> },
      ],
    },
    {
      heading: 'Learn & build',
      items: [
        { id: 'level-0', label: 'Level 0', icon: <BookOpen /> },
        { id: 'learning-tracks', label: 'Learning Tracks', icon: <BookOpen /> },
        { id: 'roadmap', label: 'Roadmaps', icon: <Map /> },
        { id: 'project-generator', label: 'Project Generator', icon: <Rocket /> },
        { id: 'crt', label: 'CRT', icon: <BriefcaseBusiness /> },
      ],
    },
    {
      heading: 'Connect',
      items: [
        { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy /> },
        { id: 'mentors', label: 'Mentors', icon: <UserRoundCheck /> },
        { id: 'profile', label: 'Profile', icon: <UserRound /> },
        ...(isAdmin ? [{ id: 'admin' as PageTab, label: 'Admin Terminal', icon: <ShieldCheck /> }] : []),
      ],
    },
    {
      heading: 'Intelligence',
      items: [{ id: 'study-buddy', label: 'AI Study Buddy', icon: <Sparkles /> }],
    },
  ];

  const navigate = (tab: PageTab) => setActiveTab(tab);

  return (
    <aside
      data-lenis-prevent-wheel
      className={'dc-modern-sidebar dc-minimal-sidebar' + (sidebarCollapsed ? ' is-collapsed' : '') + (resizing ? ' is-resizing' : '')}
      style={{ width: sidebarCollapsed ? 80 : railWidth, flexBasis: sidebarCollapsed ? 80 : railWidth }}
      aria-label="DevCollective sidebar"
    >
      <div className="dc-sidebar-brand">
        <button
          type="button"
          className="dc-sidebar-brand-link"
          onClick={() => navigate(user ? 'dashboard' : 'landing')}
          title="Open DevCollective dashboard"
          aria-label="DevCollective dashboard"
        >
          <span className="dc-sidebar-brand-mark" aria-hidden="true"><BrandMark size={39} /></span>
          {!sidebarCollapsed && (
            <span className="dc-sidebar-brand-text">
              <strong>DevCollective</strong>
              <small>Your developer workspace</small>
            </span>
          )}
        </button>
        <button
          type="button"
          className="dc-sidebar-collapse"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={sidebarCollapsed}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="dc-sidebar-scroll" aria-label="Main navigation">
        {groups.map((group) => (
          <section key={group.heading} className="dc-sidebar-group" aria-label={group.heading}>
            {!sidebarCollapsed && <h2 className="dc-sidebar-group-title">{group.heading}</h2>}
            <div className="dc-sidebar-group-items">
              {group.items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={'dc-modern-nav-item' + (active ? ' is-active' : '')}
                    onClick={() => { if (item.id === 'study-buddy') { const opened = window.open('/ai-workspace/study-buddy', 'devcollective-study-buddy', 'popup=yes,width=1360,height=900,resizable=yes,scrollbars=yes'); if (opened) { opened.opener = null; opened.focus(); } else window.location.href = '/ai-workspace/study-buddy'; } else if (item.id === 'learning-tracks') { window.open('/learning/tracks', '_blank', 'noopener,noreferrer'); } else navigate(item.id); }}
                    aria-current={active ? 'page' : undefined}
                    aria-label={item.label}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <span className="dc-modern-nav-icon" aria-hidden="true">{item.icon}</span>
                    {!sidebarCollapsed && (
                      <>
                        <span className="dc-modern-nav-label">{item.label}</span>
                        <ChevronRight className="dc-modern-nav-chevron" size={15} aria-hidden="true" />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="dc-sidebar-footer">
        <button
          type="button"
          onClick={() => navigate('community')}
          className="dc-sidebar-create"
          title={sidebarCollapsed ? 'Open Community to post a project' : undefined}
          aria-label="Open Community to post a project"
        >
          <Plus size={18} strokeWidth={2.3} aria-hidden="true" />
          {!sidebarCollapsed && <span>Post a project</span>}
        </button>

        <div className="dc-sidebar-footer-links">
          <button
            type="button"
            className="dc-sidebar-footer-link"
            onClick={() => navigate('profile-setup')}
            title={sidebarCollapsed ? 'Profile settings' : undefined}
            aria-label="Profile settings"
          >
            <Settings2 size={18} aria-hidden="true" />
            {!sidebarCollapsed && <span>Profile settings</span>}
          </button>
          <button
            type="button"
            className="dc-sidebar-footer-link"
            onClick={() => navigate('choose-path')}
            title={sidebarCollapsed ? 'Learning paths settings' : undefined}
            aria-label="Learning paths settings"
          >
            <CircleHelp size={18} aria-hidden="true" />
            {!sidebarCollapsed && <span>Learning paths</span>}
          </button>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="dc-sidebar-account"
            title={sidebarCollapsed ? user.name : undefined}
            aria-label={'View profile: ' + user.name}
          >
            {user.avatar ? (
              <img src={user.avatar} className="dc-sidebar-avatar" alt="" />
            ) : (
              <span className="dc-sidebar-avatar dc-sidebar-avatar-fallback" aria-hidden="true">
                {user.name?.slice(0, 1)?.toUpperCase() || '?'}
              </span>
            )}
            {!sidebarCollapsed && (
              <span className="dc-sidebar-account-text">
                <strong>{user.name}</strong>
                <small>{user.rep.toLocaleString()} REP · Your account</small>
              </span>
            )}
          </button>
        )}
      </div>
      {!sidebarCollapsed && <div
        className="dc-sidebar-resize-handle"
        role="separator"
        aria-label="Resize main sidebar"
        aria-orientation="vertical"
        aria-valuemin={224}
        aria-valuemax={360}
        aria-valuenow={railWidth}
        tabIndex={0}
        title="Drag to resize · Double-click to reset"
        onPointerDown={onResizeStart}
        onDoubleClick={() => saveWidth(268)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') { event.preventDefault(); saveWidth(railWidth + 12); }
          if (event.key === 'ArrowLeft') { event.preventDefault(); saveWidth(railWidth - 12); }
          if (event.key === 'Home') { event.preventDefault(); saveWidth(224); }
          if (event.key === 'End') { event.preventDefault(); saveWidth(360); }
        }}
      ><span aria-hidden="true" /></div>}
    </aside>
  );
};
