import Navbar from '@/components/ui/Navbar';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <main>
        {children}
      </main>
    </div>
  );
}