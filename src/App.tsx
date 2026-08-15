/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { AssistantDrawer } from './components/AssistantDrawer';
import { TaaghcheLiveModal } from './components/TaaghcheLiveModal';

// Pages
import { HomePage } from './pages/HomePage';
import { BooksPage } from './pages/BooksPage';
import { BookDetailsPage } from './pages/BookDetailsPage';
import { GenresPage } from './pages/GenresPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { AssistantPage } from './pages/AssistantPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { AdminPage } from './pages/AdminPage';

const AppContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>('home');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [activeParam, setActiveParam] = useState<string | undefined>(undefined);
  const [isAssistantDrawerOpen, setIsAssistantDrawerOpen] = useState(false);
  const [isTaaghcheModalOpen, setIsTaaghcheModalOpen] = useState(false);

  // Navigation Handler
  const handleNavigate = (view: string, param?: string) => {
    setCurrentView(view);
    setActiveParam(param);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectBook = (bookId: string) => {
    setSelectedBookId(bookId);
    setCurrentView('book-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Parse params if any
  const getBookPageFilters = () => {
    if (!activeParam) return {};
    const params = new URLSearchParams(activeParam);
    return {
      initialSearch: params.get('search') || '',
      initialGenre: params.get('genre') || 'all',
      initialAvailable: params.get('available') || 'all',
      initialSort: params.get('sort') || 'newest',
    };
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Navigation */}
      <Header
        activeView={currentView}
        onNavigate={handleNavigate}
        onOpenAssistant={() => setIsAssistantDrawerOpen(true)}
        onOpenTaaghcheModal={() => setIsTaaghcheModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {currentView === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            onSelectBook={handleSelectBook}
            onOpenAssistant={() => setIsAssistantDrawerOpen(true)}
          />
        )}

        {currentView === 'books' && (
          <BooksPage
            {...getBookPageFilters()}
            onSelectBook={handleSelectBook}
          />
        )}

        {currentView === 'book-details' && selectedBookId && (
          <BookDetailsPage
            bookId={selectedBookId}
            onBack={() => handleNavigate('books')}
            onSelectBook={handleSelectBook}
          />
        )}

        {currentView === 'genres' && (
          <GenresPage
            onSelectBook={handleSelectBook}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'recommendations' && (
          <RecommendationsPage
            onSelectBook={handleSelectBook}
            onOpenAssistant={() => setIsAssistantDrawerOpen(true)}
          />
        )}

        {currentView === 'assistant' && (
          <AssistantPage onSelectBook={handleSelectBook} />
        )}

        {currentView === 'dashboard' && (
          <UserDashboardPage
            initialTab={
              activeParam?.startsWith('tab=')
                ? activeParam.replace('tab=', '')
                : activeParam || 'overview'
            }
            onSelectBook={handleSelectBook}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'admin' && (
          <AdminPage
            onNavigate={handleNavigate}
            onSelectBook={handleSelectBook}
          />
        )}
      </main>

      {/* Footer */}
      <Footer onNavigate={handleNavigate} />

      {/* Floating AI Assistant Drawer */}
      <AssistantDrawer
        isOpen={isAssistantDrawerOpen}
        onClose={() => setIsAssistantDrawerOpen(false)}
        onSelectBook={handleSelectBook}
      />

      {/* Authentication Modal */}
      <AuthModal />

      {/* Live Taaghche Search & Store Modal */}
      <TaaghcheLiveModal
        isOpen={isTaaghcheModalOpen}
        onClose={() => setIsTaaghcheModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
