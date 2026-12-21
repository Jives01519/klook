import KlookHeader from '@/components/KlookHeader';
import KlookHomeContent from '@/components/KlookHomeContent';
import { useAuth } from '@/context/AuthContext';

export default function Landing() {
  const { user } = useAuth();

  return (
    <>
      <KlookHeader user={user} />
      <KlookHomeContent
        currentLevel={user?.membership}
        isAuthenticated={!!user}
      />
    </>
  );
}
