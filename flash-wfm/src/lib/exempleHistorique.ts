export const ENTETE_MODELE = ['Date', 'File', 'Volume', 'DMT'] as const;
export const SKILLS_EXEMPLE = ['SUPPORT_N1', 'FACTU', 'ONBOARDING', 'CC_BO', 'VIP_CARE'] as const;

const PROFIL_EXEMPLE: Record<(typeof SKILLS_EXEMPLE)[number], { part: number; dmt: number }> = {
  SUPPORT_N1: { part: 1, dmt: 280 },
  FACTU: { part: 0.55, dmt: 420 },
  ONBOARDING: { part: 0.35, dmt: 640 },
  CC_BO: { part: 0.48, dmt: 360 },
  VIP_CARE: { part: 0.22, dmt: 510 },
};

export type JourEtpExemple = { date: string; etp: number };

function ancreMidi(aujourdHui: Date): Date {
  const ancre = new Date(aujourdHui);
  ancre.setHours(12, 0, 0, 0);
  return ancre;
}

function ajouterJours(date: Date, jours: number): Date {
  const copie = new Date(date);
  copie.setDate(copie.getDate() + jours);
  return copie;
}

function formaterJour(date: Date): string {
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${jour}/${mois}/${date.getFullYear()}`;
}

function joursDemo() {
  const jours: Date[] = [];
  const debut = new Date(2026, 10, 1, 12, 0, 0, 0);
  const fin = new Date(2026, 11, 31, 12, 0, 0, 0);
  for (let date = debut; date.getTime() <= fin.getTime(); date = ajouterJours(date, 1)) jours.push(date);
  return jours;
}

export function lignesModele(): (string | number)[][] {
  return [
    [...ENTETE_MODELE],
    ...joursDemo().slice(0, 2).flatMap((date) => SKILLS_EXEMPLE.map((skill) => {
      const profil = PROFIL_EXEMPLE[skill];
      const weekend = date.getDay() === 0 || date.getDay() === 6;
      const volume = Math.max(4, Math.round((weekend ? 22 : 120) * profil.part));
      return [formaterJour(date), skill, volume, profil.dmt];
    })),
  ];
}

export function historiqueExemple(): Record<string, string | number>[] {
  return joursDemo().flatMap((date, index) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const dateTexte = formaterJour(date);
    return SKILLS_EXEMPLE.map((skill) => {
      const profil = PROFIL_EXEMPLE[skill];
      const base = weekend ? 20 : 118;
      const volume = Math.max(4, Math.round(base * profil.part + ((index * 7) % 17)));
      return { Date: dateTexte, File: skill, Volume: volume, DMT: profil.dmt };
    });
  });
}

/** Effectif combiné des files E-Z Suite, plus bas le week-end pour laisser voir des écarts. */
function etpCombine(date: Date): number {
  const semaine = [6, 18, 17, 16, 16, 15, 7];
  return semaine[date.getDay()] ?? 16;
}

/**
 * Planning futur aligné sur les deux horizons du moteur :
 * court terme = 30 jours à partir du 1er du mois prochain,
 * long terme = 365 jours à partir du 1er du mois en cours.
 * Les jours déjà passés sont exclus : la série commence demain.
 */
export function planningEtpExemple(aujourdHui = new Date()): JourEtpExemple[] {
  const ancre = ancreMidi(aujourdHui);
  const debutMois = new Date(ancre.getFullYear(), ancre.getMonth(), 1, 12, 0, 0, 0);
  const finLongTerme = ajouterJours(debutMois, 365);
  const debutCourtTerme = new Date(ancre.getFullYear(), ancre.getMonth() + 1, 1, 12, 0, 0, 0);
  const finCourtTerme = ajouterJours(debutCourtTerme, 12 * 30);
  const fin = finLongTerme.getTime() > finCourtTerme.getTime() ? finLongTerme : finCourtTerme;
  const planning: JourEtpExemple[] = [];
  for (let date = ajouterJours(ancre, 1); date < fin; date = ajouterJours(date, 1)) {
    planning.push({ date: formaterJour(date), etp: etpCombine(date) });
  }
  return planning;
}

export function lignesModeleEtp(aujourdHui = new Date()): (string | number)[][] {
  const planning = planningEtpExemple(aujourdHui);
  return [
    ['Date', 'ETP'],
    ...planning.slice(0, 2).map((ligne) => [ligne.date, ligne.etp]),
  ];
}
