import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import DeleteContactButton from '@/components/ui/DeleteContactButton';

async function getContacts(userId, searchQuery = '', tagFilter = '', page = 1, pageSize = 10) {
  const where = { userId };
  // Ajouter la recherche si présente
  if (searchQuery) {
    where.OR = [
      { name: { contains: searchQuery, mode: 'insensitive' } },
      { email: { contains: searchQuery, mode: 'insensitive' } }
    ];
  }
  // Ajouter le filtre par tag si présent
  if (tagFilter) {
    where.tags = {
      some: { name: tagFilter }
    };
  }
  const skip = Math.max(0, (page - 1) * pageSize);
  const take = pageSize;
  return prisma.contact.findMany({
    where,
    include: { tags: true },
    orderBy: { updatedAt: 'desc' },
    skip,
    take,
  });
}

async function getTags(userId) {
  const contacts = await prisma.contact.findMany({
    where: { userId },
    include: { tags: true }
  });
  const tags = new Set();
  contacts.forEach(contact => {
    contact.tags.forEach(tag => tags.add(tag.name));
  });
  return Array.from(tags);
}

async function getContactsCount(userId, searchQuery = '', tagFilter = '') {
  const where = { userId };
  if (searchQuery) {
    where.OR = [
      { name: { contains: searchQuery, mode: 'insensitive' } },
      { email: { contains: searchQuery, mode: 'insensitive' } }
    ];
  }
  if (tagFilter) {
    where.tags = { some: { name: tagFilter } };
  }
  return prisma.contact.count({ where });
}

export default async function ContactsPage({ searchParams }) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect('/login');
  }
  const params = await searchParams;
  const searchQuery = params?.q || '';
  const tagFilter = params?.tag || '';
  const page = Math.max(1, Number(params?.page) || 1);
  const pageSize = 10;
  const [contacts, tags, totalCount] = await Promise.all([
    getContacts(session.user.id, searchQuery, tagFilter, page, pageSize),
    getTags(session.user.id),
    getContactsCount(session.user.id, searchQuery, tagFilter),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Contacts</h1>
        <Link 
          href="/contacts/new" 
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
        >
          Nouveau contact
        </Link>
      </div>
      
      {/* Messages de succès */}
      {params?.created === '1' && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-700">Contact créé avec succès!</p>
            </div>
          </div>
        </div>
      )}
      
      {params?.updated === '1' && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-700">Contact modifié avec succès!</p>
            </div>
          </div>
        </div>
      )}
      {/* Message de succès après suppression d'un contact */}
      {params?.deleted === '1' && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-700">Contact supprimé avec succès!</p>
            </div>
          </div>
        </div>
      )}
      
      {/* Recherche et filtres */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <form action="/contacts" method="GET">
              <div className="relative">
                <input
                  type="text"
                  name="q"
                  placeholder="Rechercher par nom ou email"
                  defaultValue={searchQuery}
                  className="w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
                />
                {tagFilter && (
                  <input type="hidden" name="tag" value={tagFilter} />
                )}
                <button type="submit" className="absolute right-2 top-2 text-gray-400">
                  🔍
                </button>
              </div>
            </form>
          </div>
          
          <div className="w-full md:w-64">
            <form action="/contacts" method="GET">
              <select
                name="tag"
                defaultValue={tagFilter}
                className="w-full px-4 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Tous les tags</option>
                {tags.map(tag => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
              {searchQuery && (
                <input type="hidden" name="q" value={searchQuery} />
              )}
              <button type="submit" className="mt-2 w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">Filtrer</button>
            </form>
          </div>
        </div>
      </div>
      
      {/* Liste des contacts */}
      {contacts.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-500 mb-4">Aucun contact trouvé</p>
          <Link 
            href="/contacts/new" 
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Créer un contact
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nom
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entreprise
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tags
                </th>
                <th scope="col" className="relative px-6 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {contacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                        {contact.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {contact.name}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{contact.email || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{contact.company || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      {contact.tags.map(tag => (
                        <span 
                          key={tag.id} 
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link 
                      href={`/contacts/${contact.id}`} 
                      className="text-blue-600 hover:text-blue-900 mr-4"
                    >
                      Détails
                    </Link>
                    <Link 
                      href={`/contacts/${contact.id}/edit`} 
                      className="text-indigo-600 hover:text-indigo-900 mr-4"
                    >
                      Modifier
                    </Link>
                    <DeleteContactButton contactId={contact.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-3 flex items-center justify-between border-t">
            <div className="text-sm text-gray-600">Page {page} sur {totalPages} • {totalCount} contacts</div>
            <div className="flex gap-2">
              <Link
                href={`/contacts?${new URLSearchParams({ q: searchQuery || '', tag: tagFilter || '', page: String(Math.max(1, page - 1)) }).toString()}`}
                className={`px-3 py-1 border rounded-md ${page <= 1 ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                aria-disabled={page <= 1}
              >
                Précédent
              </Link>
              <Link
                href={`/contacts?${new URLSearchParams({ q: searchQuery || '', tag: tagFilter || '', page: String(Math.min(totalPages, page + 1)) }).toString()}`}
                className={`px-3 py-1 border rounded-md ${page >= totalPages ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                aria-disabled={page >= totalPages}
              >
                Suivant
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}