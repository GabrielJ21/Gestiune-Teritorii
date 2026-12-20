import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export interface AuthSession {
  userId: string;
  email: string | null;
}

export interface AuthRepository {
  isConfigured(): boolean;
  getSession(): Promise<AuthSession | null>;
  signIn(email: string, password: string): Promise<AuthSession>;
  signOut(): Promise<void>;
  onAuthStateChange(listener: (session: AuthSession | null) => void): () => void;
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email sau parolă incorectă.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Adresa de email nu este confirmată în Supabase.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Nu s-a putut contacta serverul. Verifică conexiunea la internet.';
  }
  return 'Autentificarea a eșuat. Încearcă din nou.';
}

export const authRepository: AuthRepository = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async getSession(): Promise<AuthSession | null> {
    if (!isSupabaseConfigured) {
      return null;
    }

    const client = getSupabaseClient();
    const { data, error } = await client.auth.getSession();
    if (error) {
      throw new Error(mapAuthError(error.message));
    }

    if (!data.session?.user) {
      return null;
    }

    return {
      userId: data.session.user.id,
      email: data.session.user.email ?? null,
    };
  },

  async signIn(email: string, password: string): Promise<AuthSession> {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session?.user) {
      throw new Error(mapAuthError(error?.message ?? 'Invalid login credentials'));
    }

    return {
      userId: data.session.user.id,
      email: data.session.user.email ?? null,
    };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured) {
      return;
    }
    const client = getSupabaseClient();
    const { error } = await client.auth.signOut();
    if (error) {
      throw new Error('Deconectarea a eșuat. Încearcă din nou.');
    }
  },

  onAuthStateChange(listener: (session: AuthSession | null) => void): () => void {
    if (!isSupabaseConfigured) {
      return () => undefined;
    }

    const client = getSupabaseClient();
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        listener({
          userId: session.user.id,
          email: session.user.email ?? null,
        });
      } else {
        listener(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  },
};
