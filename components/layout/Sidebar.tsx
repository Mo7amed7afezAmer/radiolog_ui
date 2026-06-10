'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileText, Layers, BookOpen, Plus, Users, BarChart2 } from 'lucide-react';
import s from '@/styles/layout/Sidebar.module.css';

const navItems = [
  { href: '/workstation', icon: Plus,      label: 'New Report',  primary: true },
  { href: '/worklist',    icon: FileText,   label: 'Worklist' },
  { href: '/reports',     icon: BookOpen,   label: 'Archive' },
  { href: '/templates',   icon: Layers,     label: 'Templates' },
  { href: '/users',       icon: Users,      label: 'Users' },
  { href: '/analytics',   icon: BarChart2,  label: 'Analytics' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={s.sidebar}>
      <div className={s.brand}>
        <div className={s.brandLogo}>D</div>
      </div>
      <nav className={s.nav}>
        {navItems.map(({ href, icon: Icon, label, primary }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link key={href} href={href} title={label}
              className={[s.navItem, active ? s.navItemActive : '', primary ? s.navItemPrimary : ''].filter(Boolean).join(' ')}>
              <Icon size={17} strokeWidth={1.9}/>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
