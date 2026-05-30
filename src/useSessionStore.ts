import { create } from 'zustand';

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  role: 'agent' | 'supervisor';
  email?: string;
}

interface SessionState {
  currentUser: User | null; 
  activeAgent: User | null; 
  isImpersonating: boolean;
  isLoading: boolean;
  setCurrentUser: (user: User | null) => void;
  setActiveAgent: (agent: User | null) => void;
  clearActiveAgent: () => void;
  setLoading: (loading: boolean) => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  currentUser: null,
  activeAgent: null,
  isImpersonating: false,
  isLoading: true,
  setCurrentUser: (user) => set({ currentUser: user, isLoading: false }),
  setActiveAgent: (agent) => {
    const { currentUser } = get();
    set({ 
      activeAgent: agent, 
      isImpersonating: !!agent && !!currentUser && agent.id !== currentUser.id 
    });
  },
  clearActiveAgent: () => 
    set({ activeAgent: null, isImpersonating: false }),
  setLoading: (loading) => set({ isLoading: loading })
}));
