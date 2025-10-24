import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export default async function Home() {
  const session = await getServerSession(authOptions);
  
  // Si l'utilisateur est connecté, rediriger vers le tableau de bord
  if (session) {
    redirect('/dashboard');
  }
  
  // Sinon, rediriger vers la page de connexion
  redirect('/login');


}
