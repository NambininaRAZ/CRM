'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';

export default function ContactDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [contact, setContact] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Redirection gérée dans useEffect pour éviter les net::ERR_ABORTED
  // (ne pas appeler router.push pendant le rendu)
  // Voir useEffect ci-dessous
+  // Redirection gérée dans useEffect pour éviter les net::ERR_ABORTED
+  // (ne pas appeler router.push pendant le rendu)
+  // Voir useEffect ci-dessous
  useEffect(() => {
    if (status === 'authenticated' && id) {
      const fetchContact = async () => {
        try {
          const response = await fetch(`/api/contacts/${id}`);
          if (!response.ok) {
            throw new Error('Contact non trouvé');
          }
          const data = await response.json();
          setContact(data);
          setIsLoading(false);
        } catch (error) {
          setError(error.message);
          setIsLoading(false);
        }
      };
      fetchContact();
    }
  }, [id, status]);

  // Afficher un indicateur de chargement
  if (status === 'loading' || isLoading) {
    return <div className="flex justify-center items-center h-64">Chargement...</div>;
  }

  // Afficher un message d'erreur si le contact n'a pas pu être chargé
  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">{error}</p>
            <div className="mt-2">
              <Link 
                href="/contacts" 
                className="text-red-700 hover:text-red-600 underline"
              >
                Retour à la liste des contacts
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`/api/contacts/${id}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Erreur lors de l'upload");
      }

      const data = await response.json();
      setContact(data.contact);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteFile = async () => {
    setIsUploading(true);
    setError('');

    try {
      const response = await fetch(`/api/contacts/${id}/upload`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors de la suppression');
      }

      const data = await response.json();
      setContact(data.contact);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteContact = async () => {
    setIsDeleting(true);
    setError('');

    try {
      const response = await fetch(`/api/contacts/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors de la suppression');
      }

      router.push('/contacts?deleted=1');
      router.refresh();
    } catch (error) {
      setError(error.message);
      setIsDeleting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityTypeLabel = (type) => {
    const types = {
      CALL: 'Appel',
      EMAIL: 'Email',
      MEETING: 'Réunion'
    };
    return types[type] || type;
  };

  const getStatusLabel = (status) => {
    const statuses = {
      TODO: 'À faire',
      DONE: 'Terminé',
      LATE: 'En retard'
    };
    return statuses[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      TODO: 'bg-yellow-100 text-yellow-800',
      DONE: 'bg-green-100 text-green-800',
      LATE: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Détails du contact</h1>
        <div className="flex gap-2">
          <Link 
            href="/contacts" 
            className="text-gray-600 hover:text-gray-900"
          >
            Retour à la liste
          </Link>
          <Link 
            href={`/contacts/${id}/edit`} 
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Modifier
          </Link>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            Supprimer
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informations du contact */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Informations</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nom</label>
                <p className="mt-1 text-sm text-gray-900">{contact?.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="mt-1 text-sm text-gray-900">{contact?.email || '-'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Téléphone</label>
                <p className="mt-1 text-sm text-gray-900">{contact?.phone || '-'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Entreprise</label>
                <p className="mt-1 text-sm text-gray-900">{contact?.company || '-'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Poste</label>
                <p className="mt-1 text-sm text-gray-900">{contact?.position || contact?.jobTitle || '-'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tags</label>
                <div className="mt-1 flex flex-wrap gap-1">
                  {contact?.tags?.map(tag => (
                    <span 
                      key={tag.id} 
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {contact?.notes && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{contact.notes}</p>
              </div>
            )}
          </div>

          {/* Activités liées */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Activités liées ({contact?.activities?.length || 0})</h2>
            {contact?.activities?.length > 0 ? (
              <div className="space-y-4">
                {contact.activities.map((activity) => (
                  <div key={activity.id} className="border-l-4 border-blue-500 pl-4 py-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium text-gray-900">{activity.title}</h3>
                        <p className="text-sm text-gray-600">
                          {getActivityTypeLabel(activity.type)} • {formatDate(activity.date)}
                        </p>
                        {activity.notes && (
                          <p className="text-sm text-gray-700 mt-1">{activity.notes}</p>
                        )}
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(activity.status)}`}>
                        {getStatusLabel(activity.status)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">Aucune activité liée à ce contact.</p>
            )}
            <div className="mt-4">
              <Link 
                href={`/contacts/${id}/activities/new`}
                className="inline-block bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm"
              >
                Nouvelle activité
              </Link>
            </div>
          </div>
        </div>

        {/* Upload de fichier */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Fichier joint</h2>
            
            {contact?.imagePath ? (
              <div className="space-y-4">
                <div className="border rounded-lg p-4">
                  {contact.imagePath.toLowerCase().endsWith('.pdf') ? (
                    <div className="text-center">
                      <svg className="mx-auto h-12 w-12 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                      </svg>
                      <p className="mt-2 text-sm text-gray-600">Document PDF</p>
                      <a 
                        href={contact.imagePath} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Ouvrir le fichier
                      </a>
                    </div>
                  ) : (
                    <div className="text-center">
                      <Image 
                        src={contact.imagePath} 
                        alt="Fichier du contact" 
                        width={200} 
                        height={200} 
                        className="mx-auto rounded-lg object-cover"
                      />
                      <a 
                        href={contact.imagePath} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Voir en grand
                      </a>
                    </div>
                  )}
                </div>
                <button
                  onClick={handleDeleteFile}
                  disabled={isUploading}
                  className="w-full bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 text-sm"
                >
                  {isUploading ? 'Suppression...' : 'Supprimer le fichier'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">Aucun fichier joint</p>
                <div>
                  <label className="block">
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
                    />
                  </label>
                  <p className="mt-1 text-xs text-gray-500">
                    JPG, PNG ou PDF (max 5MB)
                  </p>
                </div>
                {isUploading && (
                  <p className="text-sm text-blue-600">Upload en cours...</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de confirmation de suppression */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-lg leading-6 font-medium text-gray-900 mt-2">Supprimer le contact</h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Êtes-vous sûr de vouloir supprimer ce contact ? Cette action est irréversible et supprimera également toutes les activités liées.
                </p>
              </div>
              <div className="flex gap-4 px-4 py-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleDeleteContact}
                  disabled={isDeleting}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50"
                >
                  {isDeleting ? 'Suppression...' : 'Supprimer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}