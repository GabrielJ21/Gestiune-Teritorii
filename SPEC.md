# SPEC.md — Aplicație PWA pentru Monitorizarea Teritoriilor

## 1. Obiectiv și Context
O aplicație web simplă, instalabilă ca **PWA** (iOS, Android, Windows), folosită de **2 persoane** (cu același cont de autentificare) pentru a monitoriza repartizarea a **105 teritorii** (numerotate de la `4` la `108`).

Scopul principal este înregistrarea rapidă pe teren (flux de ~5 secunde) a predării/returnării unui teritoriu și identificarea imediată a teritoriilor care au depășit termenul maxim de păstrare de **4 luni** sau care stau nerepartizate de mult timp.

**Principiu cheie de produs:** Simplitate extremă. Un singur ecran principal, fără meniuri complexe, fără pagini inutile de setări, fără funcționalitate de export.

---

## 2. Stack Tehnologic Recomandat (100% Gratuit)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **PWA:** `vite-plugin-pwa` (manifest, service worker, iconițe pentru *Add to Home Screen* pe iOS/Android)
- **Backend & DB:** Supabase (PostgreSQL + Auth + Row Level Security)
- **Hosting Frontend:** Vercel sau Cloudflare Pages
- **Notificări automate (opțional, faza 2):** GitHub Actions (cron zilnic) + Telegram Bot API (sau email via Resend)
- **Testare:** Vitest (pentru stratul de domeniu)

---

## 3. Modelul de Date (PostgreSQL / Supabase)

Se respectă principiul **Single Source of Truth**: starea unui teritoriu (activ, liber, depășit, zile nerepartizat) **nu** se stochează în baza de date, ci se calculează din istoricul atribuirilor.

### Tabelul `territories`
Pre-populat (seed) cu ID-urile de la `4` la `108` inclusiv.
| Coloană | Tip | Constrângeri / Note |
| :--- | :--- | :--- |
| `id` | `integer` | `PRIMARY KEY`, `CHECK (id >= 4 AND id <= 108)` |
| `locality` | `text` | `NULL` inițial; editabil ulterior din aplicație |
| `created_at` | `timestamptz` | `DEFAULT now()` |

### Tabelul `assignments`
Păstrează istoricul complet al predărilor (nu se suprascrie).
| Coloană | Tip | Constrângeri / Note |
| :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `territory_id` | `integer` | `NOT NULL REFERENCES territories(id) ON DELETE CASCADE` |
| `assignee_name` | `text` | `NOT NULL` (normalizat: fără spații la capete sau duble) |
| `assigned_at` | `date` | `NOT NULL DEFAULT CURRENT_DATE` |
| `returned_at` | `date` | `NULL` cât timp teritoriul este la persoană |
| `created_at` | `timestamptz` | `DEFAULT now()` |

**Constrângere de integritate:** Un teritoriu nu poate avea mai mult de o atribuire activă simultan:
```sql
CREATE UNIQUE INDEX unique_active_assignment
ON assignments (territory_id)
WHERE returned_at IS NULL;
```

### Securitate (Auth + RLS)
- Un singur cont creat în Supabase Auth (email + parolă), folosit de ambii utilizatori.
- Sesiune persistentă (utilizatorii se loghează o singură dată pe dispozitiv).
- **Row Level Security (RLS)** activat pe ambele tabele: acces `SELECT`, `INSERT`, `UPDATE`, `DELETE` permis exclusiv pentru `auth.role() = 'authenticated'`.

---

## 4. Reguli de Business (Domain Logic)

1. **Termenul maxim:** `4 luni calendaristice` de la `assigned_at`.
2. **Prag de avertizare:** `14 zile` înainte de împlinirea celor 4 luni (configurabil ca o constantă).
3. **Clasificarea stării unui teritoriu:**
   - `OVERDUE` (Roșu): are atribuire activă (`returned_at IS NULL`) și data curentă > `assigned_at + 4 luni`.
   - `DUE_SOON` (Galben): are atribuire activă și mai sunt ≤ 14 zile până la termen.
   - `ACTIVE` (Verde): are atribuire activă și mai sunt > 14 zile până la termen.
   - `AVAILABLE` (Gri/Neutru): nu are atribuire activă.
4. **Durata de inactivitate (pentru `AVAILABLE`):**
   - Dacă există atribuiri anterioare: numărul de zile de la cel mai recent `returned_at` până azi.
   - Dacă nu există nicio atribuire în istoric: se afișează `"Fără istoric"`.
5. **Numele persoanei (câmp text liber):**
   - Introducere manuală (fără dropdown strict / tabel separat de persoane).
   - Sugestii neinvazive prin element nativ HTML `<datalist>` populat dinamic cu numele distincte din istoric.
   - Normalizare la salvare: `trim()` + înlocuire spații multiple cu un singur spațiu.
6. **Căutare și filtrare:**
   - O singură bară de căutare care filtrează simultan după: **numărul teritoriului**, **numele persoanei curente** sau **localitate**.
   - Compararea textului este **case-insensitive** și **fără diacritice** (ex: `"stefan"` găsește `"Ștefan"`).

---

## 5. Interfața Utilizator (Mobile-First, Un Singur Ecran)

Nu se creează bare de navigare cu tab-uri, meniuri laterale (drawer) sau pagini separate de setări.

### Ecranul de Login
- Afișat doar dacă nu există sesiune activă.
- Formular minimalist: email + parolă + buton „Autentificare”.

### Ecranul Principal (Dashboard)
1. **Header compact:** Titlu + bară de căutare rapidă (cu buton `X` de resetare).
2. **Filtre rapide (chips/pills cu contor):**
   - `Toate (105)` | `Depășite (N)` | `Curând (N)` | `Active (N)` | `Libere (N)`
3. **Lista de teritorii:**
   - Sortare implicită utilă: `Depășite` primele, apoi `Curând`, apoi restul în ordinea numărului (sau sortare simplă după număr cu filtrele de sus).
   - Fiecare card/rând afișează:
     - Numărul teritoriului (vizibil, bold) + localitatea (dacă este completată).
     - Indicator vizual de status (culoare).
     - Dacă e activ: numele persoanei + data preluării / cât timp a trecut (sau câte zile mai sunt).
     - Dacă e liber: „Liber de X zile” (sau „Fără istoric”).

### Panou de Detalii / Acțiune (Bottom Sheet pe mobil / Modal pe desktop)
Se deschide la tap/click pe orice teritoriu:
- **Dacă teritoriul este LIBER:**
  - Câmp text pentru numele persoanei (cu `<datalist>`).
  - Câmp dată preluare (precompletat cu data de azi, editabil).
  - Buton principal: **„Predă teritoriul”**.
- **Dacă teritoriul este ACTIV:**
  - Afișează persoana curentă, data preluării și data scadenței (4 luni).
  - Buton principal: **„Marchează ca returnat”** (cu data de azi, editabilă).
- **Localitate (mereu accesibil, discret):**
  - Câmp text inline pentru adăugarea/editarea localității + salvare rapidă.
- **Istoric scurt (colapsabil sau jos în modal):**
  - Ultimele 5 atribuiri (persoană, perioada).

---

## 6. Arhitectura Codului (Principii de Ingineria Programării)

Codul trebuie separat strict pe 3 straturi, cu dependențe unidirecționale (`UI -> Data & Domain`, iar `Domain` nu depinde de nimic):

```text
src/
├── domain/                  # Logică pură TypeScript (0 importuri React sau Supabase)
│   ├── types.ts             # Tipuri: Territory, Assignment, TerritoryStatus, TerritoryView
│   ├── territoryRules.ts    # Calcul termen 4 luni, status, zile libere, normalizare text
│   └── territoryRules.test.ts # Teste unitare (Vitest) pentru toate regulile de business
├── data/                    # Data Access Layer (Repository Pattern)
│   ├── supabaseClient.ts    # Inițializare client Supabase din variabile de mediu
│   └── territoryRepository.ts # Interfață clară: getAll, assign, returnTerritory, updateLocality
├── ui/                      # Componente subțiri (fără logică de calcul sau SQL/Supabase direct)
│   ├── AuthScreen.tsx
│   ├── TerritoryList.tsx
│   ├── TerritoryCard.tsx
│   ├── TerritoryModal.tsx
│   └── StatusBadge.tsx
├── App.tsx
└── main.tsx
```

### Reguli stricte pentru implementare:
- **Fără apeluri Supabase în componente UI:** toate operațiile de citire/scriere trec prin `territoryRepository`.
- **Fără logică de calcul de date în JSX:** toate calculele de status și durată stau în `src/domain/territoryRules.ts`.
- **Variabile de mediu:** `VITE_SUPABASE_URL` și `VITE_SUPABASE_ANON_KEY` în `.env.local` (cu `.env.example` inclus în repo).
- **Seed SQL:** Include un fișier `supabase/schema.sql` complet (tabele, index unic, RLS, și generarea automată a teritoriilor `4..108` folosind `generate_series(4, 108)`).

---

## 7. Notificări Automate la 4 Luni (Faza 2)
După ce aplicația de bază este funcțională, se adaugă un script simplu (rulabil zilnic prin GitHub Actions cron la ora 09:00):
- Interoghează atribuirile active care ating exact termenul de 4 luni (sau pragul de avertizare de 14 zile).
- Trimite un mesaj sumar pe un grup/chat **Telegram** (unde sunt ambii utilizatori) printr-un bot Telegram gratuit.