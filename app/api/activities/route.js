import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

// GET /api/activities - Récupérer toutes les activités de l'utilisateur
export async function GET(request) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    // Récupérer les paramètres de requête pour le filtrage
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const contactId = searchParams.get('contactId');
    
    // Construire la requête avec les filtres
    const where = { userId: session.user.id };
    
    if (status) {
      where.status = status;
    }
    
    if (type) {
      where.type = type;
    }
    
    if (contactId) {
      where.contactId = contactId;
    }
    
    const activities = await prisma.activity.findMany({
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
    
    return NextResponse.json(activities);
  } catch (error) {
    console.error('Erreur lors de la récupération des activités:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la récupération des activités' },
      { status: 500 }
    );
  }
}

// POST /api/activities - Créer une nouvelle activité
export async function POST(request) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    const data = await request.json();
    const { title, type, date, notes, status, contactId } = data;
    
    // Validation de base
    if (!title || title.trim() === '') {
      return NextResponse.json(
        { message: 'Le titre est requis' },
        { status: 400 }
      );
    }
    
    if (!contactId) {
      return NextResponse.json(
        { message: 'Le contact est requis' },
        { status: 400 }
      );
    }
    
    // Vérifier si le contact existe et appartient à l'utilisateur
    const contact = await prisma.contact.findUnique({
      where: {
        id: contactId,
        userId: session.user.id
      }
    });
    
    if (!contact) {
      return NextResponse.json(
        { message: 'Contact non trouvé' },
        { status: 404 }
      );
    }
    
    // Créer l'activité
    const activity = await prisma.activity.create({
      data: {
        title,
        type: type || 'CALL',
        date: new Date(date),
        notes,
        status: status || 'TODO',
        userId: session.user.id,
        contactId
      }
    });
    
    return NextResponse.json(activity, { status: 201 });
  } catch (error) {
    console.error('Erreur lors de la création de l\'activité:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la création de l\'activité' },
      { status: 500 }
    );
  }
}