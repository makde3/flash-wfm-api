import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import {
  JOURS_API_MAX,
  URL_EZ_PEOPLE,
  afficherIso,
  ajouterJours,
  bornerPlage,
  lundiDe,
  ligneDuSkill,
  lireCapacite,
  libelleSkill,
  periodeMois,
  periodeSemaine,
  tauxDemarque,
  versIso,
  type LigneCapacite,
} from '../lib/ezPeople';

const CLE_URL = 'ez_people_url';
const CLE_API = 'ez_people_key';

type ModePeriode = 'semaine' | 'mois' | 'libre';

type Props = {
  skill: string;
  skills: string[];
  etpRequis: number | null;
  onSkill: (skill: string) => void;
  onInjecter: (skill: string, shrinkage: string, netFte: string) => void;
};

function lireLocal(cle: string, secours: string) {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return secours;
  return localStorage.getItem(cle) || secours;
}

function ecrireLocal(cle: string, valeur: string) {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  localStorage.setItem(cle, valeur);
}

function ecartTexte(net: number, requis: number | null) {
  if (requis == null || !Number.isFinite(requis)) return null;
  const ecart = Math.round((net - requis) * 10) / 10;
  const libelle = ecart > 0.05 ? 'Surplus' : ecart < -0.05 ? 'Déficit' : 'Équilibre';
  const valeur = ecart > 0 ? `+${ecart.toLocaleString('fr-FR')}` : ecart.toLocaleString('fr-FR');
  return { libelle, valeur: `${libelle} ETP : ${valeur}` };
}

export default function IntegrationsEzPeople({ skill, skills, etpRequis, onSkill, onInjecter }: Props) {
  const [url, setUrl] = useState(URL_EZ_PEOPLE);
  const [cle, setCle] = useState('');
  const [mode, setMode] = useState<ModePeriode>('semaine');
  const [lundi, setLundi] = useState(() => lundiDe(new Date()));
  const [mois, setMois] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12));
  const [du, setDu] = useState(() => periodeSemaine(lundiDe(new Date())).start);
  const [au, setAu] = useState(() => periodeSemaine(lundiDe(new Date())).end);
  const [plage, setPlage] = useState<{ start: string; end: string } | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [ligne, setLigne] = useState<LigneCapacite | null>(null);

  useEffect(() => {
    setUrl(lireLocal(CLE_URL, URL_EZ_PEOPLE));
    setCle(lireLocal(CLE_API, ''));
  }, []);

  const semaine = periodeSemaine(lundi);
  const moisCourant = periodeMois(mois);
  const periode = mode === 'semaine' ? semaine : mode === 'mois' ? moisCourant : plage;

  const synchroniser = async () => {
    if (!cle.trim()) {
      setErreur('Indiquez la clé API E-Z People (ezp_live_…).');
      setMessage('');
      return;
    }
    if (mode === 'libre' && !plage) {
      setErreur('Appliquez la plage libre avant de synchroniser.');
      setMessage('');
      return;
    }
    if (!periode || !skill) {
      setErreur('Sélectionnez une file et une période avant de synchroniser.');
      return;
    }
    setEnCours(true);
    setErreur('');
    setMessage('');
    try {
      ecrireLocal(CLE_URL, url.trim());
      ecrireLocal(CLE_API, cle.trim());
      const reponse = await lireCapacite(url, cle, periode.start, periode.end);
      const retenue = ligneDuSkill(reponse.rows, skill);
      if (!retenue) {
        setLigne(null);
        setErreur(`Aucune capacité pour ${libelleSkill(skill)} entre le ${afficherIso(periode.start)} et le ${afficherIso(periode.end)}.`);
        return;
      }
      const demarque = tauxDemarque(retenue.shrinkage_rate);
      if (demarque == null) {
        setErreur('Le taux de démarque reçu est illisible.');
        return;
      }
      const net = String(Math.round(retenue.net_fte * 10) / 10);
      onInjecter(skill, String(demarque), net);
      setLigne(retenue);
      const teams = retenue.team_name ? ` · ${retenue.team_name}` : '';
      setMessage(`Capacité synchronisée pour ${libelleSkill(skill)}${teams}. ${reponse.rows.length.toLocaleString('fr-FR')} ligne(s) lue(s).`);
    } catch (error) {
      setLigne(null);
      setErreur(error instanceof Error ? error.message : 'Synchronisation impossible.');
    } finally {
      setEnCours(false);
    }
  };

  const appliquerPlage = () => {
    const borne = bornerPlage(du, au);
    if (!borne) {
      setErreur('Indiquez une plage Du / Au valide, au format AAAA-MM-JJ.');
      setMessage('');
      return;
    }
    setPlage({ start: borne.start, end: borne.end });
    setErreur('');
    setMessage(borne.tronque
      ? `Plage appliquée du ${afficherIso(borne.start)} au ${afficherIso(borne.end)}. L’appel API est limité à ${JOURS_API_MAX} jours.`
      : `Plage appliquée du ${afficherIso(borne.start)} au ${afficherIso(borne.end)}.`);
  };

  const demarque = ligne ? tauxDemarque(ligne.shrinkage_rate) : null;
  const ecart = ligne && demarque != null ? ecartTexte(ligne.net_fte, etpRequis) : null;

  return (
    <View style={styles.carte}>
      <Text style={styles.kicker}>Intégrations</Text>
      <Text style={styles.titre}>E-Z People</Text>
      <Text style={styles.lead}>Récupère le taux de démarque et l’ETP net disponible, puis les place en regard de l’ETP requis Erlang C.</Text>
      <View style={styles.champs}>
        <View style={styles.champ}>
          <Text style={styles.label}>URL E-Z People</Text>
          <TextInput style={styles.input} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} placeholder={URL_EZ_PEOPLE} placeholderTextColor="#94A3B8" />
        </View>
        <View style={styles.champ}>
          <Text style={styles.label}>Clé API</Text>
          <TextInput style={styles.input} value={cle} onChangeText={setCle} autoCapitalize="none" autoCorrect={false} secureTextEntry placeholder="ezp_live_..." placeholderTextColor="#94A3B8" />
        </View>
      </View>
      {skills.length > 1 ? (
        <View style={styles.skills}>
          {skills.map((code) => {
            const actif = code === skill;
            return (
              <TouchableOpacity key={code} style={[styles.skill, actif && styles.skillOn]} onPress={() => onSkill(code)}>
                <Text style={[styles.skillTexte, actif && styles.skillTexteOn]}>{libelleSkill(code)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
      <View style={styles.modes}>
        {([
          ['semaine', 'Semaine'],
          ['mois', 'Mois'],
          ['libre', 'Plage libre'],
        ] as const).map(([id, libelle]) => (
          <TouchableOpacity key={id} style={[styles.mode, mode === id && styles.modeOn]} onPress={() => setMode(id)}>
            <Text style={[styles.modeTexte, mode === id && styles.modeTexteOn]}>{libelle}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {mode === 'semaine' ? (
        <View style={styles.navigateur}>
          <TouchableOpacity style={styles.fleche} onPress={() => setLundi((actuel) => ajouterJours(actuel, -7))} accessibilityLabel="Semaine précédente">
            <Text style={styles.flecheTexte}>{'<'}</Text>
          </TouchableOpacity>
          <Text style={styles.periode}>Semaine du {afficherIso(semaine.start)} au {afficherIso(semaine.end)}</Text>
          <TouchableOpacity style={styles.fleche} onPress={() => setLundi((actuel) => ajouterJours(actuel, 7))} accessibilityLabel="Semaine suivante">
            <Text style={styles.flecheTexte}>{'>'}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {mode === 'mois' ? (
        <View style={styles.navigateur}>
          <TouchableOpacity style={styles.fleche} onPress={() => setMois((actuel) => new Date(actuel.getFullYear(), actuel.getMonth() - 1, 1, 12))} accessibilityLabel="Mois précédent">
            <Text style={styles.flecheTexte}>{'<'}</Text>
          </TouchableOpacity>
          <Text style={styles.periode}>
            {mois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })} · {afficherIso(moisCourant.start)} – {afficherIso(moisCourant.end)}
          </Text>
          <TouchableOpacity style={styles.fleche} onPress={() => setMois((actuel) => new Date(actuel.getFullYear(), actuel.getMonth() + 1, 1, 12))} accessibilityLabel="Mois suivant">
            <Text style={styles.flecheTexte}>{'>'}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {mode === 'mois' && moisCourant.tronque ? <Text style={styles.hint}>L’appel API est borné à {JOURS_API_MAX} jours.</Text> : null}
      {mode === 'libre' ? (
        <View style={styles.libre}>
          <View style={styles.champCourt}>
            <Text style={styles.label}>Du</Text>
            <TextInput style={styles.input} value={du} onChangeText={setDu} autoCapitalize="none" placeholder="AAAA-MM-JJ" placeholderTextColor="#94A3B8" />
          </View>
          <View style={styles.champCourt}>
            <Text style={styles.label}>Au</Text>
            <TextInput style={styles.input} value={au} onChangeText={setAu} autoCapitalize="none" placeholder="AAAA-MM-JJ" placeholderTextColor="#94A3B8" />
          </View>
          <TouchableOpacity style={styles.secondaire} onPress={appliquerPlage}>
            <Text style={styles.secondaireTexte}>Appliquer</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      <TouchableOpacity style={[styles.principal, enCours && styles.principalOff]} onPress={() => { void synchroniser(); }} disabled={enCours}>
        {enCours ? <ActivityIndicator color="#0F2D46" /> : <Text style={styles.principalTexte}>Tester & Synchroniser</Text>}
      </TouchableOpacity>
      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
      {ligne && demarque != null ? (
        <View style={styles.bilan}>
          <Text style={styles.bilanLigne}>Taux de démarque (%) : {demarque.toLocaleString('fr-FR')}</Text>
          <Text style={styles.bilanLigne}>ETP net disponible : {ligne.net_fte.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</Text>
          <Text style={styles.bilanLigne}>ETP requis (Erlang C) : {etpRequis != null ? etpRequis.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '—'}</Text>
          <Text style={styles.bilanEcart}>{ecart ? ecart.valeur : 'Calculez le plan pour afficher le surplus ou le déficit ETP.'}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', padding: 16, gap: 10, marginBottom: 16 },
  kicker: { color: '#F59E0B', fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  titre: { color: '#0F2D46', fontSize: 18, fontWeight: '700' },
  lead: { color: '#1E293B', fontSize: 14, lineHeight: 20 },
  champs: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  champ: { flexGrow: 1, flexBasis: 240, gap: 4 },
  champCourt: { width: 150, gap: 4 },
  label: { color: '#1E293B', fontSize: 12, fontWeight: '600' },
  input: { minHeight: 40, borderWidth: 1, borderColor: '#E2E0D8', borderRadius: 8, paddingHorizontal: 12, color: '#1E293B', backgroundColor: '#FFFFFF', fontSize: 14 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skill: { minHeight: 40, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', backgroundColor: '#FFFFFF', justifyContent: 'center' },
  skillOn: { backgroundColor: '#0F2D46', borderColor: '#0F2D46' },
  skillTexte: { color: '#1E293B', fontSize: 13, fontWeight: '600' },
  skillTexteOn: { color: '#FFFFFF' },
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mode: { minHeight: 40, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  modeOn: { backgroundColor: '#0F2D46', borderColor: '#0F2D46' },
  modeTexte: { color: '#0F2D46', fontSize: 14, fontWeight: '600' },
  modeTexteOn: { color: '#FFFFFF' },
  navigateur: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fleche: { width: 40, minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  flecheTexte: { color: '#0F2D46', fontSize: 18, fontWeight: '700' },
  periode: { flex: 1, color: '#1E293B', fontSize: 14, fontWeight: '600' },
  libre: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 },
  secondaire: { minHeight: 40, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#0F2D46', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  secondaireTexte: { color: '#0F2D46', fontSize: 14, fontWeight: '600' },
  principal: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F4C430', alignItems: 'center', justifyContent: 'center' },
  principalOff: { opacity: 0.6 },
  principalTexte: { color: '#0F2D46', fontSize: 14, fontWeight: '600' },
  hint: { color: '#687581', fontSize: 12 },
  ok: { color: '#1F7A4D', fontSize: 13, lineHeight: 18 },
  erreur: { color: '#A33B32', fontSize: 13, lineHeight: 18 },
  bilan: { backgroundColor: '#F7F6F1', borderRadius: 8, padding: 12, gap: 4 },
  bilanLigne: { color: '#1E293B', fontSize: 14 },
  bilanEcart: { color: '#0F2D46', fontSize: 15, fontWeight: '700', marginTop: 4 },
});
