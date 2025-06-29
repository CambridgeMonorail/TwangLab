import { FC, ReactNode } from 'react';

export type MainLayoutProps = {
  children?: ReactNode;
};

/**
 * MainLayout component serves as the primary container for the application UI.
 * This component provides the main structural layout for the chord overlay maker.
 */
export const MainLayout: FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Chord Overlay Maker
          </h1>
          <p className="text-gray-600 mt-2">
            Create beautiful chord overlays for your videos
          </p>
        </header>
        
        <main className="space-y-8">
          {children}
        </main>
      </div>
    </div>
  );
};
