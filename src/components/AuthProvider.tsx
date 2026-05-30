import React, { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useSessionStore, User } from '../useSessionStore';
import { db } from '../db';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setCurrentUser } = useSessionStore();

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetchAndSetUser(session?.user);
    });

    // Listen for changes on auth state (logged in, signed out, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      fetchAndSetUser(session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchAndSetUser(authUser: any) {
    if (!authUser) {
      setCurrentUser(null);
      return;
    }

    try {
      // First try to get profile data from our local dexie db if it isn't in supabase yet
      // In a real app we would get this from Supabase database `profiles` table.
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();
      
      if (profile) {
        // Upsert to local db
        await db.users.put(profile);
        setCurrentUser(profile as User);
      } else {
         // Maybe check local DB first if supabase fails or is mocked
         const localProfile = await db.users.get(authUser.id);
         if (localProfile) {
            setCurrentUser(localProfile as User);
         } else {
            console.warn("No profile found for authenticated user.");
            // Defaulting for safety
            setCurrentUser({
              id: authUser.id,
              first_name: authUser.user_metadata?.first_name || 'Guest',
              last_name: authUser.user_metadata?.last_name || 'User',
              role: authUser.user_metadata?.role || 'agent'
            });
         }
      }
    } catch (e) {
      console.error('Error fetching profile:', e);
      // Fallback local lookup if Supabase tables aren't setup
      const localProfile = await db.users.get(authUser.id);
      if (localProfile) {
         setCurrentUser(localProfile as User);
      } else {
         setCurrentUser({
            id: authUser.id,
            first_name: authUser.user_metadata?.first_name || 'Guest',
            last_name: authUser.user_metadata?.last_name || 'User',
            role: authUser.user_metadata?.role || 'agent'
         });
      }
    }
  }

  return <>{children}</>;
}
