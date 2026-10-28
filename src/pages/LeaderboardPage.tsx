import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Trophy, Flame, Search, Share2, Users, Medal, ArrowUpRight, Sparkles, GitBranch, X, Crown } from 'lucide-react';

export const LeaderboardPage: React.FC = () => {
  const { user, leaderboard, setActiveTab } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const branches = useMemo(() => ['All', ...Array.from(new Set(leaderboard.map(entry => entry.branch).filter(Boolean)))], [leaderboard]);
  const sorted = useMemo(() => [...leaderboard].sort((a, b) => a.rank - b.rank), [leaderboard]);
  const filtered = useMemo(() => sorted.filter(entry => {
    const q = searchQuery.trim().toLowerCase();
    return (selectedBranch === 'All' || entry.branch === selectedBranch) &&
      (!q || [entry.name, entry.college, entry.branch].some(value => String(value || '').toLowerCase().includes(q)));
  }), [sorted, selectedBranch, searchQuery]);
  const currentRank = sorted.find(entry => entry.isUser || entry.id === user?.id);
  const top = sorted.slice(0, 3);
  const share = async () => {
    try {
      const uri = window.location.origin + window.location.pathname + window.location.search + '#/workspace/leaderboard';
      await navigator.clipboard.writeText(uri);
      setCopied(true);
    } catch { setCopied(false); }
  };
  return <div className="dc-saas-page dc-saas-leaderboard space-y-5 pb-16">
    <header className="dc-saas-page-header">
      <div>
        <div className="dc-saas-eyebrow"><Trophy size={15}/> Community / All-time rankings</div>
        <h1 className="dc-saas-heading">Builders leaderboard.</h1>
        <p className="dc-saas-description">Recognising real contributions and learning progress from the DevCollective community. Ranks reflect the standings currently provided by the platform.</p>
        <div className="dc-saas-community-header-tags"><span><Sparkles size={14}/> Earn REP</span><span><Flame size={14}/> Build consistency</span><span><Users size={14}/> Grow together</span></div>
      </div>
      <button type="button" className="dc-saas-action-primary" onClick={() => void share()}><Share2 size={17}/>{copied ? 'Link copied' : 'Share leaderboard'} <ArrowUpRight size={14}/></button>
    </header>
    <section className="dc-saas-metrics" aria-label="Leaderboard summary">
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon blue"><Users size={19}/></span><span className="dc-saas-metric-value">{leaderboard.length}</span><span className="dc-saas-metric-name">Ranked members</span><small>Profiles present in current standings</small></div>
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon mint"><Medal size={19}/></span><span className="dc-saas-metric-value">{currentRank ? '#' + currentRank.rank : '—'}</span><span className="dc-saas-metric-name">Your rank</span><small>{currentRank ? 'Based on recorded activity' : 'Not ranked in current data'}</small></div>
      <div className="dc-saas-metric"><span className="dc-saas-metric-icon lavender"><Trophy size={19}/></span><span className="dc-saas-metric-value">{user?.rep.toLocaleString() ?? '—'}</span><span className="dc-saas-metric-name">Your reputation</span><small>{user ? 'Verified account REP' : 'Sign in to see your REP'}</small></div>
    </section>

    {top.length > 0 && <section className="dc-saas-ranking-feature" aria-label="Top ranked developers">
      <div className="dc-saas-section-heading"><div><span className="dc-saas-section-kicker">Community highlights</span><h2>Top contributors</h2><p>The leading members in the available all-time standings.</p></div><span className="dc-saas-soft-tag"><Crown size={14}/> All time</span></div>
      <div className="dc-saas-ranking-podium">{top.map((entry,index) => <article key={entry.id} className={'dc-saas-ranking-leader' + (entry.isUser ? ' is-you' : '')}>
        <span className={'dc-saas-ranking-medal tone-'+index}><Trophy size={17}/> #{entry.rank}</span>
        {entry.avatar ? <img src={entry.avatar} alt="" className="dc-saas-ranking-avatar"/> : <span className="dc-saas-ranking-avatar dc-saas-ranking-fallback">{entry.name.slice(0,1).toUpperCase()}</span>}
        <strong>{entry.name}</strong><small>{entry.college || 'College not provided'}</small><div><Trophy size={14}/>{entry.rep.toLocaleString()} REP</div>
      </article>)}</div>
    </section>}

    <section className="dc-saas-ranking-table-wrap" aria-label="Rankings">
      <div className="dc-saas-ranking-table-head"><div><span className="dc-saas-section-kicker">Real community data</span><h2>Complete standings</h2></div><span className="dc-saas-feed-count">{filtered.length} results</span></div>
      <div className="dc-saas-ranking-toolbar">
        <div className="dc-saas-community-filters" role="group" aria-label="Filter leaderboard by branch">{branches.map(branch => <button type="button" key={branch} onClick={() => setSelectedBranch(branch)} aria-pressed={selectedBranch === branch} className={selectedBranch === branch ? 'is-active':''}>{branch}</button>)}</div>
        <label className="dc-saas-community-search dc-saas-ranking-search"><Search size={16}/><span className="sr-only">Search ranked developers</span><input value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Find a developer or college..."/>{searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search"><X size={14}/></button>}</label>
      </div>
      {filtered.length===0 ? <div className="dc-saas-ranking-empty"><Trophy size={27}/><h3>No matching rankings yet</h3><p>{leaderboard.length ? 'Try another branch or search term.' : 'Real members will appear when they earn REP.'}</p><button type="button" onClick={() => {setSelectedBranch('All');setSearchQuery('');}}>Clear filters</button></div> :
      <div className="dc-saas-ranking-scroll"><table className="dc-saas-ranking-table"><thead><tr><th>Rank</th><th>Developer</th><th>Branch</th><th>REP earned</th><th>Streak</th></tr></thead><tbody>{filtered.map(entry => <tr key={entry.id} className={entry.isUser ? 'is-current-user' : ''}>
        <td><span className="dc-saas-ranking-number">#{entry.rank}</span></td>
        <td><div className="dc-saas-ranking-developer">{entry.avatar ? <img src={entry.avatar} alt="" /> : <span>{entry.name.slice(0,1).toUpperCase()}</span>}<div><strong>{entry.name}{entry.isUser ? ' (you)' : ''}</strong><small>{entry.college || 'College not provided'}</small></div></div></td>
        <td><span className="dc-saas-ranking-branch"><GitBranch size={13}/>{entry.branch || '—'}</span></td><td><strong>{entry.rep.toLocaleString()}</strong></td><td><span className="dc-saas-ranking-streak"><Flame size={14}/>{entry.streakDays}d</span></td>
      </tr>)}</tbody></table></div>}
    </section>
    <div className="dc-saas-ranking-bottom"><span>Want to build your reputation? Every meaningful contribution counts.</span><button type="button" onClick={() => setActiveTab('community')}>Explore Community <ArrowUpRight size={15}/></button></div>
  </div>;
};
