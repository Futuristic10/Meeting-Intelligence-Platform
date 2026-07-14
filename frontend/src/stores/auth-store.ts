import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  email: string;
  full_name?: string | null;
  is_admin?: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  
  setAuth: (token: string, user: User, workspaces: Workspace[]) => void;
  setActiveWorkspace: (workspaceId: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      workspaces: [],
      activeWorkspaceId: null,

      setAuth: (token, user, workspaces) => set({ 
        token, 
        user, 
        workspaces,
        activeWorkspaceId: workspaces.length > 0 ? workspaces[0].id : null
      }),
      
      setActiveWorkspace: (workspaceId) => set({ activeWorkspaceId: workspaceId }),
      
      logout: () => set({ token: null, user: null, workspaces: [], activeWorkspaceId: null }),
    }),
    {
      name: 'meetingmind-auth-storage',
    }
  )
);
