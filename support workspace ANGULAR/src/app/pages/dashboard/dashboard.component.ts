import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  tickets: any[] = [];
  selectedTicket: any = null;
  replyMessage: string = '';

  // حالة النوافذ المنبثقة (Modal State)
  showModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadTickets();
  }

  async loadTickets() {
    try {
      this.tickets = await this.supabaseService.getAllTickets();
    } catch (err: any) {
      this.triggerModal('Error', 'Failed to load tickets: ' + err.message);
    }
  }

  selectTicket(ticket: any) {
    this.selectedTicket = ticket;
    this.replyMessage = ticket.admin_response || '';
  }

  async sendReply() {
    if (!this.selectedTicket || !this.replyMessage.trim()) return;

    try {
      await this.supabaseService.updateTicketResponse(
        this.selectedTicket.id,
        this.replyMessage,
        'Resolved'
      );
      this.triggerModal('Success', 'Reply sent successfully!');
      this.selectedTicket = null;
      this.replyMessage = '';
      this.loadTickets();
    } catch (err: any) {
      this.triggerModal('Error', 'Error sending reply: ' + err.message);
    }
  }

  triggerModal(title: string, message: string) {
    this.modalTitle = title;
    this.modalMessage = message;
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
  }

  async logout() {
    await this.supabaseService.logout();
    this.router.navigate(['/login']);
  }
}