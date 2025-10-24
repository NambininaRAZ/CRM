import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';

async function getDashboardData(userId) {
  // Nombre total de contacts
  const contactCount = await prisma.contact.count({
    where: { userId }
  });

  // Date actuelle
  const now = new Date();
  
  // Activités en retard
  const lateActivitiesCount = await prisma.activity.count({
    where: {
      userId,
      date: { lt: now },
      status: 'TODO'
    }
  });

  // Activités à venir dans les 7 prochains jours
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);
  
  const upcomingActivitiesCount = await prisma.activity.count({
    where: {
      userId,
      date: {
        gte: now,
        lte: nextWeek
      },
      status: 'TODO'
    }
  });

  // Données pour le graphique des 14 derniers jours
  const twoWeeksAgo = new Date(now);
  twoWeeksAgo.setDate(now.getDate() - 14);
  
  const activities = await prisma.activity.findMany({
    where: {
      userId,
      date: {
        gte: twoWeeksAgo,
        lte: now
      }
    },
    select: {
      date: true
    }
  });

  // Formater les données pour le graphique
  const activityByDay = {};
  
  // Initialiser tous les jours avec 0 activités
  for (let i = 0; i < 14; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    activityByDay[dateString] = 0;
  }
  
  // Compter les activités par jour
  activities.forEach(activity => {
    const dateString = activity.date.toISOString().split('T')[0];
    if (activityByDay[dateString] !== undefined) {
      activityByDay[dateString]++;
    }
  });

  return {
    contactCount,
    lateActivitiesCount,
    upcomingActivitiesCount,
    activityByDay: Object.entries(activityByDay)
      .sort(([dateA], [dateB]) => new Date(dateA) - new Date(dateB))
      .map(([date, count]) => ({ date, count }))
  };
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/login');
  }

  const dashboardData = await getDashboardData(session.user.id);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Tableau de bord</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* KPI: Nombre de contacts */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-gray-500 text-sm font-medium mb-2">Total Contacts</h2>
          <p className="text-3xl font-bold text-gray-900">{dashboardData.contactCount}</p>
        </div>
        
        {/* KPI: Activités en retard */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-gray-500 text-sm font-medium mb-2">Activités en retard</h2>
          <p className="text-3xl font-bold text-red-600">{dashboardData.lateActivitiesCount}</p>
        </div>
        
        {/* KPI: Activités à venir */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-gray-500 text-sm font-medium mb-2">Activités à venir (7 jours)</h2>
          <p className="text-3xl font-bold text-blue-600">{dashboardData.upcomingActivitiesCount}</p>
        </div>
      </div>
      
      {/* Graphique */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-gray-500 text-sm font-medium mb-4">Activités par jour (14 derniers jours)</h2>
        <div className="h-64">
          {/* Graphique simple en HTML/CSS */}
          <div className="flex h-48 items-end space-x-2">
            {dashboardData.activityByDay.map(({ date, count }) => {
              const height = count > 0 ? (count / Math.max(...dashboardData.activityByDay.map(d => d.count)) * 100) : 0;
              return (
                <div key={date} className="flex flex-col items-center flex-1">
                  <div 
                    className="w-full bg-blue-500 rounded-t" 
                    style={{ height: `${height}%` }}
                  ></div>
                  <div className="text-xs mt-2 transform -rotate-45 origin-top-left">
                    {new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}