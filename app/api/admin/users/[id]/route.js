import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

// GET /api/admin/users/[id] - Récupérer un utilisateur spécifique
export async function GET(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  // Vérifier si l'utilisateur a les droits d'administration
  if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ message: 'Accès refusé' }, { status: 403 });
  }
  
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: params.id
      }
    });
    
    if (!user) {
      return NextResponse.json(
        { message: 'Utilisateur non trouvé' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(user);
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la récupération de l\'utilisateur' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/users/[id] - Mettre à jour un utilisateur (rôle uniquement)
export async function PUT(request, { params }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 401 });
  }
  
  // Seul le SUPER_ADMIN peut modifier les rôles
  if (session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ message: 'Accès refusé' }, { status: 403 });
  }
  
  try {
    const data = await request.json();
    const { role } = data;
    
    // Validation du rôle
    const validRoles = ['USER', 'MANAGER', 'ADMIN', 'SUPER_ADMIN'];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { message: 'Rôle invalide' },
        { status: 400 }
      );
    }
    
    // Vérifier si l'utilisateur existe
    const existingUser = await prisma.user.findUnique({
      where: {
        id: params.id
      }
    });
    
    if (!existingUser) {
      return NextResponse.json(
        { message: 'Utilisateur non trouvé' },
        { status: 404 }
      );
    }
    
    // Empêcher la modification du dernier SUPER_ADMIN
    if (existingUser.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN') {
      const superAdminCount = await prisma.user.count({
        where: {
          role: 'SUPER_ADMIN'
        }
      });
      
      if (superAdminCount <= 1) {
        return NextResponse.json(
          { message: 'Impossible de rétrograder le dernier Super Admin' },
          { status: 400 }
        );
      }
    }
    
    // Mettre à jour le rôle de l'utilisateur
    const updatedUser = await prisma.user.update({
      where: {
        id: params.id
      },
      data: {
        role
      }
    });
    
    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'utilisateur:', error);
    return NextResponse.json(
      { message: 'Erreur lors de la mise à jour de l\'utilisateur' },
      { status: 500 }
    );
  }
}