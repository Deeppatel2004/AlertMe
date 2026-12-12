import { LayoutDashboard, ListChecks, CalendarDays, Bell, Settings } from 'lucide-react';

export const navItems = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/reminders', label: 'Reminders', icon: ListChecks },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/notifications', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];