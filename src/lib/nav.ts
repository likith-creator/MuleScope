import type { NavItem } from '../types';

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/app',
    label: 'Overview',
    icon: 'LayoutDashboard',
    description: 'Network-wide summary of flagged mule activity.',
  },
  {
    to: '/app/network',
    label: 'Network Explorer',
    icon: 'Network',
    description: 'Explore the cross-bank transfer graph and its clusters.',
  },
  {
    to: '/app/investigations',
    label: 'Investigations',
    icon: 'FolderSearch',
    description: 'Review flagged account clusters and their evidence.',
  },
  {
    to: '/app/evaluation',
    label: 'Evaluation Lab',
    icon: 'FlaskConical',
    description: 'Measure detection quality against labelled synthetic data.',
  },
  {
    to: '/app/methodology',
    label: 'Methodology',
    icon: 'BookOpen',
    description: 'How the graph features and scoring rules work.',
  },
];

const DEFAULT_TITLE = 'MuleScope';

export function getPageTitle(pathname: string): string {
  // Longest NAV_ITEMS path that is an exact or segment-prefix match wins.
  // Pathless "/" matches nothing and falls back to DEFAULT_TITLE.
  const match = NAV_ITEMS.filter(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  ).sort((a, b) => b.to.length - a.to.length)[0];
  return match ? match.label : DEFAULT_TITLE;
}
