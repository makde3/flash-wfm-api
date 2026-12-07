export const URL_EZ_PEOPLE = 'https://ez-people.vercel.app';
export const JOURS_API_MAX = 35;

export const SKILLS_EZ = [
  { code: 'SUPPORT_N1', libelle: 'Support N1' },
  { code: 'FACTU', libelle: 'Facturation' },
  { code: 'ONBOARDING', libelle: 'Onboarding' },
  { code: 'CC_BO', libelle: 'Back-Office' },
  { code: 'VIP_CARE', libelle: 'Rétention & VIP' },
] as const;

const LIBELLES = new Map<string, string>(SKILLS_EZ.map((skill) => [skill.code, skill.libelle]));

export type LigneCapacite = {
  team_name: string;
  skill_code: string;
  gross_fte: number;
  net_fte: number;
  shrinkage_rate: number;
  absenteeism_rate: number;
};

export type ReponseCapacite = {
  summary: unknown;
  rows: LigneCapacite[];
};

export function libelleSkill(code: string) {
  return LIBELLES.get(code.trim().toUpperCase()) ?? code;
}

export function midi(date: Date) {
  const copie = new Date(date);
  copie.setHours(12, 0, 0, 0);
  return copie;
}

export function ajouterJours(date: Date, jours: number) {
  const copie = new Date(date);
  copie.setDate(copie.getDate() + jours);
  return copie;
}

export function lundiDe(date: Date) {
  const ancre = midi(date);
  const jour = ancre.getDay();
  const delta = jour === 0 ? -6 : 1 - jour;
  return ajouterJours(ancre, delta);
}

export function versIso(date: Date) {
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mois}-${jour}`;
}

export function lireIso(valeur: string) {
  const correspondance = valeur.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!correspondance) return null;
  const date = new Date(Number(correspondance[1]), Number(correspondance[2]) - 1, Number(correspondance[3]), 12, 0, 0, 0);
  if (Number.isNaN(date.getTime()) || date.getMonth() !== Number(correspondance[2]) - 1) return null;
  return date;
}

export function afficherIso(valeur: string) {
  const date = lireIso(valeur);
  if (!date) return valeur;
  return date.toLocaleDateString('fr-FR');
}

export function periodeSemaine(lundi: Date) {
  return { start: versIso(lundi), end: versIso(ajouterJours(lundi, 4)) };
}

export const CLE_URL_EZ = 'ez_people_url';
export const CLE_API_EZ = 'ez_people_key';
export const CLE_DEBUT_EZ = 'ez_people_start';
export const CLE_FIN_EZ = 'ez_people_end';

export function lireReglageEzPeople() {
  const semaine = periodeSemaine(lundiDe(new Date()));
  if (typeof localStorage === 'undefined') {
    return { url: URL_EZ_PEOPLE, cle: '', start: semaine.start, end: semaine.end };
  }
  return {
    url: localStorage.getItem(CLE_URL_EZ) || URL_EZ_PEOPLE,
    cle: localStorage.getItem(CLE_API_EZ) || '',
    start: localStorage.getItem(CLE_DEBUT_EZ) || semaine.start,
    end: localStorage.getItem(CLE_FIN_EZ) || semaine.end,
  };
}

export function ecrireReglageEzPeople(reglage: { url: string; cle: string; start: string; end: string }) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(CLE_URL_EZ, reglage.url.trim());
  localStorage.setItem(CLE_API_EZ, reglage.cle.trim());
  localStorage.setItem(CLE_DEBUT_EZ, reglage.start);
  localStorage.setItem(CLE_FIN_EZ, reglage.end);
}

export function periodeMois(ancre: Date) {
  const debut = new Date(ancre.getFullYear(), ancre.getMonth(), 1, 12, 0, 0, 0);
  const finMois = new Date(ancre.getFullYear(), ancre.getMonth() + 1, 0, 12, 0, 0, 0);
  const plafond = ajouterJours(debut, JOURS_API_MAX - 1);
  const fin = finMois.getTime() > plafond.getTime() ? plafond : finMois;
  return { start: versIso(debut), end: versIso(fin), tronque: fin.getTime() < finMois.getTime() };
}

export function bornerPlage(start: string, end: string) {
  const debut = lireIso(start);
  const fin = lireIso(end);
  if (!debut || !fin) return null;
  if (fin.getTime() < debut.getTime()) return null;
  const plafond = ajouterJours(debut, JOURS_API_MAX - 1);
  const retenue = fin.getTime() > plafond.getTime() ? plafond : fin;
  return { start: versIso(debut), end: versIso(retenue), tronque: retenue.getTime() < fin.getTime() };
}

export function tauxDemarque(valeur: number) {
  if (!Number.isFinite(valeur)) return null;
  const pourcent = Math.abs(valeur) <= 1 ? valeur * 100 : valeur;
  return Math.round(pourcent * 10) / 10;
}

export function ligneDuSkill(rows: LigneCapacite[], skill: string) {
  const code = skill.trim().toUpperCase();
  return rows.find((ligne) => ligne.skill_code.trim().toUpperCase() === code) ?? null;
}

function nombreApi(valeur: unknown) {
  if (typeof valeur === 'number' && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === 'string' && valeur.trim()) {
    const lu = Number(valeur.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(lu) ? lu : null;
  }
  return null;
}

function ligneApi(valeur: unknown): LigneCapacite | null {
  if (!valeur || typeof valeur !== 'object') return null;
  const ligne = valeur as Record<string, unknown>;
  const skill = String(ligne.skill_code ?? '').trim();
  const net = nombreApi(ligne.net_fte);
  const brut = nombreApi(ligne.gross_fte);
  const demarque = nombreApi(ligne.shrinkage_rate);
  const absence = nombreApi(ligne.absenteeism_rate);
  if (!skill || net == null || brut == null || demarque == null || absence == null) return null;
  return {
    team_name: String(ligne.team_name ?? ''),
    skill_code: skill,
    gross_fte: brut,
    net_fte: net,
    shrinkage_rate: demarque,
    absenteeism_rate: absence,
  };
}

export async function lireCapacite(base: string, cle: string, start: string, end: string): Promise<ReponseCapacite> {
  const racine = base.trim().replace(/\/$/, '');
  let url: URL;
  try {
    url = new URL('/api/v1/capacity', racine.endsWith('/') ? racine : `${racine}/`);
  } catch {
    throw new Error('Indiquez une URL E-Z People valide, par exemple https://ez-people.vercel.app.');
  }
  if (url.protocol !== 'https:') throw new Error('L’URL E-Z People doit commencer par https://.');
  url.searchParams.set('start', start);
  url.searchParams.set('end', end);
  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${cle.trim()}`,
      },
    });
  } catch {
    throw new Error('E-Z People est injoignable. Vérifiez l’URL et que l’API autorise cette origine.');
  }
  const texte = await response.text();
  let data: { summary?: unknown; rows?: unknown; detail?: unknown; message?: unknown } | null = null;
  if (texte) {
    try {
      data = JSON.parse(texte) as { summary?: unknown; rows?: unknown; detail?: unknown; message?: unknown };
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : typeof data?.message === 'string' ? data.message : '';
    if (response.status === 401 || response.status === 403) throw new Error(detail || 'Clé API refusée par E-Z People.');
    throw new Error(detail || `E-Z People a répondu ${response.status}.`);
  }
  const brut = Array.isArray(data?.rows) ? data.rows : [];
  return { summary: data?.summary ?? null, rows: brut.map(ligneApi).filter((ligne): ligne is LigneCapacite => ligne != null) };
}
