import { Link, Navigate } from 'react-router-dom';
import { GraduationCap, ArrowRight } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

export function LandingPage(){
  const { user, profile, loading } = useAuth();
  if (!loading && user && profile?.status === 'approved') {
    return <Navigate to="/hall" replace />;
  }

  return <div className="landing-page">
    <header className="landing-nav">
      <div className="brand"><div className="brand-mark"><GraduationCap size={22}/></div><div><strong>Automation</strong><span>ACADEMY</span></div></div>
      <div className="landing-nav-actions">
        <Link to="/login" className="secondary-button">Sign in</Link>
        <Link to="/register" className="primary-button compact">Request account <ArrowRight size={15}/></Link>
      </div>
    </header>

    <section className="landing-hero">
      <span className="eyebrow">VECTA TECHNOLOGIES</span>
      <h1>Automation Academy</h1>
      <p>A private learning community for the next generation of automation professionals.</p>
    </section>

    <section className="landing-about">
      <h2>What we are</h2>
      <p>Automation Academy is the educational and training arm of Vecta Technologies. We exist to help learners build practical skills in automation and industrial technology — from PLC and HMI programming to Single Chip Technology and Mechatronics.</p>

      <h2>Our aim</h2>
      <p>To make quality automation training accessible, focused, and personal. Approved learners get access to our Main Hall of announcements, course catalogue, and tutoring support — with an administrator reviewing every account before entry.</p>
    </section>

    <section className="landing-cta-block">
      <p>Automation Academy is invite-based. Request an account and an administrator will review your application.</p>
      <Link to="/register" className="primary-button">Request an account <ArrowRight size={17}/></Link>
    </section>

    <footer className="landing-footer">
      <span>© {new Date().getFullYear()} Automation Academy · Vecta Technologies</span>
      <div><Link to="/login">Sign in</Link> · <Link to="/register">Request account</Link></div>
    </footer>
  </div>;
}