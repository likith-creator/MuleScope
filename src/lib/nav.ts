import type { NavItem } from '../types';

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Overview',
    icon: 'LayoutDashboard',
    description: 'Network-wide summary of flagged mule activity.',
  },
  {
    to: '/network',
    label: 'Network Explorer',
    icon: 'Network',
    description: 'Explore the cross-bank transfer graph and its clusters.',
  },
  {
    to: '/investigations',
    label: 'Investigations',
    icon: 'FolderSearch',
    description: 'Review flagged account clusters and their evidence.',
  },
  {
    to: '/evaluation',
    label: 'Evaluation Lab',
    icon: 'FlaskConical',
    description: 'Measure detection quality against labelled synthetic data.',
  },
  {
    to: '/methodology',
    label: 'Methodology',
    icon: 'BookOpen',
    description: 'How the graph features and scoring rules work.',
  },
];

const DEFAULT_TITLE = 'MuleScope';

export function getPageTitle(pathname: string): string {
  const match = NAV_ITEMS.find((item) => item.to === pathname);
  return match ? match.label : DEFAULT_TITLE;
}
