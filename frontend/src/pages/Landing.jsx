import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ThemeToggle } from '../Theme.jsx';

const equipment = [
  { name: 'Oscilloscope', category: 'Electronics lab', time: '09:00 — 10:30', state: 'Available', tone: 'green' },
  { name: '3D printer', category: 'Prototyping', time: '10:30 — 12:00', state: 'In use', tone: 'blue' },
  { name: 'Camera kit', category: 'Media room', time: '12:00 — 13:00', state: 'Available', tone: 'green' },
];

export default function Landing() {
  const { user } = useAuth();
  const primaryHref = user ? '/equipment' : '/register';
  const primaryLabel = user ? 'Browse equipment' : 'Get started';

  return (
    <main className="landing">
      <header className="landing-nav">
        <Link className="landing-brand" to="/">
          <span className="brand-mark" aria-hidden="true">Q</span>
          QueueLess
        </Link>
        <nav className="landing-links" aria-label="Main">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
        </nav>
        <div className="landing-actions">
          <ThemeToggle />
          {user ? (
            <Link className="landing-signin" to="/bookings">My bookings</Link>
          ) : (
            <Link className="landing-signin" to="/login">Log in</Link>
          )}
          <Link className="btn landing-nav-cta" to={primaryHref}>{primaryLabel}</Link>
        </div>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span /> The lab, in sync</span>
          <h1>Good ideas need the <span>right tools.</span></h1>
          <p className="hero-description">
            Find the equipment you need, see when it’s free, and reserve your time.
            No paper sign-up sheets. No crossed wires.
          </p>
          <div className="hero-actions">
            <Link className="btn hero-cta" to={primaryHref}>
              {primaryLabel}
              <span aria-hidden="true">→</span>
            </Link>
            {!user && <Link className="hero-secondary" to="/login">Already have an account? Log in</Link>}
          </div>
          <div className="hero-proof">
            <span className="proof-icon" aria-hidden="true">✓</span>
            <span>One clear schedule for your whole lab</span>
          </div>
        </div>

        <div className="hero-visual" aria-label="Example equipment availability schedule">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="schedule-card">
            <div className="schedule-top">
              <div>
                <span className="schedule-kicker">YOUR LAB, AT A GLANCE</span>
                <h2>Today’s availability</h2>
              </div>
              <span className="schedule-date">TUE, 14 MAY</span>
            </div>
            <div className="schedule-timeline" aria-hidden="true">
              <span>9 AM</span><span>10 AM</span><span>11 AM</span><span>12 PM</span>
            </div>
            <div className="schedule-items">
              {equipment.map((item) => (
                <div className="schedule-item" key={item.name}>
                  <div className="schedule-item-info">
                    <span className={`equipment-dot ${item.tone}`} />
                    <div><strong>{item.name}</strong><small>{item.category}</small></div>
                  </div>
                  <div className="schedule-item-booking">
                    <span className={`availability ${item.tone}`}>{item.state}</span>
                    <small>{item.time}</small>
                  </div>
                </div>
              ))}
            </div>
            <div className="schedule-footer">
              <span className="live-dot" /> A little more time for making
            </div>
          </div>
          <div className="floating-note">
            <span className="floating-check" aria-hidden="true">✓</span>
            <span><strong>Slot reserved</strong><small>You’re all set</small></span>
          </div>
          <span className="visual-spark spark-one" aria-hidden="true">✳</span>
          <span className="visual-spark spark-two" aria-hidden="true">✳</span>
        </div>
      </section>

      <section className="landing-strip" aria-label="QueueLess benefits">
        <span>Made for shared spaces</span>
        <i />
        <span>Clear availability</span>
        <i />
        <span>Fair, conflict-free booking</span>
      </section>

      <section className="landing-features" id="features">
        <div className="landing-section-heading">
          <span className="eyebrow">Less waiting, more doing</span>
          <h2>Your next project starts with a free slot.</h2>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon feature-icon-green" aria-hidden="true">⌕</span>
            <h3>Find what you need</h3>
            <p>Browse shared lab equipment and check its schedule before you make the trip.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-blue" aria-hidden="true">◷</span>
            <h3>Pick your time</h3>
            <p>Choose an open slot that works for you. Conflicting bookings are caught automatically.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-olive" aria-hidden="true">↗</span>
            <h3>Get on with making</h3>
            <p>See your requests and upcoming reservations together, all in one place.</p>
          </article>
        </div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div>
          <span className="eyebrow">A better way to share</span>
          <h2>Three steps from idea to checked out.</h2>
        </div>
        <ol className="steps-list">
          <li><span>01</span><div><strong>Explore</strong><p>Find the equipment your project needs.</p></div></li>
          <li><span>02</span><div><strong>Reserve</strong><p>Choose an available time and send a request.</p></div></li>
          <li><span>03</span><div><strong>Make it happen</strong><p>Once approved, pick it up and get to work.</p></div></li>
        </ol>
      </section>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/">
          <span className="brand-mark" aria-hidden="true">Q</span>
          QueueLess
        </Link>
        <span>More making. Less waiting.</span>
        <Link to={primaryHref}>{user ? 'Browse equipment' : 'Create your account'} <span aria-hidden="true">→</span></Link>
      </footer>
    </main>
  );
}
