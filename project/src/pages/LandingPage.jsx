import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState, useRef } from 'react';

const STATS = [
  { value: '₹120+', label: 'Average savings per trip' },
  { value: '40%', label: 'Reduction in gate congestion' },
  { value: '3×', label: 'Faster ride coordination' },
  { value: '500+', label: 'Students on platform' },
];

const FEATURES = [
  {
    tag: 'Cost Splitting',
    title: 'Share fares, not just rides',
    body: 'Post or join Auto and Cab rides to any destination. Every seat you fill slashes everyone\'s cost proportionally.',
  },
  {
    tag: 'Smart Matching',
    title: 'Searchable, structured board',
    body: 'Filter by destination and date instead of scrolling chaotic group chats. Find the right ride in seconds.',
  },
  {
    tag: 'Privacy First',
    title: 'Contacts disclosed after joining',
    body: 'Phone numbers are only visible to confirmed members of each ride group — not publicly listed.',
  },
  {
    tag: 'Live Updates',
    title: 'Real-time seat tracking',
    body: 'Rides auto-expire once departed. Seat availability updates instantly as students join.',
  },
];

const DESTINATIONS = [
  'Katpadi Railway Station',
  'Chennai Airport',
  'Vellore Bus Stand',
  'Arakkonam Station',
  'Bangalore Bus Stand',
];

function AnimatedCount({ target, duration = 1800 }) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  const done = useRef(false);
  const num = parseInt(target.replace(/\D/g, '')) || 0;
  const pre = target.match(/^[^\d]*/)[0];
  const suf = target.match(/[^\d]*$/)[0];

  useEffect(() => {
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done.current) {
        done.current = true;
        let start;
        const tick = (ts) => {
          if (!start) start = ts;
          const p = Math.min((ts - start) / duration, 1);
          setVal(Math.floor(p * num));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.5 });
    if (ref.current) ob.observe(ref.current);
    return () => ob.disconnect();
  }, [num, duration]);

  return <span ref={ref}>{pre}{val}{suf}</span>;
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [destIdx, setDestIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setDestIdx(i => (i + 1) % DESTINATIONS.length), 2800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen bg-cream-200">

      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="bg-dot-grid pt-32 pb-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-center lg:gap-16">

          {/* Left — copy */}
          <div className="flex-1 min-w-0">
            {/* Eyebrow */}
            <div className="flex items-center gap-2 mb-8 animate-fade-in">
              <span className="mono-tag border border-cream-400 rounded-full px-3 py-1 bg-cream-300">
                VIT Vellore · Campus Transit
              </span>
            </div>

            {/* Headline */}
            <h1 className="heading-display mb-6 animate-slide-up">
              Share the ride.<br />
              Split the fare.<br />
              <span className="text-ink-500">Leave together.</span>
            </h1>

            <p className="body-lg max-w-xl mb-4 text-ink-700">
              SplitFare connects students heading to the same destination —
              reducing travel costs, gate congestion, and last-minute scrambles.
            </p>

            {/* Rotating destination preview */}
            <div className="flex items-center gap-2 mb-10">
              <span className="body-sm">Next rides to</span>
              <div className="border border-cream-400 rounded-md px-3 py-1 bg-cream-300 min-w-[210px]">
                <span className="text-sm font-medium text-ink-700 transition-all">
                  {DESTINATIONS[destIdx]}
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3">
              {isAuthenticated ? (
                <Link to="/dashboard" className="btn-primary text-sm py-3 px-6">
                  View Live Board →
                </Link>
              ) : (
                <>
                  <Link to="/register" id="hero-register-btn" className="btn-primary text-sm py-3 px-6">
                    Get started — it's free
                  </Link>
                  <Link to="/dashboard" className="btn-secondary text-sm py-3 px-6">
                    Browse rides
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right — demo card */}
          <div className="mt-14 lg:mt-0 flex-shrink-0 w-full max-w-sm lg:max-w-xs xl:max-w-sm">
            <div className="card p-5 shadow-md">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="mono-tag mb-1">Katpadi Railway Station</p>
                  <p className="text-xs text-ink-500">Apr 12, 2026 · 08:30 · Cab Mini</p>
                </div>
                <span className="badge-active"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Active</span>
              </div>
              {/* Seat bars */}
              <div className="flex gap-1 mb-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className={`h-2 flex-1 rounded-full ${i < 2 ? 'bg-ink-900' : 'bg-cream-400'}`} />
                ))}
              </div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs text-ink-500">2 of 4 seats taken</span>
                <button className="btn-primary text-xs py-1.5 px-3">+ Join</button>
              </div>
              {/* Mini member list */}
              <div className="border-t border-cream-400 pt-3 space-y-2">
                {['Priya M.', 'Arjun K.'].map((name, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-ink-900 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-cream-100 text-[8px] font-black">{name[0]}</span>
                    </div>
                    <span className="text-xs text-ink-600">{name}</span>
                    <span className="ml-auto text-[10px] text-ink-400">joined</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs text-ink-500 mt-2.5 pl-1">↑ Live ride card preview</p>
          </div>

        </div>
      </section>

      {/* ── STATS ────────────────────────────────────────── */}
      <section className="bg-lined border-y border-cream-400 bg-cream-300 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl font-black text-ink-900 mb-1 tabular-nums">
                <AnimatedCount target={s.value} />
              </div>
              <p className="text-xs text-ink-500 leading-snug">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────── */}
      <section className="section">
        <div className="container-inner">
          <div className="mb-12">
            <p className="mono-tag mb-2">Why SplitFare</p>
            <h2 className="heading-1 max-w-lg">Built specifically for how campus travel actually works.</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {FEATURES.map((f, i) => (
              <div key={i} className="card-hover p-7">
                <span className="chip mb-4 inline-flex">{f.tag}</span>
                <h3 className="heading-3 mb-2">{f.title}</h3>
                <p className="body-sm">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────── */}
      <section className="bg-lined bg-cream-300 border-y border-cream-400 section">
        <div className="container-inner">
          <div className="mb-12">
            <p className="mono-tag mb-2">Process</p>
            <h2 className="heading-1">Three steps, done.</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '01', title: 'Create an account', body: 'Sign up with your email and phone number. Takes under a minute.' },
              { step: '02', title: 'Post or join a ride', body: 'Heading somewhere? Post it. See a matching ride? Join in one click.' },
              { step: '03', title: 'Coordinate & go', body: "Once you're in, contact details are shared only within your ride group." },
            ].map((s, i) => (
              <div key={i} className="flex gap-5">
                <span className="text-5xl font-black text-cream-400 leading-none select-none flex-shrink-0">{s.step}</span>
                <div className="pt-1">
                  <h3 className="heading-3 mb-1.5">{s.title}</h3>
                  <p className="body-sm">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ───────────────────────────────────── */}
      <section className="section">
        <div className="container-inner">
          <div className="card p-10 sm:p-14 flex flex-col sm:flex-row sm:items-center justify-between gap-8">
            <div>
              <h2 className="heading-1 mb-2">Ready to save on your next trip?</h2>
              <p className="body-sm">Join hundreds of VIT students already coordinating rides every week.</p>
            </div>
            <div className="flex flex-col gap-2 flex-shrink-0">
              <Link to="/register" className="btn-primary py-3 px-7">Start pooling now →</Link>
              <Link to="/dashboard" className="btn-secondary py-3 px-7 text-center">Browse rides</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────── */}
      <footer className="border-t border-cream-400 py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="SplitFare" className="h-6 w-6 object-contain flex-shrink-0" />
            <span className="text-xs text-ink-500 font-medium">SplitFare</span>
          </div>
          <p className="text-xs text-ink-500">
            © Pranjal Sharma
          </p>
        </div>
      </footer>
    </div>
  );
}
