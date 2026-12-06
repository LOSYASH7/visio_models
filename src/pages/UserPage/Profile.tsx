import type { User } from '../../types/user';
import { Profile } from '../../components/Profile/Profile'

interface ProfilePageProps {
  user: User | null;
  onLogout: () => void;
}

export const ProfilePage = ({ user, onLogout }: ProfilePageProps) => {
  return (
    <>  
      <Profile user={user} onLogout={onLogout} />
    </>
  )
}

export default ProfilePage;