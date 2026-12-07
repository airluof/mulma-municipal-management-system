import React, { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

function getLoginErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '';

  if (message.toLowerCase().includes('invalid login credentials')) {
    return 'Неверный адрес электронной почты или пароль.';
  }

  if (message.toLowerCase().includes('email not confirmed')) {
    return 'Почта не подтверждена. Администратор должен создать и подтвердить учётную запись.';
  }

  if (message.toLowerCase().includes('too many requests')) {
    return 'Слишком много попыток. Немного подождите и попробуйте снова.';
  }

  return 'Не удалось войти. Проверьте подключение и данные учётной записи.';
}

export const LoginPage: React.FC = () => {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await signIn(email, password);
    } catch (err) {
      setError(getLoginErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F6F4] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-lg bg-[#1B5E3F] border border-[#2F7D57] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 20h16" strokeLinecap="round" />
              <path d="M6 20V9l6-5 6 5v11" strokeLinejoin="round" />
              <path d="M12 20v-7" strokeLinecap="round" />
              <path d="M9.5 13.5L12 11l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <div className="text-base font-semibold text-[#1B2420]">Мульминское СП</div>
            <div className="text-xs text-[#64716B] mt-0.5">Учёт объектов благоустройства</div>
          </div>
        </div>

        <section className="bg-white border border-[#DCE1DC] rounded-lg shadow-sm p-6 sm:p-8">
          <div className="w-10 h-10 rounded-md bg-[#E9F1EC] text-[#1B5E3F] flex items-center justify-center mb-5">
            <ShieldCheck className="w-5 h-5" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#1B2420]">Вход в систему</h1>
          <p className="mt-1.5 text-sm text-[#64716B] leading-relaxed">
            Введите данные учётной записи, выданной администратором.
          </p>

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#37433E] mb-1.5">
                Электронная почта
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#88958E]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@mail.ru"
                  className="w-full h-11 pl-9 pr-3 border border-[#C4CCC5] rounded-md text-sm text-[#1B2420] placeholder:text-[#9AA59E] focus:border-[#1B5E3F] focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]/10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#37433E] mb-1.5">
                Пароль
              </label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#88958E]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Введите пароль"
                  className="w-full h-11 pl-9 pr-11 border border-[#C4CCC5] rounded-md text-sm text-[#1B2420] placeholder:text-[#9AA59E] focus:border-[#1B5E3F] focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64716B] hover:text-[#1B2420]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#991B1B]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !email.trim() || !password}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-md bg-[#1B5E3F] hover:bg-[#144930] text-white text-sm font-medium transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Выполняется вход…' : 'Войти'}
            </button>
          </form>

          <div className="mt-5 border-t border-[#ECEFEC] pt-4 text-xs text-[#64716B] leading-relaxed">
            Регистрация на сайте отключена. Создание и назначение ролей учётным записям выполняет администратор.
          </div>
        </section>

        <p className="mt-5 text-center text-[11px] text-[#88958E]">
          Учебный проект · Демонстрационная информационная система
        </p>
      </div>
    </main>
  );
};
