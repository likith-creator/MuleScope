export type RiskLevel = 'low' | 'medium' | 'high';

export type StatDelta = 'up' | 'down' | 'neutral';

/** `icon` is a lucide-react icon name, e.g. "LayoutDashboard". */
export interface NavItem {
  to: string;
  label: string;
  icon: string;
  description: string;
}

export type NavPath =
  | '/app'
  | '/app/network'
  | '/app/investigations'
  | '/app/evaluation'
  | '/app/methodology';
