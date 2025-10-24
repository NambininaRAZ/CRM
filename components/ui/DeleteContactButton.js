'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function DeleteContactButton({ contactId, className = '' }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (isDeleting) return;
    const confirmed = window.confirm('Confirmer la suppression de ce contact ?');
    if (!confirmed) return;

    try {
      setIsDeleting(true);
      const response = await fetch(`/api/contacts/${contactId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Erreur lors de la suppression');
      }

      router.push('/contacts?deleted=1');
      router.refresh();
    } catch (err) {
      alert(err.message || 'Erreur lors de la suppression');
      setIsDeleting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className={`text-red-600 hover:text-red-900 ${isDeleting ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {isDeleting ? 'Suppression…' : 'Supprimer'}
    </button>
  );
}