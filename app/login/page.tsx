'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import toast from 'react-hot-toast';
import s from '@/styles/pages/Login.module.css';

export default function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading, user, init } = useAuthStore();
  const router = useRouter();

  useEffect(() => { init(); }, []);
  useEffect(() => { if (user) router.replace('/workstation'); }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success('Welcome back, Doctor');
      router.push('/workstation');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className={s.page}>
      <div className={s.card}>
        <div className={s.brand}>
          <div className={s.brandMark}>D</div>
          <span className={s.brandName}>DOCNILE</span>
        </div>
        <p className={s.subtitle}>Radiology Reporting Workstation</p>
        <p className={s.accessNote}>Restricted to radiologists only</p>

        <form onSubmit={handleSubmit} className={s.form}>
          <div className={s.field}>
            <label htmlFor="email">Email Address</label>
            <input id="email" type="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="radiologist@hospital.com" required autoFocus/>
          </div>
          <div className={s.field}>
            <label htmlFor="password">Password</label>
            <input id="password" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" required/>
          </div>
          <button type="submit" className={s.btnLogin} disabled={isLoading}>
            {isLoading ? <span className={s.spinner}/> : 'Sign In to Workstation'}
          </button>
        </form>
      </div>
    </div>
  );
}
