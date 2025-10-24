import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

// GET /api/contacts/[id] - Récupérer un contact spécifique
export async function GET(request, context) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  const { id } = await context.params;
  
  try {
    const contact = await prisma.contact.findUnique({
      where: {
        id: id
      },
      include: {
        tags: true,
        activities: {
          orderBy: {
            date: 'desc'
          }
        }
      }
    });
    
    if (!contact || contact.userId !== session.user.id) {
      return NextResponse.json(
        { message: 'Contact non trouvé' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(contact);
  } catch (error) {
    console.error('Erreur lors de la récupération du contact:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la récupération du contact' },
      { status: 500 }
    );
  }
}

// PUT /api/contacts/[id] - Mettre à jour un contact
export async function PUT(request, context) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  const { id } = await context.params;
  
  try {
    // Vérifier si le contact existe et appartient à l'utilisateur
    const existingContact = await prisma.contact.findUnique({
      where: {
        id: id
      },
      include: {
        tags: true
      }
    });
    
    if (!existingContact || existingContact.userId !== session.user.id) {
      return NextResponse.json(
        { message: 'Contact non trouvé' },
        { status: 404 }
      );
    }
    
    const data = await request.json();
    const { name, email, phone, company, position, notes, tags } = data;
    
    // Validation de base
    if (!name || name.trim() === '') {
      return NextResponse.json(
        { message: 'Le nom est requis' },
        { status: 400 }
      );
    }
    
    // S'assurer que les tags existent (création en masse, ignore les doublons)
    if (Array.isArray(tags) && tags.length > 0) {
      await prisma.tag.createMany({
        data: tags.map((tagName) => ({ name: tagName })),
        skipDuplicates: true,
      });
    }
    
    // Mettre à jour le contact et remplacer les relations de tags
    const updatedContact = await prisma.contact.update({
      where: { id: id },
      data: {
        name,
        email,
        phone,
        company,
        position,
        notes,
        tags: Array.isArray(tags) && tags.length > 0
          ? { set: tags.map((tagName) => ({ name: tagName })) }
          : { set: [] },
      },
      include: { tags: true },
    });
    
    return NextResponse.json(updatedContact);
  } catch (error) {
    console.error('Erreur lors de la mise à jour du contact:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la mise à jour du contact' },
      { status: 500 }
    );
  }
}

// DELETE /api/contacts/[id] - Supprimer un contact
export async function DELETE(request, context) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  const { id } = await context.params;
  
  try {
    // Vérifier si le contact existe et appartient à l'utilisateur
    const contact = await prisma.contact.findUnique({
      where: {
        id: id
      }
    });
    
    if (!contact || contact.userId !== session.user.id) {
      return NextResponse.json(
        { message: 'Contact non trouvé' },
        { status: 404 }
      );
    }
    
    // Supprimer d'abord les activités liées au contact (optionnel car Cascade)
    await prisma.activity.deleteMany({
      where: {
        contactId: id
      }
    });
    
    // Supprimer le contact (les relations tags M:N seront nettoyées automatiquement)
    await prisma.contact.delete({
      where: {
        id: id
      }
    });
    
    return NextResponse.json(
      { message: 'Contact supprimé avec succès' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Erreur lors de la suppression du contact:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la suppression du contact' },
      { status: 500 }
    );
  }
}