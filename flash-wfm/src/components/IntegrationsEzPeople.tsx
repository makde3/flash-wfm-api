import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { useAuth } from '../context/AuthContext';

import {
  JOURS_API_MAX,
  URL_EZ_PEOPLE,
  afficherIso,
  ajouterJours,
  bornerPlage,
  ecrireReglageEzPeople,
  lundiDe,
  lireCapacite,
  lireReglageEzPeople,
  libelleSkill,
  periodeMois,
  periodeSemaine,
  tauxDemarque,
  type LigneCapacite,
} from '../lib/ezPeople';

type ModePeriode = 'semaine' | 'mois' | 'libre';

export default function IntegrationsEzPeople() {
  const { userId } = useAuth();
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
  const [lignes, setLignes] = useState<LigneCapacite[]>([]);

  useEffect(() => {
    if (!userId) return;
    const reglage = lireReglageEzPeople(userId);
    setUrl(reglage.url);
    setCle(reglage.cle);
  }, [userId]);

  const semaine = periodeSemaine(lundi);
  const moisCourant = periodeMois(mois);
  const periode = mode === 'semaine' ? semaine : mode === 'mois' ? moisCourant : plage;

  const synchroniser = async () => {
    if (!userId) {
      setErreur('Connectez-vous pour enregistrer la clé API E-Z People.');
      setMessage('');
      return;
    }
    if (!cle.trim()) {
      setErreur('Indiquez la clé API E-Z People (ezp_live_…).');
      setMessage('');
      return;
    }
    if (!periode) {
      setErreur('Appliquez la plage libre avant de synchroniser.');
      setMessage('');
      return;
    }
    setEnCours(true);
    setErreur('');
    setMessage('');
    try {
      ecrireReglageEzPeople(userId, { url, cle, start: periode.start, end: periode.end });
      const reponse = await lireCapacite(url, cle, periode.start, periode.end);
      setLignes(reponse.rows);
      setMessage(reponse.rows.length
        ? `Connexion établie. ${reponse.rows.length.toLocaleString('fr-FR')} ligne(s) du ${afficherIso(periode.start)} au ${afficherIso(periode.end)}. Importez-les à l’étape ETP réels.`
        : 'Connexion établie, mais aucune ligne de capacité sur cette période.');
    } catch (error) {
      setLignes([]);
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

  return (
    <View style={styles.carte}>
      <Text style={styles.kicker}>Intégrations</Text>
      <Text style={styles.titre}>E-Z People</Text>
      <Text style={styles.lead}>Renseignez l’instance et la clé API, puis testez la capacité. L’étape ETP réels reprend ces réglages pour préremplir les ETP nets et le taux de démarque.</Text>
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
        {enCours ? <ActivityIndicator color="#16273B" /> : <Text style={styles.principalTexte}>Tester & Synchroniser</Text>}
      </TouchableOpacity>
      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
      {lignes.length ? (
        <View style={styles.bilan}>
          {lignes.map((ligne) => {
            const demarque = tauxDemarque(ligne.shrinkage_rate);
            return (
              <Text key={`${ligne.team_name}-${ligne.skill_code}`} style={styles.bilanLigne}>
                {libelleSkill(ligne.skill_code)} · ETP net {ligne.net_fte.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} · démarque {demarque == null ? '—' : `${demarque.toLocaleString('fr-FR')} %`}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', padding: 16, gap: 10 },
  kicker: { color: '#F59E0B', fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  titre: { color: '#16273B', fontSize: 18, fontWeight: '700' },
  lead: { color: '#1E293B', fontSize: 14, lineHeight: 20 },
  champs: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  champ: { flexGrow: 1, flexBasis: 240, gap: 4 },
  champCourt: { width: 150, gap: 4 },
  label: { color: '#1E293B', fontSize: 12, fontWeight: '600' },
  input: { minHeight: 40, borderWidth: 1, borderColor: '#E2E0D8', borderRadius: 8, paddingHorizontal: 12, color: '#1E293B', backgroundColor: '#FFFFFF', fontSize: 14 },
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mode: { minHeight: 40, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  modeOn: { backgroundColor: '#16273B', borderColor: '#16273B' },
  modeTexte: { color: '#16273B', fontSize: 14, fontWeight: '600' },
  modeTexteOn: { color: '#FFFFFF' },
  navigateur: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fleche: { width: 40, minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  flecheTexte: { color: '#16273B', fontSize: 18, fontWeight: '700' },
  periode: { flex: 1, color: '#1E293B', fontSize: 14, fontWeight: '600' },
  libre: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 },
  secondaire: { minHeight: 40, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#16273B', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  secondaireTexte: { color: '#16273B', fontSize: 14, fontWeight: '600' },
  principal: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F59E0B', alignItems: 'center', justifyContent: 'center' },
  principalOff: { opacity: 0.6 },
  principalTexte: { color: '#16273B', fontSize: 14, fontWeight: '600' },
  hint: { color: '#687581', fontSize: 12 },
  ok: { color: '#1F7A4D', fontSize: 13, lineHeight: 18 },
  erreur: { color: '#A33B32', fontSize: 13, lineHeight: 18 },
  bilan: { backgroundColor: '#F7F6F1', borderRadius: 8, padding: 12, gap: 4 },
  bilanLigne: { color: '#1E293B', fontSize: 14 },
});
