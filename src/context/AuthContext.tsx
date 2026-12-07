import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppUser, DataService, RegisterInput } from '../lib/types';
import { getService } from '../lib/service';

interface AuthCtx {
  user: AppUser | null;
  loading: boolean;
  service: DataService | null;
  signIn(email: string, password: string): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  signOut(): Promise<void>;
  updateProfile(data: Partial<Pick<AppUser, 'name' | 'phone' | 'department'>>): Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [service, setService] = useState<DataService | null>(null);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    getService().then((svc) => {
      setService(svc);
      unsub = svc.onAuthChange((u) => {
        setUser(u);
        setLoading(false);
      });
    });
    return () => unsub?.();
  }, []);

  const signIn = async (email: string, password: string) => {
    const svc = service ?? (await getService());
    const u = await svc.signIn(email, password);
    setUser(u);
  };

  const register = async (input: RegisterInput) => {
    const svc = service ?? (await getService());
    const u = await svc.register(input);
    setUser(u);
  };

  const signOut = async () => {
    const svc = service ?? (await getService());
    await svc.signOut();
    setUser(null);
  };

  const updateProfile = async (data: Partial<Pick<AppUser, 'name' | 'phone' | 'department'>>) => {
    if (!user) return;
    const svc = service ?? (await getService());
    const u = await svc.updateProfile(user.uid, data);
    setUser(u);
  };

  return <Ctx.Provider value={{ user, loading, service, signIn, register, signOut, updateProfile }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
