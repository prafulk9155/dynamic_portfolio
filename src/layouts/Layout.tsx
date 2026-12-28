import { useEffect } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { findPage } from '../utils/seo';
import ScrollProgress from '../components/ui/ScrollProgress';
import BackToTop from '../components/ui/BackToTop';

interface LayoutProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export default function Layout({ theme, toggleTheme }: LayoutProps) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  // A new page starts at the top; Back and Forward keep the browser's own position
  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  useEffect(() => {
    document.title = findPage(pathname)?.title ?? 'Page not found | Praful Kumar';
  }, [pathname]);

  return (
    <div className="min-h-screen bg-theme-base text-theme-primary transition-colors duration-300">
      <ScrollProgress />
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      <main className="pt-16">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
