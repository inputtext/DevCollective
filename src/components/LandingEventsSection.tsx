import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { DevEvent } from '../types';

const API = `${String(import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')}/functions/v1/events`;

const fallbackEvents: DevEvent[] = [
  {
    id: 'tedx-ghrcemn-2026', slug: 'tedx-ghrcemn-2026', title: 'TEDxGHRCEMN 2026', subtitle: 'BEYOND THE DOTS',
    description: 'Ideas. Stories. Perspectives. All on one stage. A day filled with thought-provoking talks, new perspectives, meaningful conversations and ideas worth taking beyond the room.',
    startsAt: '2026-09-09T09:00:00+05:30', endsAt: '2026-09-09T18:00:00+05:30', venue: 'Eklavya Hall, G H Raisoni College of Engineering and Management', city: 'Nagpur', organizer: 'TEDxGHRCEMN',
    registrationUrl: 'https://konfhub.com/tedxghrcemn-82e1c5a4', sourceUrl: 'https://www.tedxghrcemn.site/', ticketInfo: 'Main event passes were listed from ₹399; ticketing and payment were handled by KonfHub.',
    theme: { background: '#050505', foreground: '#FFFFFF', primary: '#E50914', secondary: '#171717', accent: '#FF1A1A' }, speakers: [], coordinators: [], contactInfo: '', createdAt: '2026-09-01T00:00:00+05:30', updatedAt: '2026-09-15T00:00:00+05:30',
  },
  {
    id: 'shree-ganesh-utsav-2026', slug: 'shree-ganesh-utsav-2026', title: 'Shree Ganesh Utsav Celebration 2026', subtitle: 'DEVOTION · DISCIPLINE · TOGETHERNESS',
    description: 'Shree Ganesh Utsav Celebration 2026 at Shraddha Park, Nagpur. Main celebration on 15 September at 10:30 AM, with the campus schedule continuing through 24 September.',
    startsAt: '2026-09-14T11:00:00+05:30', endsAt: '2026-09-24T18:00:00+05:30', venue: 'Shraddha Park', city: 'Nagpur', organizer: 'Team Shree Ganesh Utsav Celebration 2026', registrationUrl: null, sourceUrl: null, ticketInfo: 'College ID card is compulsory for entry.',
    theme: { background: '#F7F0E5', foreground: '#171717', primary: '#5B169D', secondary: '#EEE2D4', accent: '#F36B21' }, speakers: [], coordinators: ['Dr. Vivek Kapur'], contactInfo: 'Shraddha Park, Nagpur', createdAt: '2026-09-16T00:00:00+05:30', updatedAt: '2026-09-16T00:00:00+05:30',
  },
];

const statusOf = (event: DevEvent) => {
  const now = Date.now();
  if (now < new Date(event.startsAt).getTime()) return 'UPCOMING';
  if (now <= new Date(event.endsAt).getTime()) return 'ONGOING';
  return 'PAST';
};
const formatDate = (value: string) => new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));

export const LandingEventsSection: React.FC = () => {
  const { setActiveTab } = useAuth();
  const [events, setEvents] = useState<DevEvent[]>([]);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(API, { cache: 'no-store' });
      if (!response.ok) throw new Error('Events request failed');
      const body = await response.json();
      const next = Array.isArray(body.events) ? body.events as DevEvent[] : [];
      setEvents(next.length ? next : fallbackEvents);
    } catch {
      setEvents(fallbackEvents);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const root = document.querySelector('.dc-public');
    if (!root) return;
    const cflowSection = Array.from(root.querySelectorAll('section')).find((section) => section.textContent?.includes('Understand the flow.'));
    if (!cflowSection?.parentElement) return;

    const slot = document.createElement('div');
    slot.setAttribute('data-dc-landing-events-slot', 'true');
    cflowSection.parentElement.insertBefore(slot, cflowSection.nextElementSibling);
    setPortalTarget(slot);

    return () => {
      setPortalTarget(null);
      slot.remove();
    };
  }, []);

  const featured = useMemo(() => {
    const active = events.filter((event) => statusOf(event) !== 'PAST');
    return active.length ? active : events.slice(0, 3);
  }, [events]);
  const openEvents = () => setActiveTab('events');

  const section = (
    <section className="dc-landing-events" aria-labelledby="dc-landing-events-title" data-gsap-reveal>
      <div className="dc-landing-events-inner">
        <div className="dc-landing-section-heading dc-landing-events-heading">
          <div>
            <h2 id="dc-landing-events-title">See what's happening.</h2>
            <p>Workshops, talks, and campus moments worth being part of. Explore what is coming up or revisit past events.</p>
          </div>
          <button type="button" className="dc-landing-btn-secondary" onClick={openEvents}>Browse events <ArrowRight size={17}/></button>
        </div>
        <div className="dc-landing-event-grid">
          {featured.map(event => <button key={event.id} type="button" className="dc-landing-event-card" onClick={openEvents}>
            <span className="dc-landing-event-status">{statusOf(event) === 'PAST' ? 'Past event' : statusOf(event) === 'ONGOING' ? 'Happening now' : 'Upcoming event'}</span>
            <strong>{event.title}</strong>
            <p>{event.description}</p>
            <span className="dc-landing-event-date"><CalendarDays size={15}/>{formatDate(event.startsAt)}</span>
            <span className="dc-landing-event-venue"><MapPin size={15}/>{event.venue}, {event.city}</span>
            <span className="dc-landing-event-more">View event details <ArrowRight size={16}/></span>
          </button>)}
          {featured.length === 0 && <div className="dc-landing-event-empty">There are no campus events listed yet. Check back for new announcements.</div>}
        </div>
      </div>
    </section>
  );

  return portalTarget ? createPortal(section, portalTarget) : null;
};
