import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import path from 'path';

// POST /api/contacts/[id]/upload - Upload d'un fichier pour un contact
export async function POST(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }

  try {
    // Vérifier si le contact existe et appartient à l'utilisateur
    const contact = await prisma.contact.findUnique({
      where: {
        id: params.id,
        userId: session.user.id
      }
    });

    if (!contact) {
      return NextResponse.json(
        { message: 'Contact non trouvé' },
        { status: 404 }
      );
    }

    const data = await request.formData();
    const file = data.get('file');

    if (!file) {
      return NextResponse.json(
        { message: 'Aucun fichier fourni' },
        { status: 400 }
      );
    }

    // Vérifier le type de fichier
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { message: 'Type de fichier non autorisé. Seuls JPG, PNG et PDF sont acceptés.' },
        { status: 400 }
      );
    }

    // Vérifier la taille du fichier (5MB max)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { message: 'Le fichier est trop volumineux. Taille maximum: 5MB' },
        { status: 400 }
      );
    }

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const extension = path.extname(file.name);
    const filename = `contact_${params.id}_${timestamp}${extension}`;
    const filepath = path.join(process.cwd(), 'public', 'uploads', filename);

    // Convertir le fichier en buffer et l'écrire
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // Mettre à jour le contact avec le chemin du fichier
    const imagePath = `/uploads/${filename}`;
    const updatedContact = await prisma.contact.update({
      where: { id: params.id },
      data: { imagePath },
      include: { tags: true }
    });

    return NextResponse.json({
      message: 'Fichier uploadé avec succès',
      contact: updatedContact,
      imagePath
    });
  } catch (error) {
    console.error('Erreur lors de l\'upload du fichier:', error);
    return NextResponse.json(
      { message: 'Erreur lors de l\'upload du fichier' },
      { status: 500 }
    );
  }
}

// DELETE /api/contacts/[id]/upload - Supprimer le fichier d'un contact
export async function DELETE(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }

  try {
    // Vérifier si le contact existe et appartient à l'utilisateur
    const contact = await prisma.contact.findUnique({
      where: {
        id: params.id,
        userId: session.user.id
      }
    });

    if (!contact) {
      return NextResponse.json(
        { message: 'Contact non trouvé' },
        { status: 404 }
      );
    }

    // Supprimer le fichier physique si il existe
    if (contact.imagePath) {
      try {
        const fs = require('fs').promises;
        const filepath = path.join(process.cwd(), 'public', contact.imagePath);
        await fs.unlink(filepath);
      } catch (fileError) {
        console.warn('Impossible de supprimer le fichier physique:', fileError);
      }
    }

    // Mettre à jour le contact pour supprimer le chemin du fichier
    const updatedContact = await prisma.contact.update({
      where: { id: params.id },
      data: { imagePath: null },
      include: { tags: true }
    });

    return NextResponse.json({
      message: 'Fichier supprimé avec succès',
      contact: updatedContact
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du fichier:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la suppression du fichier' },
      { status: 500 }
    );
  }
}