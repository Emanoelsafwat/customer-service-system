import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Auth from './Pages/Auth';
import Dashboard from './Pages/Dashboard';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>Loading application...</div>;
  }

  return (
    <div>
      {!session ? <Auth /> : <Dashboard session={session} />}
    </div>
  );
}