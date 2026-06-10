'use client';
import { useState } from 'react';
import { Settings, ChevronDown, Moon, Sun, Bell } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useThemeStore } from '@/store/theme.store';
import { SettingsPanel } from './SettingsPanel';
import s from '@/styles/layout/TopNavbar.module.css';

export function TopNavbar() {
  const { user } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const initials = user?.fullName
    ? user.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('')
    : 'DR';

  return (
    <>
      <nav className={s.navbar}>
        {/* Left — brand */}
        <div className={s.left}>
          <div className={s.brand}>
            <div className={s.brandMark}>D</div>
            <span className={s.brandName}>DOCNILE</span>
          </div>
        </div>

        {/* Right — actions */}
        <div className={s.right}>
          {/* Theme toggle */}
          <button
            className={s.iconBtn}
            onClick={toggleTheme}
            title={theme === 'light' ? 'Switch to Dark' : 'Switch to Light'}
          >
            {theme === 'light' ? <Moon size={16} strokeWidth={1.8}/> : <Sun size={16} strokeWidth={1.8}/>}
          </button>

          {/* Notifications */}
          <button className={s.iconBtn} title="Notifications">
            <Bell size={16} strokeWidth={1.8}/>
          </button>

          {/* Settings */}
          <button
            className={`${s.iconBtn} ${showSettings ? s.iconBtnActive : ''}`}
            onClick={() => setShowSettings(true)}
            title="Settings"
          >
            <Settings size={16} strokeWidth={1.8}/>
          </button>

          <div className={s.divider}/>

          {/* User profile */}
          <button
            className={s.profileBtn}
            onClick={() => setShowProfile(!showProfile)}
          >
            <div className={s.avatar}>{initials}</div>
            <div className={s.profileInfo}>
              <span className={s.profileName}>{user?.fullName || 'Radiologist'}</span>
              <span className={s.profileRole}>Senior Radiologist</span>
            </div>
            <ChevronDown size={13} className={`${s.chevron} ${showProfile ? s.chevronOpen : ''}`}/>
          </button>

          {/* Profile dropdown */}
          {showProfile && (
            <div className={s.profileDrop} onMouseLeave={() => setShowProfile(false)}>
              <div className={s.profileDropHeader}>
                <div className={s.dropAvatar}>{initials}</div>
                <div>
                  <p className={s.dropName}>{user?.fullName}</p>
                  <p className={s.dropEmail}>{user?.email}</p>
                </div>
              </div>
              <div className={s.dropDivider}/>
              <button className={s.dropItem} onClick={() => setShowSettings(true)}>
                <Settings size={13}/> Settings
              </button>
              <button className={s.dropItem} onClick={toggleTheme}>
                {theme === 'light' ? <Moon size={13}/> : <Sun size={13}/>}
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>
          )}
        </div>
      </nav>

      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)}/>}
    </>
  );
}
