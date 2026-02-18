
import React from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './layout/Navbar';
import Sidebar from './layout/Sidebar';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const isAuthPage = ['/login', '/verify', '/success'].includes(location.pathname);

  if (isAuthPage) return <>{children}</>;

  return (
    <div className="flex h-screen overflow-hidden bg-background-light dark:bg-background-dark transition-colors duration-300">
      <div className="h-1 w-full bg-[#5b96f7] z-[60] shrink-0 absolute top-0 left-0"></div>
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="mt-1"></div>
        <Navbar />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
