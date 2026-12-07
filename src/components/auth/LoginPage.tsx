import React, { useState } from 'react';
import { LockKeyhole, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить вход.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F6F4] flex items-center justify-center px-4 py-10">
      <section className="w-full max-w-md bg-white border border-[#DCE1DC] rounded-lg shadow-sm p-7">
        <div className="w-11 h-11 rounded-md bg-[#1B5E3F] text-white flex items-center justify-center">
          <LockKeyhole className="w-5 h-5" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#1B5E3F]">
          Мульминское сельское поселение
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#1B2420]">Вход в систему</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64716B]">
          Для доступа к реестрам объектов благоустройства войдите по электронной почте и паролю.
        </p>

        <form onSubmit={(event) => void submit(event)} className="mt-6 space-y-4">
          <label className="block">
            <span className="block text-sm font-medium text-[#37433E] mb-1.5">Электронная почта</span>
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded border border-[#C4CCC5] px-3 py-2.5 text-sm outline-none focus:border-[#1B5E3F] focus:ring-2 focus:ring-[#1B5E3F]/10"
              placeholder="name@example.com"
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-[#37433E] mb-1.5">Пароль</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded border border-[#C4CCC5] px-3 py-2.5 text-sm outline-none focus:border-[#1B5E3F] focus:ring-2 focus:ring-[#1B5E3F]/10"
              placeholder="Введите пароль"
            />
          </label>

          {error && (
            <div role="alert" className="rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !email.trim() || !password}
            className="w-full inline-flex items-center justify-center gap-2 rounded bg-[#1B5E3F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#144930] disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            {busy ? 'Выполняется вход…' : 'Войти'}
          </button>
        </form>

        <p className="mt-5 border-t border-[#ECEFEC] pt-4 text-xs leading-relaxed text-[#64716B]">
          Регистрация доступна только через администратора системы. Это учебная разработка, а не официальный сайт сельсовета.
        </p>
      </section>
    </main>
  );
};
