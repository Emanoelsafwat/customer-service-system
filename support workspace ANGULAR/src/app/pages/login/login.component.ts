import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../services/supabase.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email: string = '';
  password: string = '';
  errorMessage: string = '';
  loading: boolean = false;

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {}

  async onLogin() {
    this.errorMessage = '';
    this.loading = true;

    try {
      const response = await this.supabaseService.login(this.email, this.password);
      
      // التوجيه الديناميكي بناءً على الـ Role من جدول profiles
      if (response.role === 'manager') {
        this.router.navigate(['/manager-dashboard']);
      } else if (response.role === 'agent') {
        this.router.navigate(['/dashboard']);
      } else {
        await this.supabaseService.logout();
        this.errorMessage = 'You do not have permission to access this workspace.';
      }
    } catch (error: any) {
      this.errorMessage = error.message || 'Your email or password is incorrect.';
    } finally {
      this.loading = false;
    }
  }
}