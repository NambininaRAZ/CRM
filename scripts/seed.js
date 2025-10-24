const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  try {
    // Vérifier si un utilisateur SUPER_ADMIN existe déjà
    const existingAdmin = await prisma.user.findFirst({
      where: {
        role: 'SUPER_ADMIN'
      }
    });

    if (!existingAdmin) {
      // Créer un utilisateur SUPER_ADMIN
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await prisma.user.create({
        data: {
          name: 'Admin',
          email: 'admin@example.com',
          password: hashedPassword,
          role: 'SUPER_ADMIN',
        },
      });
      console.log('Utilisateur SUPER_ADMIN créé avec succès');
    } else {
      console.log('Un utilisateur SUPER_ADMIN existe déjà');
    }

    // Créer un utilisateur normal si nécessaire
    const existingUser = await prisma.user.findUnique({
      where: {
        email: 'user@example.com'
      }
    });

    if (!existingUser) {
      const hashedPassword = await bcrypt.hash('user123', 10);
      await prisma.user.create({
        data: {
          name: 'Utilisateur',
          email: 'user@example.com',
          password: hashedPassword,
          role: 'USER',
        },
      });
      console.log('Utilisateur normal créé avec succès');
    } else {
      console.log('Un utilisateur normal existe déjà');
    }

    console.log('Base de données initialisée avec succès');
  } catch (error) {
    console.error('Erreur lors de l\'initialisation de la base de données:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();