import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class DashboardComponent implements OnInit {
  private router = inject(Router);
  private supabaseService = inject(SupabaseService);

  private get supabaseClient() {
    return (this.supabaseService as any).supabase;
  }

  tickets: any[] = [];
  selectedTicket: any = null;
  internalNotes: any[] = [];
  publicReplies: any[] = [];
  agentsList: any[] = [];

  userRole: string = '';
  selectedAgentId: string = '';
  newNoteText: string = '';
  newReplyText: string = '';

  async ngOnInit() {
    await this.loadUserProfile();
    await this.loadTickets();
  }

  async loadUserProfile() {
    try {
      const { data } = await this.supabaseClient.auth.getUser();
      if (data?.user) {
        this.userRole = data.user.user_metadata?.['role'] || 'agent';
        if (this.userRole.toLowerCase() === 'manager') {
          this.loadAgents();
        }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  }

  async loadTickets() {
    try {
      const { data } = await this.supabaseClient.auth.getUser();
      const user = data?.user;

      if (!user) return;

      if (this.userRole.toLowerCase() === 'manager') {
        this.tickets = await this.supabaseService.getAllTickets();
      } else {
        const { data: agentTickets, error } = await this.supabaseClient
          .from('tickets')
          .select('*')
          .eq('assigned_agent_id', user.id);

        if (error) throw error;
        this.tickets = agentTickets || [];
      }
    } catch (error) {
      console.error('Error loading tickets:', error);
    }
  }

  async selectTicket(ticket: any) {
    this.selectedTicket = ticket;
    await this.loadInternalNotes(ticket.id);
    await this.loadPublicReplies(ticket.id);
  }

  async loadInternalNotes(ticketId: string) {
    try {
      const { data, error } = await this.supabaseClient
        .from('internal_notes')
        .select('*')
        .or(`ticket_id.eq.${ticketId},request_id.eq.${ticketId}`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      this.internalNotes = data || [];
    } catch (error) {
      console.error('Error loading internal notes:', error);
    }
  }

  async loadPublicReplies(ticketId: string) {
    try {
      const { data, error } = await this.supabaseClient
        .from('replies')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (!error) {
        this.publicReplies = data || [];
      }
    } catch (error) {
      console.error('Error loading public replies:', error);
    }
  }

  async loadAgents() {
    try {
      const { data } = await this.supabaseClient
        .from('profiles')
        .select('*');
      this.agentsList = data || [];
    } catch (error) {
      console.error('Error loading agents:', error);
    }
  }

  async markAsCompleted() {
    if (!this.selectedTicket) return;
    try {
      await this.supabaseService.updateTicketStatus(this.selectedTicket.id, 'completed');
      this.selectedTicket.status = 'completed';
      await this.loadTickets();
    } catch (error) {
      console.error('Error marking ticket as completed:', error);
    }
  }

  async reassign() {
    if (!this.selectedTicket || !this.selectedAgentId) return;
    try {
      await this.supabaseService.reassignTicket(this.selectedTicket.id, this.selectedAgentId);
      alert('Ticket reassigned successfully');
      await this.loadTickets();
    } catch (error) {
      console.error('Error reassigning ticket:', error);
    }
  }

  async addNote() {
    if (!this.selectedTicket || !this.newNoteText.trim()) return;
    try {
      const { data } = await this.supabaseClient.auth.getUser();
      const authorId = data?.user?.id;
      
      if (!authorId) {
        alert('User session not found.');
        return;
      }

      const { error } = await this.supabaseClient
        .from('internal_notes')
        .insert([
          {
            ticket_id: this.selectedTicket.id,
            request_id: this.selectedTicket.id,
            author_id: authorId,
            note: this.newNoteText
          }
        ]);

      if (error) throw error;

      this.newNoteText = '';
      await this.loadInternalNotes(this.selectedTicket.id);
    } catch (error: any) {
      console.error('Detailed Supabase Error:', error);
      alert('Error: ' + (error.message || JSON.stringify(error)));
    }
  }

  async addPublicReply() {
    if (!this.selectedTicket || !this.newReplyText.trim()) return;
    try {
      const { data } = await this.supabaseClient.auth.getUser();
      const userId = data?.user?.id;

      const { error } = await this.supabaseClient
        .from('replies')
        .insert([
          {
            ticket_id: this.selectedTicket.id,
            user_id: userId,
            message: this.newReplyText
          }
        ]);

      if (error) throw error;

      this.newReplyText = '';
      await this.loadPublicReplies(this.selectedTicket.id);
    } catch (error: any) {
      console.error('Error adding reply:', error);
      alert(error.message || 'Failed to send reply to customer.');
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