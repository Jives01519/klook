import React, { useState } from 'react';
import logoDark from '@/assets/logo.png';
import { useNavigate, useLocation, Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Eye, EyeOff, Mail, Lock, ArrowLeft } from 'lucide-react';
import FloatingSupport from '@/components/FloatingSupport';
import { hasAdminAccess, type LoginPortal } from '@/lib/userStore';

export default function SignIn() {
  const [identifier, setIdentifier] = useState(() => localStorage.getItem('bt_last_identifier') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const { login, logout, isAuthenticated, isAuthReady, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const rejectedSession = React.useRef(false);
  const portal: LoginPortal = location.pathname === '/admin.html' ? 'admin' : 'user';
  const rawNext = searchParams.get('next');
  const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;

  React.useEffect(() => {
    if (!isAuthReady || !isAuthenticated || !user) {
      rejectedSession.current = false;
      return;
    }

    const hasAdminRole = hasAdminAccess(user.email, user.role);
    if ((portal === 'admin') === hasAdminRole) {
      if (portal === 'admin') {
        navigate('/admin', { replace: true });
        return;
      }
      if (next) {
        window.location.href = next;
        return;
      }
      navigate('/dashboard', { replace: true });
      return;
    }

    if (!rejectedSession.current) {
      rejectedSession.current = true;
      const message = portal === 'admin'
        ? 'Regular accounts must use the standard sign-in page.'
        : 'Admin accounts must sign in at /admin.html.';
      void logout().then(() => {
        setAuthError(message);
        toast.error(message);
      });
    }
  }, [isAuthReady, isAuthenticated, user, navigate, next, portal, logout]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setAuthError('');
    try {
      const result = await login(identifier, password, portal);
      if (result.success) {
        try {
          localStorage.setItem('bt_last_identifier', identifier);
          localStorage.removeItem('bt_last_password');
        } catch {}
        toast.success('Welcome back!');
      } else {
        const message = result.error || 'Wrong password';
        setAuthError(message);
        toast.error(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bt-app-theme min-h-screen flex flex-col items-center justify-center bg-background px-4 text-foreground">
      {/* Back Button */}
      <div className="w-full max-w-md mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="font-bold text-sm gap-1.5 hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4 stroke-[3]" />
          Back
        </Button>
      </div>

      {/* Card Box */}
      <div className="w-full max-w-md rounded-2xl border-2 border-border bg-card shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <img src={logoDark} alt="BlueTuskr" className="h-16 object-contain mx-auto" />
          <p className="text-sm font-bold text-muted-foreground tracking-wide uppercase">Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="identifier" className="text-sm font-extrabold text-foreground tracking-wide">Email or Username</Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground stroke-[2.5]" />
              <Input
                id="identifier"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="Enter your email or username"
                className="pl-11 h-12 text-base font-semibold border-2 border-border rounded-xl placeholder:font-normal placeholder:text-muted-foreground/60"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-extrabold text-foreground tracking-wide">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground stroke-[2.5]" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pl-11 pr-11 h-12 text-base font-semibold border-2 border-border rounded-xl placeholder:font-normal placeholder:text-muted-foreground/60"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-5 w-5 stroke-[2.5]" /> : <Eye className="h-5 w-5 stroke-[2.5]" />}
              </button>
            </div>
          </div>

          {authError && <p role="alert" className="text-center text-sm font-semibold text-destructive">{authError}</p>}

          <Button type="submit" disabled={isSubmitting} className="w-full h-12 text-base font-black tracking-wide rounded-xl shadow-lg">
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-center text-sm font-bold text-muted-foreground">
          Don't have an account?{' '}
          <Link to="/signup" className="text-primary font-extrabold hover:underline">Sign Up</Link>
        </p>
      </div>
      <FloatingSupport />
    </div>
  );
}
