import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

// GET /api/contacts - Récupérer tous les contacts de l'utilisateur
export async function GET(request) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    const contacts = await prisma.contact.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        tags: true
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });
    
    return NextResponse.json(contacts);
  } catch (error) {
    console.error('Erreur lors de la récupération des contacts:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la récupération des contacts' },
      { status: 500 }
    );
  }
}

// POST /api/contacts - Créer un nouveau contact
export async function POST(request) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  try {
    const data = await request.json();
    const { name, email, phone, company, position, notes, tags } = data;
    
    // Validation de base
    if (!name || name.trim() === '') {
      return NextResponse.json(
        { message: 'Le nom est requis' },
        { status: 400 }
      );
    }
    
    // Préparer la connexion/création des tags (évite les erreurs d'unicité)
    const tagOperations = Array.isArray(tags)
      ? tags.map((tagName) => ({
          where: { name: tagName },
          create: { name: tagName },
        }))
      : [];
    
    // Créer le contact avec les tags
    const contact = await prisma.contact.create({
      data: {
        name,
        email,
        phone,
        company,
        position,
        notes,
        userId: session.user.id,
        tags: tagOperations.length
          ? { connectOrCreate: tagOperations }
          : undefined,
      },
      include: { tags: true },
    });
    
    return NextResponse.json(contact, { status: 201 });
  } catch (error) {
    console.error('Erreur lors de la création du contact:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la création du contact' },
      { status: 500 }
    );
  }
}