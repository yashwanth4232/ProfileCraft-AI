import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chrome } from 'lucide-react';
import Button from './Button';
import useAuth from '../hooks/useAuth';

export default function GoogleSignInButton({ className = '' }) {
  const navigate = useNavigate();
  const { signInWithGoogle } = useAuth();
  const [error, setError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignIn = async () => {
    setError('');
    setIsSigningIn(true);

    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (signInError) {
      setError(signInError.message);
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className={className}>
      <Button onClick={handleSignIn} disabled={isSigningIn}>
        <Chrome className="h-4 w-4" aria-hidden="true" />
        {isSigningIn ? 'Signing in...' : 'Sign In with Google'}
      </Button>
      {error ? <p className="mt-3 max-w-sm text-sm text-red-200">{error}</p> : null}
    </div>
  );
}
