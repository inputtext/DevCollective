import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { useAuth, type PageTab } from '../context/AuthContext';

type Result = { id: string; label: string; detail: string; tab: PageTab; query?: string };
const pages: Result[] = [
  { id: 'dashboard', label: 'Dashboard', detail: 'Your personal overview', tab: 'dashboard' },
  { id: 'community', label: 'Community', detail: 'Student posts and projects', tab: 'community' },
  { id: 'events', label: 'Events', detail: 'Upcoming activities', tab: 'events' },
  { id: 'level-0', label: 'Level 0', detail: 'Start learning', tab: 'level-0' },
  { id: 'roadmap', label: 'Roadmaps', detail: 'Learning paths', tab: 'roadmap' },
  { id: 'leaderboard', label: 'Leaderboard', detail: 'Member rankings', tab: 'leaderboard' },
  { id: 'mentors', label: 'Mentors', detail: 'Explore mentors and faculty', tab: 'mentors' },
  { id: 'project-generator', label: 'Project Generator', detail: 'Discover project ideas', tab: 'project-generator' },
  { id: 'study-buddy', label: 'AI Study Buddy', detail: 'Open original AI Studio in a new window', tab: 'roadmap' },
  { id: 'crt', label: 'CRT Preparation', detail: 'Prepare for placements', tab: 'crt' },
  { id: 'profile', label: 'Profile', detail: 'Your skills and identity', tab: 'profile' },
];

export const WorkspaceSearch: React.FC = () => {
  const { posts, mentors, setActiveTab } = useAuth();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    const available: Result[] = [
      ...pages,
      ...posts.slice(0, 80).map((post) => ({
        id: 'post-' + post.id,
        label: post.title || post.content.slice(0, 55),
        detail: 'Community post',
        tab: 'community' as PageTab,
        query: post.title || post.content.slice(0, 55),
      })),
      ...mentors.slice(0, 80).map((mentor) => ({
        id: 'mentor-' + mentor.id,
        label: mentor.name,
        detail: 'Mentor',
        tab: 'mentors' as PageTab,
      })),
    ];
    return (term ? available.filter((item) => (item.label + ' ' + item.detail).toLowerCase().includes(term)) : pages).slice(0, 9);
  }, [query, posts, mentors]);

  const openResult = (item: Result) => {
    if (item.query && item.tab === 'community') {
      try { sessionStorage.setItem('dc_workspace_search', item.query); } catch { /* optional storage */ }
    }
    if (item.tab === 'community' && item.query) window.dispatchEvent(new CustomEvent('dc:community-search', { detail: item.query }));
    if (item.id === 'study-buddy') {
      const opened = window.open('/ai-workspace/study-buddy', 'devcollective-study-buddy', 'popup=yes,width=1360,height=900,resizable=yes,scrollbars=yes');
      if (opened) { opened.opener = null; opened.focus(); } else window.location.href = '/ai-workspace/study-buddy';
      setOpen(false); setSelected(0); setQuery(''); return;
    }
    setActiveTab(item.tab);
    setOpen(false);
    setSelected(0);
    setQuery('');
    inputRef.current?.blur();
  };

  useEffect(() => {
    const keyHandler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (event.key === 'Escape') setOpen(false);
    };
    const outsideHandler = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('mousedown', outsideHandler);
    return () => {
      document.removeEventListener('keydown', keyHandler);
      document.removeEventListener('mousedown', outsideHandler);
    };
  }, []);

  return <div ref={rootRef} className="dc-workspace-search">
    <label className="dc-search-input">
      <Search className="w-4 h-4 shrink-0" />
      <span className="sr-only">Search workspace</span>
      <input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setSelected(0); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setSelected((value) => Math.min(value + 1, matches.length - 1)); }
          if (event.key === 'ArrowUp') { event.preventDefault(); setSelected((value) => Math.max(0, value - 1)); }
          if (event.key === 'Enter' && matches[selected]) { event.preventDefault(); openResult(matches[selected]); }
        }}
        aria-label="Search pages, loaded posts and mentors" aria-expanded={open} aria-controls="dc-workspace-search-results" role="combobox"
        aria-autocomplete="list" aria-activedescendant={open && matches[selected] ? 'dc-result-' + matches[selected].id : undefined}
        placeholder="Search or jump to..." autoComplete="off" />
      <kbd className="dc-search-shortcut">⌘ K</kbd>
    </label>
    {open && <div id="dc-workspace-search-results" role="listbox" aria-label="Workspace search results" className="dc-search-results">
      <div className="dc-search-label">{query ? 'MATCHING CONTENT' : 'GO TO'}</div>
      {matches.map((item, index) => <button key={item.id} id={'dc-result-' + item.id} type="button" role="option" aria-selected={index === selected}
        onMouseEnter={() => setSelected(index)} onClick={() => openResult(item)} className={'dc-search-result' + (index === selected ? ' selected' : '')}>
        <span className="dc-search-result-symbol"><Search className="w-4 h-4" /></span>
        <span className="min-w-0 flex-1"><strong>{item.label}</strong><small>{item.detail}</small></span>
        <ArrowUpRight className="w-4 h-4 shrink-0" />
      </button>)}
      {matches.length === 0 && <p className="dc-search-empty">No matching loaded content.</p>}
      <div className="dc-search-footer">Searches pages and content already loaded on this device.</div>
    </div>}
  </div>;
};
