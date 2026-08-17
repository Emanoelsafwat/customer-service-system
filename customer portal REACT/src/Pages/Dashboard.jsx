import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function Dashboard({ session }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null); // للتحكم في الطلب المفتوح

  // 1. جلب الطلبات
  const fetchTickets = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (err) {
      console.error('Error fetching tickets:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [session]);

  // 2. إضافة طلب جديد
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');

    try {
      const { error } = await supabase.from('tickets').insert([
        {
          title,
          description,
          priority,
          user_id: session.user.id,
          status: 'open',
        },
      ]);

      if (error) throw error;

      setMsg('Support request submitted successfully!');
      setTitle('');
      setDescription('');
      setPriority('medium');
      fetchTickets();
    } catch (err) {
      setMsg('Error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Segoe UI, sans-serif' }}>
      {/* Navbar */}
      <header style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '16px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '20px', color: '#0f172a' }}>Customer Support Portal</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '14px', color: '#64748b' }}>{session.user.email}</span>
          <button 
            onClick={handleLogout} 
            style={{ padding: '8px 16px', backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '500' }}
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ maxWidth: '1000px', margin: '32px auto', padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '24px' }}>
        
        {/* Form */}
        <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', border: '1px solid #e2e8f0', height: 'fit-content' }}>
          <h3 style={{ marginTop: 0, fontSize: '18px', color: '#1e293b' }}>New Support Request</h3>
          {msg && <p style={{ fontSize: '13px', color: msg.startsWith('Error') ? 'red' : 'green' }}>{msg}</p>}

          <form onSubmit={handleCreateTicket}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600' }}>Subject Title</label>
              <input 
                type="text" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required 
                placeholder="e.g. App crashing on login"
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600' }}>Priority</label>
              <select 
                value={priority} 
                onChange={(e) => setPriority(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600' }}>Description</label>
              <textarea 
                rows="4"
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                required 
                placeholder="Describe your issue in detail..."
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', boxSizing: 'border-box', resize: 'vertical' }}
              />
            </div>

            <button 
              type="submit" 
              disabled={submitting}
              style={{ width: '100%', padding: '10px', backgroundColor: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>

        {/* Tickets List */}
        <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <h3 style={{ marginTop: 0, fontSize: '18px', color: '#1e293b' }}>My Support History</h3>

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading tickets...</p>
          ) : tickets.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No requests submitted yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {tickets.map((t) => (
                <div 
                  key={t.id} 
                  style={{ border: '1px solid #e2e8f0', padding: '16px', borderRadius: '6px', backgroundColor: '#fafafa', cursor: 'pointer', transition: 'border-color 0.2s' }}
                  onClick={() => setSelectedTicket(t)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>{t.title}</h4>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTicket(t);
                      }}
                      style={{ 
                        padding: '4px 10px', 
                        borderRadius: '12px', 
                        fontSize: '11px', 
                        fontWeight: '700', 
                        textTransform: 'uppercase',
                        border: 'none',
                        cursor: 'pointer',
                        backgroundColor: t.status === 'open' ? '#dbeafe' : t.status === 'closed' ? '#f3f4f6' : '#fef3c7',
                        color: t.status === 'open' ? '#1e40af' : t.status === 'closed' ? '#374151' : '#92400e'
                      }}
                    >
                      {t.status}
                    </button>
                  </div>
                  <p style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#475569' }}>{t.description}</p>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                    Priority: <strong>{t.priority}</strong> | Created: {new Date(t.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Modal / Popup Details */}
      {selectedTicket && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            padding: '24px',
            borderRadius: '8px',
            width: '100%',
            maxWidth: '500px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>{selectedTicket.title}</h3>
              <span style={{ 
                padding: '2px 8px', 
                borderRadius: '12px', 
                fontSize: '11px', 
                fontWeight: '700', 
                textTransform: 'uppercase',
                backgroundColor: selectedTicket.status === 'open' ? '#dbeafe' : '#fef3c7',
                color: selectedTicket.status === 'open' ? '#1e40af' : '#92400e'
              }}>
                {selectedTicket.status}
              </span>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <strong style={{ fontSize: '13px', color: '#64748b' }}>Your Issue Description:</strong>
              <p style={{ margin: '6px 0 0 0', fontSize: '14px', color: '#334155', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '6px' }}>
                {selectedTicket.description}
              </p>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <strong style={{ fontSize: '13px', color: '#64748b' }}>Customer Support Response:</strong>
              {selectedTicket.admin_response ? (
                <div style={{ margin: '6px 0 0 0', fontSize: '14px', color: '#065f46', backgroundColor: '#ecfdf5', padding: '12px', borderRadius: '6px', borderLeft: '4px solid #10b981' }}>
                  {selectedTicket.admin_response}
                </div>
              ) : (
                <div style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#b45309', backgroundColor: '#fffbeb', padding: '12px', borderRadius: '6px', borderLeft: '4px solid #f59e0b' }}>
                   ⏳ Your request is currently being reviewed by the customer service team, and you will receive a response within 24 hours.

                </div>
              )}
            </div>

            <div style={{ textAlign: 'right' }}>
              <button 
                onClick={() => setSelectedTicket(null)}
                style={{ padding: '8px 16px', backgroundColor: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}