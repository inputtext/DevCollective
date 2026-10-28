import React, { useEffect, useState } from 'react';
import { Calendar, MessageSquare, Search, ShieldCheck, UserRound, Users, GraduationCap, Sparkles, X } from 'lucide-react';
import { useAuth, } from '../context/AuthContext';
import { useAuth as useClerkAuth } from '@clerk/react';
import { FacultyProfile, Mentor } from '../types';
import { openMessagingForUser } from '../components/MessagingOverlay';
import { DcButton } from '../components/ui/DcButton';
import { DcCard } from '../components/ui/DcCard';
import { DcEmptyState } from '../components/ui/DcEmptyState';
import { DcSectionHeader } from '../components/ui/DcSectionHeader';

export const MentorDirectoryPage: React.FC = () => {
  const { mentors, user, setActiveTab } = useAuth();
  const { getToken } = useClerkAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [activeMentor, setActiveMentor] = useState<Mentor | null>(null);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [faculty, setFaculty] = useState<FacultyProfile[]>([]);
  const [facultyLoading, setFacultyLoading] = useState(false);

  useEffect(() => {
    if (selectedRole !== 'FACULTY' && selectedRole !== 'ALL') return;
    let cancelled = false;
    const loadFaculty = async () => {
      setFacultyLoading(true);
      try {
        const token = await getToken();
        if (!token) return;
        const response = await fetch('/api/faculty/directory', { headers: { Authorization: `Bearer ${token}` } });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Could not load faculty directory.');
        if (!cancelled) setFaculty(Array.isArray(data.profiles) ? data.profiles : []);
      } catch (error) {
        console.error('Could not load faculty directory:', error);
        if (!cancelled) setFaculty([]);
      } finally { if (!cancelled) setFacultyLoading(false); }
    };
    void loadFaculty();
    return () => { cancelled = true; };
  }, [getToken, selectedRole]);

  const query = searchQuery.trim().toLowerCase();
  const filteredMentors = mentors.filter((mentor) => {
    if (selectedRole === 'FACULTY') return false;
    const roleMatch = selectedRole === 'ALL' || mentor.roleType === selectedRole;
    return roleMatch && (!query || mentor.name.toLowerCase().includes(query) || mentor.college.toLowerCase().includes(query) || mentor.skills.some((skill) => skill.toLowerCase().includes(query)));
  });
  const filteredFaculty = faculty.filter((item) => !query || [item.name, item.designation, item.department, item.college, ...item.subjects, ...item.expertise, ...item.mentoringAreas].some((value) => value.toLowerCase().includes(query)));

  const book = () => { setBookingConfirmed(true); setTimeout(() => { setBookingConfirmed(false); setActiveMentor(null); }, 1200); };
  const openFaculty = (id: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set('faculty', id);
    window.history.pushState({}, '', window.location.pathname + '?' + params.toString());
    setActiveTab('faculty-profile');
  };

  return <div className="dc-saas-page dc-saas-mentors space-y-5 pb-16">
    <header className="dc-saas-page-header">
      <div><div className="dc-saas-eyebrow"><Users size={15}/> Grow your network / Mentorship</div>
        <h1 className="dc-saas-heading">Learn from great people.</h1>
        <p className="dc-saas-description">Connect with verified senior mentors and faculty. Explore skills, discover experience, and reach out directly.</p>
        <div className="dc-saas-community-header-tags"><span><ShieldCheck size={14}/> Verified profiles</span><span><MessageSquare size={14}/> Direct messaging</span><span><GraduationCap size={14}/> Faculty network</span></div>
      </div>
      <div className="dc-saas-hero-aside"><Sparkles size={19}/><span><strong>Your learning network</strong><small>Level {user?.level ?? 1} · {(user?.rep ?? 0).toLocaleString()} REP</small></span></div>
    </header>
    <section className="dc-saas-metrics" aria-label="Mentor directory overview">
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon blue"><Users size={19}/></span><span className="dc-saas-metric-value">{mentors.length}</span><span className="dc-saas-metric-name">Mentor profiles</span><small>Available in the loaded directory</small></div>
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon lavender"><GraduationCap size={19}/></span><span className="dc-saas-metric-value">{facultyLoading ? '…' : faculty.length}</span><span className="dc-saas-metric-name">Verified faculty</span><small>{facultyLoading ? 'Loading verified profiles' : 'From the faculty directory'}</small></div>
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon mint"><ShieldCheck size={19}/></span><span className="dc-saas-metric-value">{mentors.filter(mentor => mentor.roleType === 'SENIOR').length}</span><span className="dc-saas-metric-name">Senior mentors</span><small>Verified mentor accounts</small></div>
    </section>
    <section className="dc-saas-directory-browser">
      <div className="dc-saas-directory-head"><div><span className="dc-saas-section-kicker">People directory</span><h2>Find your mentor</h2><p>Filter by role or search by name, college, subject or skill.</p></div><span className="dc-saas-soft-tag">{selectedRole === 'FACULTY' ? filteredFaculty.length : filteredMentors.length} matches</span></div>
      <div className="dc-saas-directory-toolbar">
        <div className="dc-saas-community-filters" role="group" aria-label="Filter mentors">{(['ALL','SENIOR','FACULTY'] as const).map(role => <button key={role} type="button" onClick={() => setSelectedRole(role)} aria-pressed={selectedRole===role} className={selectedRole===role?'is-active':''}>{role==='ALL'?'All mentors':role==='SENIOR'?'Seniors':'Faculty'}</button>)}</div>
        <label className="dc-saas-community-search dc-saas-directory-search"><Search size={17}/><span className="sr-only">Search mentors or faculty</span><input value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Search people, skills, college..."/>{searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear mentor search"><X size={15}/></button>}</label>
      </div>
    {selectedRole === 'FACULTY' ? <section className="dc-saas-directory-results">
      {facultyLoading ? <DcEmptyState title="LOADING FACULTY." description="Fetching approved faculty profiles from the live database." /> : filteredFaculty.length === 0 ? <DcEmptyState title="NO FACULTY YET." description="There are currently no approved faculty profiles available in the database." /> :
      <div className="dc-saas-mentor-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">{filteredFaculty.map((item) => <DcCard key={item.id} shadow="none" className="dc-saas-mentor-card p-6">
        <div className="flex items-start justify-between gap-3 mb-5"><div className="flex items-center gap-3 min-w-0"><div className="w-14 h-14 shrink-0 border-2 border-outline-variant bg-dc-lavender flex items-center justify-center font-bold overflow-hidden">{item.avatar ? <img src={item.avatar} alt={item.name} className="w-full h-full object-cover" /> : item.name.slice(0,1).toUpperCase()}</div><div className="min-w-0"><h3 className="font-bold text-lg truncate">{item.name}</h3><p className="font-label-mono text-[9px] uppercase text-on-surface-variant truncate">{item.designation}</p><span className="mt-2 inline-flex items-center gap-1.5 border-2 border-outline-variant bg-dc-mint px-2 py-1 font-label-mono text-[9px] uppercase font-bold"><ShieldCheck className="w-3.5 h-3.5" /> Verified Faculty</span></div></div><span className="border-2 border-outline-variant bg-dc-blue px-2 py-1 font-label-mono text-[9px] uppercase">{item.availabilityStatus}</span></div>
        <p className="text-xs text-on-surface-variant leading-relaxed min-h-10">{item.bio || 'No faculty bio provided.'}</p><p className="font-label-mono text-[10px] uppercase text-on-surface-variant mt-4">{item.department || 'Department not provided'} · {item.college}</p>
        <div className="flex flex-wrap gap-2 mt-4">{[...item.expertise, ...item.mentoringAreas].slice(0, 6).map((skill) => <span key={skill} className="bg-dc-mint border-2 border-outline-variant px-2 py-1 font-label-mono text-[9px] uppercase">{skill}</span>)}</div>
        <div className="grid grid-cols-2 gap-3 border-y-2 border-outline-variant my-5 py-3"><div><span className="font-label-mono text-[9px] uppercase text-on-surface-variant block">SUBJECTS</span><strong>{item.subjects.length || 0}</strong></div><div><span className="font-label-mono text-[9px] uppercase text-on-surface-variant block">EXPERIENCE</span><strong>{item.yearsExperience == null ? '—' : `${item.yearsExperience}y`}</strong></div></div>
        <div className="grid grid-cols-2 gap-2"><button onClick={() => openFaculty(item.id)} className="border-2 border-outline-variant bg-primary text-on-primary py-3 font-label-mono text-[10px] uppercase font-bold flex items-center justify-center gap-2"><UserRound className="w-4 h-4" /> View Profile</button><button onClick={() => openMessagingForUser(item.id)} className="border-2 border-outline-variant bg-dc-blue py-3 font-label-mono text-[10px] uppercase font-bold flex items-center justify-center gap-2"><MessageSquare className="w-4 h-4" /> Message</button></div>
      </DcCard>)}</div>}
    </section> : <section className="dc-saas-directory-results dc-saas-mentor-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {filteredMentors.length === 0 ? <div className="md:col-span-2 xl:col-span-3"><DcEmptyState title="NO MENTORS YET." description="There are currently no mentor profiles available in the database." /></div> : filteredMentors.map((mentor) => <DcCard key={mentor.id} shadow="none" className="dc-saas-mentor-card p-6"><div className="flex items-start justify-between gap-3 mb-5"><div className="flex items-center gap-3"><div className="w-14 h-14 border-2 border-outline-variant bg-dc-yellow flex items-center justify-center font-bold overflow-hidden">{mentor.avatar ? <img src={mentor.avatar} alt={mentor.name} className="w-full h-full object-cover" /> : mentor.name.slice(0,1)}</div><div><h3 className="font-bold text-lg">{mentor.name}</h3><p className="font-label-mono text-[9px] uppercase text-on-surface-variant">{mentor.title}</p>{mentor.roleType === 'SENIOR' && <span className="mt-2 inline-flex items-center gap-1.5 border-2 border-outline-variant bg-dc-mint px-2 py-1 font-label-mono text-[9px] uppercase font-bold"><ShieldCheck className="w-3.5 h-3.5" /> Verified Mentor</span>}</div></div><span className="border-2 border-outline-variant bg-dc-blue px-2 py-1 font-label-mono text-[9px]">{mentor.roleType}</span></div><p className="text-xs text-on-surface-variant leading-relaxed min-h-10">{mentor.bio || 'No bio provided.'}</p><p className="font-label-mono text-[10px] uppercase text-on-surface-variant mt-4">{mentor.college || 'College not provided'}</p><div className="flex flex-wrap gap-2 mt-4">{mentor.skills.length ? mentor.skills.map((skill) => <span key={skill} className="bg-dc-mint border-2 border-outline-variant px-2 py-1 font-label-mono text-[9px] uppercase">{skill}</span>) : <span className="font-label-mono text-[9px] text-on-surface-variant">NO SKILLS LISTED</span>}</div><div className="grid grid-cols-2 gap-3 border-y-2 border-outline-variant my-5 py-3"><div><span className="font-label-mono text-[9px] uppercase text-on-surface-variant block">LEVEL</span><strong>{mentor.level}</strong></div><div><span className="font-label-mono text-[9px] uppercase text-on-surface-variant block">REP</span><strong>{mentor.rep}</strong></div></div><div className="grid grid-cols-2 gap-2"><button onClick={() => setActiveMentor(mentor)} className="border-2 border-outline-variant bg-primary text-on-primary py-3 font-label-mono text-[10px] uppercase font-bold flex items-center justify-center gap-2"><Calendar className="w-4 h-4" /> Book</button><button onClick={() => openMessagingForUser(mentor.id)} className="border-2 border-outline-variant bg-dc-blue py-3 font-label-mono text-[10px] uppercase font-bold flex items-center justify-center gap-2"><MessageSquare className="w-4 h-4" /> Message</button></div></DcCard>)}
    </section>}

    </section>
    {activeMentor && <div className="dc-saas-mentor-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md"><div className="dc-saas-mentor-modal-dialog bg-surface border-2 border-outline-variant p-6 max-w-md w-full dc-shadow-lg relative"><button type="button" onClick={() => setActiveMentor(null)} className="absolute top-3 right-3" aria-label="Close mentor session dialog">×</button><p className="font-label-mono text-[10px] uppercase text-on-surface-variant">MENTOR / SESSION</p><h3 className="dc-saas-modal-title text-2xl mt-2">{activeMentor.name}</h3><p className="text-sm text-on-surface-variant mt-3">{activeMentor.availability}</p><p className="dc-saas-preview-note">Session requests are currently a preview and are not submitted to a booking service. Use Message to contact the mentor directly.</p><input placeholder="What do you want help with?" className="w-full border-2 border-outline-variant bg-surface p-3 text-sm mt-5" /><button onClick={book} className="w-full mt-5 border-2 border-outline-variant bg-dc-mint py-3 font-label-mono text-[10px] uppercase font-bold dc-shadow-sm">{bookingConfirmed ? 'Preview complete' : 'Preview session request'}</button></div></div>}
  </div>;
};
