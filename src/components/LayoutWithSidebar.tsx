'use client';

import { ReactNode } from 'react';
import { SidebarProvider, useSidebar } from '../contexts/SidebarContext';
import Sidebar from './Sidebar';

interface LayoutWithSidebarProps {
  children: ReactNode;
}

function LayoutContent({ children }: LayoutWithSidebarProps) {
  const { isCollapsed } = useSidebar();
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main Content - Se ajusta dinámicamente según el ancho del sidebar */}
      <div className={`transition-all duration-300 ${isCollapsed ? 'ml-16' : 'ml-64'}`}>
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function LayoutWithSidebar({ children }: LayoutWithSidebarProps) {
  return (
    <SidebarProvider>
      <LayoutContent>{children}</LayoutContent>
    </SidebarProvider>
  );
}
