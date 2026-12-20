# Gestiune Teritorii

Aplicație web PWA (iOS, Android, Desktop) pentru monitorizarea rapidă a repartizării a **105 teritorii (`4–108`)**, cu termen maxim de păstrare de **4 luni** și prag de avertizare cu **14 zile** înainte de scadență.

## Arhitectură
- **`src/domain/`** — logică pură TypeScript (calcul exact la 4 luni calendaristice, clasificare statusuri, zile libere, normalizare text fără diacritice), acoperită cu teste unitare Vitest.
- **`src/data/`** — Data Access Layer (Repository Pattern) care izolează complet Supabase.
- **`src/ui/`** — componente subțiri mobile-first (Tailwind CSS + `lucide-react`), Dark Mode implicit cu comutare pe Light Mode.
- **`supabase/schema.sql`** — schema SQL idempotentă (tabele, constrângeri, index unic pentru atribuire activă, RLS și seed `4–108`).

---

## 1. Configurare Supabase

1. Creează un proiect gratuit pe [supabase.com](https://supabase.com).
2. Deschide **SQL Editor** → **New query**, copiază întregul conținut al fișierului `supabase/schema.sql` și apasă **Run**.
   - Scriptul este idempotent (poate fi rulat din nou fără erori) și populează automat teritoriile `4–108`.
3. Din **Project Settings → API**, copiază:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)

## 2. Crearea contului de autentificare

1. În Supabase, mergi la **Authentication → Users** → **Add user → Create new user**.
2. Introdu adresa de email și parola pe care le vor folosi cei 2 utilizatori.
3. Lasă bifată opțiunea **Auto Confirm User** și apasă **Create user**.
4. *(Opțional)* În **Authentication → Providers → Email**, poți dezactiva **Confirm email** și înregistrările noi din **Authentication → Sign In / Providers** pentru a păstra accesul strict la contul creat manual.

## 3. Rulare locală

```bash
cp .env.example .env.local
# Completează VITE_SUPABASE_URL și VITE_SUPABASE_ANON_KEY în .env.local

npm install
npm run dev
```

Comenzi de verificare:
```bash
npm test        # Rulează testele unitare (Vitest)
npm run build   # Verifică TypeScript + generează build-ul PWA de producție
```

## 4. Deploy gratuit pe Vercel (din GitHub)

1. Urcă proiectul într-un repository pe GitHub.
2. Conectează-te pe [vercel.com](https://vercel.com) → **Add New… → Project** și importă repository-ul.
3. Vercel detectează automat presetul **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. În secțiunea **Environment Variables**, adaugă:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Apasă **Deploy**. Orice `git push` ulterior pe `main` va actualiza aplicația automat.

## 5. Instalare pe telefon (PWA)
- **Android (Chrome):** deschide aplicația → meniul `⋮` → **Instalează aplicația** (*Add to Home screen*).
- **iOS (Safari):** deschide aplicația → butonul **Share** → **Add to Home Screen** (*Adaugă pe ecranul principal*).
