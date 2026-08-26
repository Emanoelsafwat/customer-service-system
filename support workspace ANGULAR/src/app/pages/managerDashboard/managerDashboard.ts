import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';

@Component({
  selector: 'app-manager-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './managerdashboard.html',
  styleUrls: ['./managerdashboard.css']
})
export class ManagerDashboardComponent implements OnInit {
  private router = inject(Router);
  private supabaseService = inject(SupabaseService);

  private get supabaseClient() {
    return (this.supabaseService as any).supabase;
  }

  tickets: any[] = [];
  agentsList: any[] = [];
  openTicketsCount: number = 0;
  resolvedTicketsCount: number = 0;

  // متغيرات خاصة بـ Modal التفاصيل
  isModalOpen: boolean = false;
  selectedTicketDetails: any = null;
  ticketReplies: any[] = [];

  async ngOnInit() {
    await this.loadAllData();
  }

  async loadAllData() {
    await this.loadTickets();
    await this.loadAgents();
  }

  async loadTickets() {
    try {
      const { data, error } = await this.supabaseClient
        .from('tickets')
        .select(`
          *,
          assigned_agent:profiles!tickets_assigned_agent_id_fkey (full_name)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        this.tickets = await this.supabaseService.getAllTickets();
      } else {
        this.tickets = data || [];
      }

      this.openTicketsCount = this.tickets.filter(t => t.status !== 'completed').length;
      this.resolvedTicketsCount = this.tickets.filter(t => t.status === 'completed').length;
    } catch (error) {
      console.error('Error loading tickets:', error);
    }
  }

  async loadAgents() {
    try {
      const { data, error } = await this.supabaseClient
        .from('profiles')
        .select('*')
        .eq('role', 'agent');
      
      if (error) throw error;
      this.agentsList = data || [];
    } catch (error) {
      console.error('Error loading agents:', error);
    }
  }

  // فتح تفاصيل التذكرة وجلب الردود الخاصة بها
  async openTicketDetails(ticket: any) {
    this.selectedTicketDetails = ticket;
    this.isModalOpen = true;
    this.ticketReplies = [];

    try {
      const { data, error } = await this.supabaseClient
        .from('replies')
        .select('*')
        .eq('ticket_id', ticket.id)
        .order('created_at', { ascending: true });

      if (!error) {
        this.ticketReplies = data || [];
      }
    } catch (err) {
      console.error('Error loading ticket replies:', err);
    }
  }

  // إغلاق الـ Modal
  closeModal() {
    this.isModalOpen = false;
    this.selectedTicketDetails = null;
    this.ticketReplies = [];
  }

  async reassignTicket(ticket: any) {
    if (!ticket.selectedNewAgentId) {
      return; 
    }

    try {
      const { error } = await this.supabaseClient
        .from('tickets')
        .update({ assigned_agent_id: ticket.selectedNewAgentId })
        .eq('id', ticket.id);

      if (error) throw error;
      await this.loadTickets();
    } catch (error: any) {
      console.error('Error reassigning ticket:', error);
    }
  }

  async logout() {
    try {
      await this.supabaseClient.auth.signOut();
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      localStorage.clear();
      this.router.navigate(['/login']);
    }
  }
}