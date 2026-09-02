import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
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
    setLoading(true); setError('');
    try {
      // 1. Sign in with Firebase Client SDK — this validates email + password
      const credential = await signInWithEmailAndPassword(auth, form.email, form.password);

      // 2. Get the Firebase ID token to authenticate server requests
      const idToken = await credential.user.getIdToken();

      // 3. Fetch our extended profile (name, phone) from the server
      const { data } = await axios.post('/api/auth/login', {}, {
        headers: { Authorization: `Bearer ${idToken}` },
      });

      login(data.user, idToken);
      navigate('/dashboard');
    } catch (err) {
      // Map Firebase error codes to friendly messages
      const code = err.code;
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setError('Invalid email or password.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later.');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        setError(err.response?.data?.message || 'Login failed. Please try again.');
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
          <h1 className="heading-1 mb-1">Welcome back</h1>
          <p className="body-sm">Sign in to find or post shared rides.</p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg flex gap-2 animate-fade-in">
            <span className="text-danger text-sm flex-shrink-0">!</span>
            <p className="text-sm text-danger">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label">Email</label>
            <input
              id="login-email"
              type="email" name="email"
              value={form.email} onChange={handleChange}
              placeholder="you@vit.ac.in"
              className="field" required
            />
          </div>
          <div>
            <label className="field-label">Password</label>
            <input
              id="login-password"
              type="password" name="password"
              value={form.password} onChange={handleChange}
              placeholder="••••••••"
              className="field" required
            />
          </div>
          <button
            id="login-submit-btn"
            type="submit" disabled={loading}
            className="btn-primary w-full py-2.5 mt-2"
          >
            {loading
              ? <><span className="w-4 h-4 border-2 border-cream-400 border-t-cream-50 rounded-full animate-spin" /> Signing in…</>
              : 'Sign in →'}
          </button>
        </form>

        <p className="text-sm text-ink-500 text-center mt-6">
          No account?{' '}
          <Link to="/register" className="text-ink-900 font-medium underline underline-offset-2 hover:opacity-70 transition-opacity">
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  );
}
