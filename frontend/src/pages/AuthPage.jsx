import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { user, login, signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (isSignup && !USERNAME_RE.test(form.username.trim())) next.username = 'Use 3-20 letters, numbers or underscores.';
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.password.length < 6) next.password = 'Use at least 6 characters.';
    return next;
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      if (isSignup) await signup({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      else await login({ email: form.email.trim(), password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      else setFormError(err.message);
      if (err.status === 409 || err.status === 401) setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (name, label, props) => (
    <label className="field">
      <span>{label}</span>
      <input name={name} value={form[name]} onChange={set(name)} aria-invalid={Boolean(errors[name])} {...props} />
      {errors[name] && <small className="field-error">{errors[name]}</small>}
    </label>
  );

  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{isSignup ? 'Join the conversation in under a minute.' : 'Log in to post, like and comment.'}</p>

        {formError && <div className="form-error" role="alert">{formError}</div>}

        {isSignup && field('username', 'Username', { autoComplete: 'username', maxLength: 20, autoFocus: true })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', autoFocus: !isSignup })}
        <label className="field">
          <span>Password</span>
          <div className="password">
            <input
              name="password"
              type={show ? 'text' : 'password'}
              value={form.password}
              onChange={set('password')}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              aria-invalid={Boolean(errors.password)}
            />
            <button type="button" className="link-btn" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
          </div>
          {errors.password && <small className="field-error">{errors.password}</small>}
        </label>

        <button className="btn btn-primary wide" disabled={busy}>
          {busy ? 'Please wait...' : isSignup ? 'Sign up' : 'Log in'}
        </button>

        <p className="switch muted">
          {isSignup ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
