import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ManagerDashboardComponent } from './pages/managerDashboard/managerDashboard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'manager-dashboard', component: ManagerDashboardComponent },
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];