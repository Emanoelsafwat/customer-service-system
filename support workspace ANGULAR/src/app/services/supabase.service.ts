import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseKey);
  }

  // ==========================================
  // 1. AUTHENTICATION & PROFILES
  // ==========================================

  async login(email: string, pass: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: email,
      password: pass,
    });
    if (error) throw error;

    const role = await this.getUserRole(data.user.id);

    return {
      user: data.user,
      session: data.session,
      role: role
    };
  }

  async getUserRole(userId: string): Promise<string | null> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching role:', error.message);
      return null;
    }

    return data?.role || null;
  }

  async getCurrentUser() {
    const { data } = await this.supabase.auth.getUser();
    return data.user;
  }

  async logout() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }

  // جلب قائمة الموظفين (Agents) لاستخدامها في Reassign بواسطة Manager
  async getAgentsList() {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, full_name, email, role');

    if (error) throw error;
    return data?.filter(p => p.role?.toLowerCase() === 'agent') || [];
  }

  // ==========================================
  // 2. TICKETS MANAGEMENT
  // ==========================================

  async getAllTickets() {
    const { data, error } = await this.supabase
      .from('tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async getAgentTickets(agentId: string) {
    const { data, error } = await this.supabase
      .from('tickets')
      .select('*')
      .eq('assigned_agent_id', agentId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // 1. تغيير حالة التذكرة (مثلاً إلى completed)
  async updateTicketStatus(ticketId: string, status: string) {
    const { data, error } = await this.supabase
      .from('tickets')
      .update({ status: status })
      .eq('id', ticketId);

    if (error) throw error;
    return data;
  }

  // 2. إعادة إسناد التذكرة لموظف آخر (Reassign) - خاصة بالـ Manager
  async reassignTicket(ticketId: string, newAgentId: string) {
    const { data, error } = await this.supabase
      .from('tickets')
      .update({ assigned_agent_id: newAgentId })
      .eq('id', ticketId);

    if (error) throw error;
    return data;
  }

  // ==========================================
  // 3. INTERNAL NOTES (الملاحظات الداخلية)
  // ==========================================

  // إضافة ملاحظة داخلية خاصة بالـ Agents والـ Managers
  async addInternalNote(ticketId: string, noteText: string, authorId: string) {
    const { data, error } = await this.supabase
      .from('internal_notes')
      .insert([
        {
          ticket_id: ticketId,
          note: noteText,
          author_id: authorId
        }
      ]);

    if (error) throw error;
    return data;
  }

  // جلب الملاحظات الداخلية الخاصة بتذكرة معينة
  async getInternalNotes(ticketId: string) {
    const { data, error } = await this.supabase
      .from('internal_notes')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  }
}