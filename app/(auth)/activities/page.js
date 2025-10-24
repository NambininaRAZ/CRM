import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';

async function getActivities(userId, status = '', type = '') {
  const where = { userId };
  
  // Ajouter le filtre par statut si présent
  if (status) {
    where.status = status;
  }
  
  // Ajouter le filtre par type si présent
  if (type) {
    where.type = type;
  }
  
  return prisma.activity.findMany({
    where,
    include: {
      contact: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    },
    orderBy: {
      date: 'desc'
    }
  });
}

export default async function ActivitiesPage({ searchParams }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/login');
  }
  
  const params = await searchParams;
  const statusFilter = params?.status || '';
  const typeFilter = params?.type || '';
  
  const activities = await getActivities(session.user.id, statusFilter, typeFilter);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Activités</h1>
      
      {/* Filtres */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="w-full md:w-64">
            <form action="/activities" method="GET">
              <select
                name="status"
                defaultValue={statusFilter}
                className="w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Tous les statuts</option>
                <option value="TODO">À faire</option>
                <option value="DONE">Terminé</option>
                <option value="CANCELLED">Annulé</option>
              </select>
              {typeFilter && (
                <input type="hidden" name="type" value={typeFilter} />
              )}
              <button type="submit" className="mt-2 w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">Filtrer</button>
            </form>
          </div>
          
          <div className="w-full md:w-64">
            <form action="/activities" method="GET">
              <select
                name="type"
                defaultValue={typeFilter}
                className="w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Tous les types</option>
                <option value="CALL">Appel</option>
                <option value="MEETING">Rendez-vous</option>
                <option value="EMAIL">Email</option>
                <option value="TASK">Tâche</option>
              </select>
              {statusFilter && (
                <input type="hidden" name="status" value={statusFilter} />
              )}
              <button type="submit" className="mt-2 w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">Filtrer</button>
            </form>
          </div>
        </div>
      </div>
      
      {/* Liste des activités */}
      {activities.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-500 mb-4">Aucune activité trouvée</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="divide-y divide-gray-200">
            {activities.map((activity) => {
              // Déterminer la couleur en fonction du statut
              let statusColor = 'gray';
              if (activity.status === 'TODO') {
                const now = new Date();
                const activityDate = new Date(activity.date);
                statusColor = activityDate < now ? 'red' : 'blue';
              } else if (activity.status === 'DONE') {
                statusColor = 'green';
              }
              
              return (
                <div key={activity.id} className="p-6 hover:bg-gray-50">
                  <div className="flex justify-between">
                    <div>
                      <h3 className="font-medium text-lg">{activity.title}</h3>
                      <p className="text-sm text-gray-500">
                        {new Date(activity.date).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    <div className="flex items-center">
                      <span 
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${statusColor}-100 text-${statusColor}-800 mr-2`}
                      >
                        {activity.status === 'TODO' ? 'À faire' : activity.status === 'DONE' ? 'Terminé' : 'Annulé'}
                      </span>
                      <span 
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        {activity.type}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-2">
                    <Link 
                      href={`/contacts/${activity.contact.id}`}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      {activity.contact.name}
                    </Link>
                    {activity.contact.email && (
                      <span className="text-sm text-gray-500 ml-2">{activity.contact.email}</span>
                    )}
                  </div>
                  
                  {activity.notes && (
                    <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">{activity.notes}</p>
                  )}
                  
                  <div className="mt-4 flex justify-end space-x-2">
                    <Link 
                      href={`/activities/${activity.id}/edit`} 
                      className="text-indigo-600 hover:text-indigo-900 text-sm"
                    >
                      Modifier
                    </Link>
                    {activity.status === 'TODO' && (
                      <Link 
                        href={`/activities/${activity.id}/complete`} 
                        className="text-green-600 hover:text-green-900 text-sm"
                      >
                        Marquer comme terminé
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}