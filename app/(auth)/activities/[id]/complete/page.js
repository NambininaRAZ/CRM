'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function CompleteActivityPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { id } = useParams();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Vérifier l'authentification
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  // Charger les données de l'activité
  useEffect(() => {
    if (status === 'authenticated' && id) {
      const fetchActivity = async () => {
        try {
          const response = await fetch(`/api/activities/${id}`);
          
          if (!response.ok) {
            throw new Error('Impossible de charger les données de l\'activité');
          }
          
          const data = await response.json();
          
          // Vérifier si l'activité est déjà terminée
          if (data.status === 'DONE') {
            setError('Cette activité est déjà marquée comme terminée');
          }
          
          setActivity(data);
          setLoading(false);
        } catch (err) {
          console.error('Erreur lors du chargement de l\'activité:', err);
          setError('Impossible de charger les données de l\'activité');
          setLoading(false);
        }
      };
      
      fetchActivity();
    }
  }, [status, id]);

  const handleComplete = async () => {
    try {
      setIsSubmitting(true);
      
      const response = await fetch(`/api/activities/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'DONE' }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors de la mise à jour de l\'activité');
      }
      
      // Rediriger vers la page de détail du contact
      router.push(`/contacts/${activity.contactId}`);
      router.refresh();
    } catch (err) {
      console.error('Erreur lors de la mise à jour:', err);
      setError(err.message || 'Une erreur est survenue lors de la mise à jour');
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto mt-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
          <strong className="font-bold">Erreur: </strong>
          <span className="block sm:inline">{error}</span>
        </div>
        <button
          onClick={handleCancel}
          className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
        >
          Retour
        </button>
      </div>
    );
  }

  if (!activity) {
    return <div>Activité non trouvée</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Marquer l'activité comme terminée</h1>
      
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-xl font-semibold mb-4">{activity.title}</h2>
        
        <div className="mb-4">
          <p className="text-gray-600">Type: <span className="font-medium">{activity.type}</span></p>
        </div>
        
        <div className="mb-4">
          <p className="text-gray-600">Date: <span className="font-medium">
            {new Date(activity.date).toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span></p>
        </div>
        
        {activity.notes && (
          <div className="mb-4">
            <p className="text-gray-600">Notes:</p>
            <p className="whitespace-pre-line">{activity.notes}</p>
          </div>
        )}
        
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Êtes-vous sûr de vouloir marquer cette activité comme terminée ? Cette action ne peut pas être annulée.
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleComplete}
            disabled={isSubmitting}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
          >
            {isSubmitting ? 'En cours...' : 'Marquer comme terminé'}
          </button>
        </div>
      </div>
    </div>
  );
}