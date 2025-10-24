import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

// GET /api/activities/[id] - Récupérer une activité spécifique
export async function GET(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    const activity = await prisma.activity.findUnique({
      where: {
        id: params.id,
        userId: session.user.id
      },
      include: {
        contact: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    if (!activity) {
      return NextResponse.json(
        { message: 'Activité non trouvée' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(activity);
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'activité:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la récupération de l\'activité' },
      { status: 500 }
    );
  }
}

// PUT /api/activities/[id] - Mettre à jour une activité
export async function PUT(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    // Vérifier si l'activité existe et appartient à l'utilisateur
    const existingActivity = await prisma.activity.findUnique({
      where: {
        id: params.id,
        userId: session.user.id
      }
    });
    
    if (!existingActivity) {
      return NextResponse.json(
        { message: 'Activité non trouvée' },
        { status: 404 }
      );
    }
    
    const data = await request.json();
    const { title, type, date, notes, status, contactId } = data;
    
    // Validation de base
    if (!title || title.trim() === '') {
      return NextResponse.json(
        { message: 'Le titre est requis' },
        { status: 400 }
      );
    }
    
    if (contactId) {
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
    }
    
    // Mettre à jour l'activité
    const updatedActivity = await prisma.activity.update({
      where: {
        id: params.id
      },
      data: {
        title,
        type,
        date: date ? new Date(date) : undefined,
        notes,
        status,
        contactId
      }
    });
    
    return NextResponse.json(updatedActivity);
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'activité:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la mise à jour de l\'activité' },
      { status: 500 }
    );
  }
}

// DELETE /api/activities/[id] - Supprimer une activité
export async function DELETE(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    // Vérifier si l'activité existe et appartient à l'utilisateur
    const activity = await prisma.activity.findUnique({
      where: {
        id: params.id,
        userId: session.user.id
      }
    });
    
    if (!activity) {
      return NextResponse.json(
        { message: 'Activité non trouvée' },
        { status: 404 }
      );
    }
    
    // Supprimer l'activité
    await prisma.activity.delete({
      where: {
        id: params.id
      }
    });
    
    return NextResponse.json(
      { message: 'Activité supprimée avec succès' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'activité:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la suppression de l\'activité' },
      { status: 500 }
    );
  }
}

// PATCH /api/activities/[id]/complete - Marquer une activité comme terminée
export async function PATCH(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    // Vérifier si l'activité existe et appartient à l'utilisateur
    const activity = await prisma.activity.findUnique({
      where: {
        id: params.id,
        userId: session.user.id
      }
    });
    
    if (!activity) {
      return NextResponse.json(
        { message: 'Activité non trouvée' },
        { status: 404 }
      );
    }
    
    // Mettre à jour le statut de l'activité
    const updatedActivity = await prisma.activity.update({
      where: {
        id: params.id
      },
      data: {
        status: 'DONE'
      }
    });
    
    return NextResponse.json(updatedActivity);
  } catch (error) {
    console.error('Erreur lors de la mise à jour du statut de l\'activité:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la mise à jour du statut de l\'activité' },
      { status: 500 }
    );
  }
}