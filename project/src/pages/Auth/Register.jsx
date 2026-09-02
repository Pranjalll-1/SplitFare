import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 6)       { setError('Password must be at least 6 characters.'); return; }
    setLoading(true); setError('');
    try {
      // 1. Ask the server to create the Firebase Auth user + Firestore profile
      await axios.post('/api/auth/register', {
        name: form.name, email: form.email, phone: form.phone, password: form.password,
      });

      // 2. Sign in on the client to obtain a Firebase ID token
      const credential = await signInWithEmailAndPassword(auth, form.email, form.password);
      const idToken = await credential.user.getIdToken();

      // 3. Store user session
      login(
        { id: credential.user.uid, name: form.name, email: form.email, phone: form.phone },
        idToken
      );
      navigate('/dashboard');
    } catch (err) {
      const code = err.code; // Firebase client errors
      if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists.');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        setError(err.response?.data?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-200 flex items-center justify-center px-4 pt-14">
      <div className="w-full max-w-sm py-12 animate-slide-up">

        {/* Header */}
        <div className="mb-8">
          <Link to="/" className="flex items-center gap-2 mb-8 w-fit">
            <div className="w-6 h-6 bg-ink-900 rounded flex items-center justify-center">
              <span className="text-cream-100 font-black text-[9px]">SF</span>
            </div>
            <span className="text-sm font-semibold text-ink-700">SplitFare</span>
          </Link>
          <h1 className="heading-1 mb-1">Create your account</h1>
          <p className="body-sm">Start splitting fares with campus peers.</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg flex gap-2 animate-fade-in">
            <span className="text-danger text-sm flex-shrink-0">!</span>
            <p className="text-sm text-danger">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label">Full name</label>
            <input id="register-name" type="text" name="name" value={form.name}
              onChange={handleChange} placeholder="Pranjal Sharma" className="field" required />
          </div>
          <div>
            <label className="field-label">Email</label>
            <input id="register-email" type="email" name="email" value={form.email}
              onChange={handleChange} placeholder="pranjal@vit.ac.in" className="field" required />
          </div>
          <div>
            <label className="field-label">
              Phone
              <span className="normal-case font-normal text-ink-500 ml-1">(shared only with ride group)</span>
            </label>
            <input id="register-phone" type="tel" name="phone" value={form.phone}
              onChange={handleChange} placeholder="+91 98765 43210" className="field" required />
          </div>
          <div>
            <label className="field-label">Password</label>
            <input id="register-password" type="password" name="password" value={form.password}
              onChange={handleChange} placeholder="Min. 6 characters" className="field" required />
          </div>
          <div>
            <label className="field-label">Confirm password</label>
            <input id="register-confirm" type="password" name="confirm" value={form.confirm}
              onChange={handleChange} placeholder="Repeat your password" className="field" required />
          </div>

          <button
            id="register-submit-btn"
            type="submit" disabled={loading}
            className="btn-primary w-full py-2.5 mt-2"
          >
            {loading
              ? <><span className="w-4 h-4 border-2 border-cream-400 border-t-cream-50 rounded-full animate-spin" /> Creating account…</>
              : 'Create account →'}
          </button>
        </form>

        <p className="text-sm text-ink-500 text-center mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-ink-900 font-medium underline underline-offset-2 hover:opacity-70 transition-opacity">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
