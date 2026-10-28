import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clipboard, History, MailPlus, RefreshCw, ShieldCheck, UserRound, XCircle, Clock3, ArrowRight, Trash2, AlertTriangle } from 'lucide-react';
import { inviteStatusLabel, invitationCanBeResent, facultyDecisionsFor } from '../lib/facultyAdminWorkflow';
import { useAuth as useClerkAuth } from '@clerk/react';
import { invitationHistoryConfirmation, type InvitationHistoryScope } from '../../server/facultyInvitationHistory';

type FacultyInvite = { id: string; email: string; college: string; status: string; expires_at: string; created_at: string; accepted_at?: string | null };
type FacultyProfile = {
  clerk_user_id: string; employee_id: string; department: string; designation: string;
  approval_status: string; created_at: string; availability_status?: string;
  profile?: { name?: string; email?: string; college?: string; account_status?: string; avatar?: string };
};
type AuditEvent = { id: string; action: string; actor_clerk_user_id: string; details: Record<string, unknown>; created_at: string };

export const FacultyAdminPanel: React.FC = () => {
  const { getToken } = useClerkAuth();
  const [email, setEmail] = useState('');
  const [invites, setInvites] = useState<FacultyInvite[]>([]);
  const [profiles, setProfiles] = useState<FacultyProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState(false);
  const [recentInviteLink, setRecentInviteLink] = useState<{ email: string; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [auditId, setAuditId] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [cleanupScope, setCleanupScope] = useState<InvitationHistoryScope | null>(null);
  const [cleanupConfirmation, setCleanupConfirmation] = useState('');

  const authFetch = async (url: string, init: RequestInit = {}) => {
    const token = await getToken();
    if (!token) throw new Error('Admin session is unavailable.');
    const headers = new Headers(init.headers); headers.set('Authorization', 'Bearer ' + token);
    if (init.body) headers.set('Content-Type', 'application/json');
    const res = await fetch(url, { ...init, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
  };

  const load = async () => {
    const [inviteData, facultyData] = await Promise.all([authFetch('/api/admin/faculty-invitations'), authFetch('/api/admin/faculty')]);
    setInvites(inviteData.invitations || []);
    setProfiles(facultyData.profiles || []);
  };

  useEffect(() => { void load().catch((err) => setMessage(err.message)); }, []);

  const copyInviteLink = async (url: string) => {
    try { if (!navigator.clipboard?.writeText) return false; await navigator.clipboard.writeText(url); return true; }
    catch { return false; }
  };

  const createInvite = async () => {
    setMessage(''); setMessageError(false); setRecentInviteLink(null); setBusy(true);
    try {
      const data = await authFetch('/api/admin/faculty-invitations', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
      const url = String(data.inviteUrl || '');
      const copied = await copyInviteLink(url);
      if (url) setRecentInviteLink({ email: email.trim(), url });
      setMessage(data.emailSent
        ? 'Invitation emailed to the recipient.' + (copied ? ' Link also copied.' : '')
        : 'Invitation created.' + (copied ? ' Link copied.' : ' Copy the new link below and share it with the intended recipient.'));
      setEmail(''); await load();
    } catch (err: any) { setMessage(err.message); setMessageError(true); } finally { setBusy(false); }
  };

  const invitationAction = async (id: string, action: 'revoke' | 'resend') => {
    setMessage(''); setMessageError(false); setRecentInviteLink(null); setBusy(true);
    try {
      const data = await authFetch('/api/admin/faculty-invitations/' + encodeURIComponent(id) + '/' + action, { method: 'POST' });
      if (action === 'resend') {
        const url = String(data.inviteUrl || '');
        const copied = await copyInviteLink(url);
        if (url) setRecentInviteLink({ email: String(data.invitation?.email || ''), url });
        setMessage('Replacement invitation created. Previous link revoked.' + (copied ? ' New link copied.' : ' Copy the new link below.'));
      } else setMessage('Invitation revoked. Its previous link no longer works.');
      await load();
    } catch (err: any) { setMessage(err.message); setMessageError(true); } finally { setBusy(false); }
  };

  const decide = async (clerkUserId: string, decision: 'approve' | 'reject' | 'suspend' | 'reinstate') => {
    setMessage(''); setBusy(true);
    try { await authFetch('/api/admin/faculty/' + encodeURIComponent(clerkUserId) + '/decision', { method: 'POST', body: JSON.stringify({ decision }) }); setMessage('Faculty access updated.'); await load(); }
    catch (err: any) { setMessage(err.message); } finally { setBusy(false); }
  };

  const loadAudit = async (id: string) => {
    if (auditId === id) { setAuditId(null); return; }
    try { const data = await authFetch('/api/admin/faculty-audit/' + encodeURIComponent(id)); setAudit(Array.isArray(data.events) ? data.events : []); setAuditId(id); }
    catch (err: any) { setMessage(err.message); }
  };


  const removeInvitationHistory = async () => {
    if (!cleanupScope || cleanupConfirmation !== invitationHistoryConfirmation(cleanupScope) || busy) return;
    setBusy(true); setMessage(''); setMessageError(false);
    try {
      const data = await authFetch('/api/admin/faculty-invitations/history', {
        method: 'DELETE',
        body: JSON.stringify({ scope: cleanupScope, confirmation: cleanupConfirmation }),
      });
      await load();
      setCleanupScope(null);
      setCleanupConfirmation('');
      setMessage(String(data.deleted ?? 0) + ' completed invitation record(s) cleared. Pending invitations and faculty accounts were preserved.' +
        (data.auditRecorded === false ? ' Warning: the completion audit entry could not be saved; review server logs.' : ''));
      setMessageError(data.auditRecorded === false);
    } catch (err: any) {
      setMessage(err.message || 'Could not delete invitation history.');
      setMessageError(true);
    } finally { setBusy(false); }
  };

  const filteredProfiles = useMemo(() => statusFilter === 'all' ? profiles : profiles.filter((profile) => profile.approval_status === statusFilter), [profiles, statusFilter]);
  const counts = useMemo(() => profiles.reduce<Record<string, number>>((acc, item) => { acc[item.approval_status] = (acc[item.approval_status] || 0) + 1; return acc; }, {}), [profiles]);
  const awaitingFacultyAcceptance = invites.filter(invite => invite.status === 'pending').length;
  const awaitingAdminApproval = counts.pending || 0;

  return <section className="dc-faculty-admin-panel border-2 border-outline-variant bg-surface p-6 shadow-[4px_4px_0_#171717]">
    <div className="flex items-start justify-between gap-5 mb-6"><div><p className="dc-mono text-[9px] uppercase tracking-[0.16em] text-on-surface-variant">FACULTY / ACCESS CONTROL</p><h3 className="dc-faculty-panel-title mt-2">Faculty onboarding & approvals</h3><p className="text-sm text-on-surface-variant mt-2">Faculty access is invitation-only, email-verified, and admin-approved. Approved faculty can manage their professional profile and availability.</p></div><MailPlus className="w-6 h-6 shrink-0" /></div>

    <div className="dc-faculty-stage-overview" aria-label="Faculty onboarding stages">
      <div><MailPlus size={20}/><strong>{awaitingFacultyAcceptance}</strong><span>Awaiting faculty acceptance</span><small>Invitation link has not been completed</small></div>
      <div><Clock3 size={20}/><strong>{awaitingAdminApproval}</strong><span>Awaiting admin approval</span><small>Faculty has verified and registered</small></div>
      <div><CheckCircle2 size={20}/><strong>{counts.approved || 0}</strong><span>Approved faculty</span><small>Access activated</small></div>
    </div>
    <p className="dc-faculty-approval-explainer"><ShieldCheck size={17}/> <span><strong>How it works:</strong> Admin invites → faculty opens the link, verifies email and submits profile → admin approves in Faculty Management. Approval cannot happen before verified registration.</span></p>
    <form onSubmit={event => { event.preventDefault(); void createInvite(); }} className="dc-faculty-create-form">
      <label className="sr-only" htmlFor="dc-faculty-email">Faculty email address</label>
      <input id="dc-faculty-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter faculty email address" required className="flex-1 bg-background border-2 border-outline-variant px-4 py-3 text-sm" />
      <button type="submit" disabled={busy || !email.trim()} className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary border-2 border-outline-variant px-5 py-3 font-bold uppercase dc-mono text-[10px] disabled:opacity-50"><MailPlus size={16}/> Create invitation</button>
    </form>
    {message && <p role={messageError ? 'alert' : 'status'} className={'dc-faculty-notice mt-4 text-xs border-2 border-outline-variant p-3 ' + (messageError ? 'is-error' : '')}>{message}</p>}
    {recentInviteLink && <div className="dc-faculty-invite-link"><p>New link for <strong>{recentInviteLink.email}</strong>. Only share this link with the intended faculty member.</p>
      <div><input aria-label="New faculty invitation link" value={recentInviteLink.url} readOnly onFocus={event => event.target.select()}/>
        <button type="button" onClick={() => { void copyInviteLink(recentInviteLink.url).then(copied => { setMessage(copied ? 'Link copied.' : 'Select the link and press Ctrl+C to copy.'); setMessageError(false); }); }}><Clipboard size={15}/> Copy link</button></div>
    </div>}



    <div className="grid lg:grid-cols-2 gap-5 mt-7">
      <div><div className="flex items-center justify-between mb-3"><h4 className="dc-faculty-column-title">Recent invitations</h4><span className="dc-faculty-count">{invites.length}</span></div>
        <div className="dc-faculty-history-tools" role="group" aria-label="Invitation history cleanup">
          <button type="button" disabled={busy} onClick={() => {setCleanupScope('revoked');setCleanupConfirmation('');}}><Trash2 size={14}/> Delete revoked history</button>
          <button type="button" disabled={busy} onClick={() => {setCleanupScope('completed');setCleanupConfirmation('');}}><Trash2 size={14}/> Clear completed history</button>
        </div>
        <p className="dc-faculty-help">The recipient—not the admin—must accept the invitation link.</p><div className="space-y-2">{invites.length ? invites.map((invite) => <div key={invite.id} className="border-2 border-outline-variant p-3 text-xs"><div className="flex justify-between gap-3"><strong>{invite.email}</strong><span className={'dc-faculty-invite-status status-' + invite.status}>{inviteStatusLabel(invite.status)}</span></div><p className="text-on-surface-variant mt-1">{invite.status === 'accepted' ? 'Submitted ' + (invite.accepted_at ? new Date(invite.accepted_at).toLocaleDateString() : '') : 'Expires ' + new Date(invite.expires_at).toLocaleDateString()}</p>
          {invitationCanBeResent(invite.status) && <p className="dc-faculty-item-guidance">Awaiting recipient registration. Once email verification and the faculty form are complete, the account will appear in Faculty Management with an Approve action.</p>}
          {invitationCanBeResent(invite.status) && <div className="dc-faculty-invite-actions flex gap-2 mt-3"><button disabled={busy} onClick={() => void invitationAction(invite.id, 'resend')} className="inline-flex items-center gap-1 bg-dc-blue border-2 border-outline-variant px-3 py-2 font-bold uppercase"><RefreshCw className="w-3.5 h-3.5" /> Resend link</button><button disabled={busy} onClick={() => void invitationAction(invite.id, 'revoke')} className="inline-flex items-center gap-1 bg-dc-pink border-2 border-outline-variant px-3 py-2 font-bold uppercase"><XCircle className="w-3.5 h-3.5" /> Revoke</button></div>}</div>) : <p className="text-xs text-on-surface-variant">No invitations yet.</p>}</div></div>

      <div><div className="flex items-center justify-between mb-3"><h4 className="dc-faculty-column-title">Faculty management / approvals</h4><span className="dc-faculty-count">{filteredProfiles.length}</span></div><p className="dc-faculty-help">Approve appears only for registered faculty awaiting review.</p>
        <div className="dc-faculty-approval-filters" role="group" aria-label="Faculty approval status"><div className="grid grid-cols-2 md:grid-cols-5 gap-2">{[['pending','Pending'],['approved','Approved'],['rejected','Rejected'],['suspended','Suspended'],['all','All']].map(([value,label]) => <button key={value} aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)} className={`border-2 border-outline-variant px-3 py-2 text-left font-label-mono text-[9px] uppercase ${statusFilter === value ? 'bg-dc-blue' : 'bg-background'}`}><strong>{value === 'all' ? profiles.length : counts[value] || 0}</strong><span className="block mt-1">{label}</span></button>)}</div></div><div className="dc-faculty-review-items space-y-2">{filteredProfiles.length ? filteredProfiles.map((profile) => <div key={profile.clerk_user_id} className="border-2 border-outline-variant p-3 text-xs"><div className="flex items-start gap-3"><div className="w-10 h-10 shrink-0 border-2 border-outline-variant bg-dc-lavender flex items-center justify-center font-bold overflow-hidden">{profile.profile?.avatar ? <img src={profile.profile.avatar} alt="" className="w-full h-full object-cover" /> : <UserRound className="w-4 h-4" />}</div><div className="min-w-0 flex-1"><strong>{profile.profile?.name || profile.employee_id}</strong><p className="text-on-surface-variant mt-1">{profile.designation} · {profile.department}</p><p className="font-label-mono text-[9px] uppercase mt-1">{profile.profile?.email || 'No email'} · {profile.approval_status} · {profile.availability_status || 'available'}</p></div><ShieldCheck className="w-4 h-4 shrink-0" /></div>
        <div className="dc-faculty-review-actions flex flex-wrap gap-2 mt-3">{facultyDecisionsFor(profile.approval_status).map(decision =>
          <button key={decision} type="button" disabled={busy} onClick={() => void decide(profile.clerk_user_id, decision)}
            className={'inline-flex items-center gap-1 border-2 border-outline-variant px-3 py-2 font-bold ' + (decision === 'approve' || decision === 'reinstate' ? 'bg-dc-mint' : decision === 'reject' ? 'bg-dc-pink' : 'bg-dc-yellow')}>
            {decision === 'approve' || decision === 'reinstate' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5"/>}
            {({approve:'Approve access',reject:'Reject',suspend:'Suspend',reinstate:'Reinstate'} as Record<string,string>)[decision]}
          </button>)} <button onClick={() => void loadAudit(profile.clerk_user_id)} className="inline-flex items-center gap-1 bg-background border-2 border-outline-variant px-3 py-2 font-bold uppercase"><History className="w-3.5 h-3.5" /> Audit</button></div>
        {auditId === profile.clerk_user_id && <div className="mt-3 border-t-2 border-outline-variant pt-3 space-y-2">{audit.length ? audit.map((event) => <div key={event.id} className="text-[9px] font-label-mono uppercase"><strong>{event.action}</strong> · {new Date(event.created_at).toLocaleString()}</div>) : <p className="text-[9px] text-on-surface-variant">No audit events.</p>}</div>}
      </div>) : <div className="dc-faculty-empty">
          <ShieldCheck size={22}/>
          <strong>{statusFilter === 'pending' ? 'No faculty applications ready for approval' : 'No faculty records in this state'}</strong>
          <p>{statusFilter === 'pending' ? 'Pending invitations are not pending approvals. The invited faculty member must use the link, verify their email and complete registration first.' : 'Switch the approval filter to see other faculty records.'}</p>
          {statusFilter !== 'all' && <button type="button" onClick={() => setStatusFilter('all')}>View all faculty records <ArrowRight size={14}/></button>}
        </div>}</div></div>
    </div>

    {cleanupScope && <div className="dc-faculty-cleanup-overlay" role="presentation"
      onMouseDown={event => { if (event.target === event.currentTarget && !busy) {setCleanupScope(null);setCleanupConfirmation('');} }}>
      <div className="dc-faculty-cleanup-dialog" role="alertdialog" aria-modal="true" aria-labelledby="dc-faculty-cleanup-title" aria-describedby="dc-faculty-cleanup-description">
        <AlertTriangle size={26} aria-hidden="true"/>
        <h3 id="dc-faculty-cleanup-title">{cleanupScope === 'revoked' ? 'Delete revoked invitation history?' : 'Clear completed invitation history?'}</h3>
        <p id="dc-faculty-cleanup-description">
          {cleanupScope === 'revoked'
            ? 'Permanently delete revoked invitation records.'
            : 'Permanently delete revoked, expired and accepted invitation records.'}
          {' '}Live pending invitations, registered faculty accounts and protected audit logs will be retained.
          This cannot be undone.
        </p>
        <label htmlFor="dc-faculty-cleanup-confirm">To confirm, type <strong>{invitationHistoryConfirmation(cleanupScope)}</strong></label>
        <input id="dc-faculty-cleanup-confirm" value={cleanupConfirmation} autoFocus
          autoComplete="off" onChange={event => setCleanupConfirmation(event.target.value)}
          onKeyDown={event => { if (event.key === 'Escape' && !busy) {setCleanupScope(null);setCleanupConfirmation('');} }}
          placeholder={invitationHistoryConfirmation(cleanupScope)} />
        <div className="dc-faculty-cleanup-buttons">
          <button type="button" disabled={busy} onClick={() => {setCleanupScope(null);setCleanupConfirmation('');}}>Cancel</button>
          <button type="button" className="is-destructive" disabled={busy || cleanupConfirmation !== invitationHistoryConfirmation(cleanupScope)}
            onClick={() => void removeInvitationHistory()}><Trash2 size={16}/>{busy ? 'Clearing...' : 'Permanently clear'}</button>
        </div>
      </div>
    </div>}
  </section>;
};
