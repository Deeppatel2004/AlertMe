import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';
import Header from './Header';

export default function AppLayout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      <div className="md:pl-64">
        <Header />
        <main className="p-4 pb-24 md:p-6 md:pb-6">
          {/* the key restarts the enter animation on every page change */}
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}