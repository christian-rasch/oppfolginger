// Supabase Edge Function: drivmap-innlogging — gir DrivApp en ENGANGSINNLOGGING til Oppfølginger for én selger.
//
// Hvorfor: Oppfølginger vises i et panel (ramme) inne i DrivApp-kartet. I DrivApp-appen på iPad har Oppfølginger ingen
// innlogging fra før, og Googles innloggingsside lar seg ikke vise i en ramme. DrivApp vet hvem som er innlogget der
// (samme @snodriv.no-adresse), så DrivApp-serveren spør her og gir engangskoden videre til appen i ramma, som bytter den
// i en vanlig innlogging med verifyOtp({token_hash, type:'magiclink'}).
//
// Server til server: kalles bare av DrivApp-serveren, aldri fra en nettleser. Deployes med verify_jwt=false; identiteten
// er den delte hemmeligheten i hodet «x-drivmap-secret» (minst 32 tegn – ligger i DrivApp som OPPFOLGINGER_LOGIN_SECRET).
// Her ligger bare sha256-hashen av den, i tabellen oppf_drivmap_nokkel (supabase/sql/2026-11-29-drivmap-innlogging.sql).
// Er Supabase-secret DRIVMAP_SECRET satt, godtas den også. Uten noen av delene svarer funksjonen 401 på alt.
// 10.12.2026: også Norgeskart (adresser.snodriv.no) bruker funksjonen, med sin egen hemmelighet (rad 2 i tabellen).
//
// Inn:  POST {"email":"fornavn.etternavn@snodriv.no"}
// Ut:   200 {"ok":true,"token_hash":"…"}   engangskode, gyldig så lenge prosjektets e-postkoder er det (vanligvis 1 time)
//       404 {"ok":false}                    ingen slik konto (kontoer lages bare ved Google-innlogging i appen selv)
//       401 / 400 / 405 / 429               feil hemmelighet / ugyldig adresse / feil metode / for mange på kort tid
// Lager ALDRI kontoer, og gir bare koder for @snodriv.no-adresser.
// SUPABASE_URL og SUPABASE_SERVICE_ROLE_KEY injiseres automatisk av Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2'

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const DOMENE = '@snodriv.no'
const MAKS_PR_MIN = 6 // pr. adresse; panelet spør én gang hver gang appen lastes i det

const json = (o: unknown, status = 200) =>
  Response.json(o, { status, headers: { 'cache-control': 'no-store' } })

// sammenlign uten å røpe hvor langt inn i hemmeligheten det stemte
async function lik(a: string, b: string): Promise<boolean> {
  const h = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
  const [x, y] = await Promise.all([h(a), h(b)])
  let ulik = 0
  for (let i = 0; i < x.length; i++) ulik |= x[i] ^ y[i]
  return ulik === 0
}

async function sha256hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// hashene fra tabellen, husket i 5 minutter pr. isolat (bytte av hemmelighet slår altså inn innen 5 min).
// Én rad per kilde (10.12.2026): id 1 = DrivApp, id 2 = Norgeskart (adresser.snodriv.no) — hver har sin egen hemmelighet.
let lagret: { hasher: string[]; hentet: number } | null = null
async function lagredeHasher(): Promise<string[]> {
  if (lagret && Date.now() - lagret.hentet < 300_000) return lagret.hasher
  const { data, error } = await sb.from('oppf_drivmap_nokkel').select('key_hash').order('id').limit(10)
  if (error) return []
  lagret = { hasher: (data || []).map((r) => String((r && r.key_hash) || '').trim().toLowerCase()).filter((h) => /^[0-9a-f]{64}$/.test(h)), hentet: Date.now() }
  return lagret.hasher
}

async function riktigHemmelighet(fikk: string): Promise<boolean> {
  if (fikk.length < 32) return false
  const env = (Deno.env.get('DRIVMAP_SECRET') || '').trim()
  if (env.length >= 32 && (await lik(fikk, env))) return true
  const hasher = await lagredeHasher()
  const min = await sha256hex(fikk)
  let ok = false
  for (const h of hasher) if (await lik(min, h)) ok = true // alle sammenlignes, ingen tidlig utgang
  return ok
}

const sistSpurt = new Map<string, number[]>() // pr. isolat – en enkel brems, hemmeligheten er selve låsen

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false, feil: 'bruk POST' }, 405)
  const fikk = (req.headers.get('x-drivmap-secret') || '').trim()
  if (!(await riktigHemmelighet(fikk))) return json({ ok: false }, 401)

  let email = ''
  try {
    const kropp = await req.json()
    email = String((kropp && kropp.email) || '').trim().toLowerCase()
  } catch (_e) { /* tom/ugyldig kropp → 400 under */ }
  if (!/^[^@\s]+@[^@\s]+$/.test(email) || !email.endsWith(DOMENE)) return json({ ok: false, feil: 'ugyldig adresse' }, 400)

  const naa = Date.now()
  const nylig = (sistSpurt.get(email) || []).filter((t) => naa - t < 60_000)
  if (nylig.length >= MAKS_PR_MIN) return json({ ok: false, feil: 'for mange' }, 429)
  nylig.push(naa)
  sistSpurt.set(email, nylig)

  // Kontoen må finnes fra før (laget ved Google-innlogging). generateLink skal aldri få lage en ny.
  let finnes = false
  for (let page = 1; page <= 10 && !finnes; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 })
    if (error) return json({ ok: false, feil: 'oppslag feilet' }, 500)
    finnes = data.users.some((u) => (u.email || '').toLowerCase() === email)
    if (data.users.length < 200) break
  }
  if (!finnes) return json({ ok: false }, 404)

  const { data, error } = await sb.auth.admin.generateLink({ type: 'magiclink', email })
  const token_hash = data?.properties?.hashed_token
  if (error || !token_hash) return json({ ok: false, feil: 'fikk ikke laget engangskode' }, 500)
  return json({ ok: true, token_hash })
})
