import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useAuth } from '../context/AuthContext';
import { deconnecter } from '../lib/deconnexion';
import { useInstallationPwa } from '../lib/installationPwa';
import LogoEz from './LogoEz';
import SuiteSwitcher from './SuiteSwitcher';

export type VueApp = 'simulateur' | 'integrations' | 'abonnement';

const LIENS: { id: VueApp; label: string }[] = [
  { id: 'simulateur', label: 'Prévision & Plan' },
  { id: 'integrations', label: 'Intégrations' },
  { id: 'abonnement', label: 'Abonnement' },
];

export default function BarreLaterale({
  vue,
  onVue,
  mobile,
  onFeedback,
}: {
  vue: VueApp;
  onVue: (vue: VueApp) => void;
  mobile: boolean;
  onFeedback: () => void;
}) {
  const { profile, isPro } = useAuth();
  const installation = useInstallationPwa();
  const badge = profile?.role === 'admin' ? 'ADMIN' : profile?.plan === 'pro' ? 'PRO' : 'DÉCOUVERTE';

  return (
    <View style={[styles.barre, mobile && styles.tiroir]}>
      <View style={styles.haut}>
        <View style={styles.marque}>
          <LogoEz size={40} />
          <Text style={styles.titre}>E-Z <Text style={styles.titreAccent}>Forecast</Text></Text>
        </View>
        <SuiteSwitcher />
        <View style={styles.nav}>
          {LIENS.map((lien) => {
            const actif = lien.id === vue;
            return (
              <TouchableOpacity key={lien.id} style={[styles.lien, actif && styles.lienActif]} onPress={() => onVue(lien.id)} accessibilityRole="button">
                <Text style={[styles.lienTexte, actif && styles.lienTexteActif]}>{lien.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <View style={styles.bas}>
        <View style={styles.badge}>
          <Text style={styles.badgeTexte}>{badge}</Text>
        </View>
        {installation.visible ? (
          <TouchableOpacity style={styles.action} onPress={installation.installer}>
            <Text style={styles.actionTexte}>Installer l'app</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.action} onPress={onFeedback}>
          <Text style={styles.actionTexte}>Une idée ?</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.action} onPress={() => { void deconnecter(); }}>
          <Text style={styles.actionTexte}>Déconnexion</Text>
        </TouchableOpacity>
        {__DEV__ ? <Text style={styles.dev}>{isPro ? 'DEV : PRO' : 'DEV : FREE'}</Text> : null}
      </View>
      <Modal visible={installation.aideIos} transparent animationType="fade" onRequestClose={installation.fermerAide}>
        <View style={styles.voile}>
          <View style={styles.modale}>
            <Text style={styles.modaleTitre}>Installer sur l'écran d'accueil</Text>
            <Text style={styles.modaleTexte}>Sur iPhone et iPad, Safari n'ouvre pas de fenêtre d'installation. Ajoutez E-Z Forecast à la main :</Text>
            <Text style={styles.modaleTexte}>1. Touchez l'icône Partager.</Text>
            <Text style={styles.modaleTexte}>2. Touchez « Sur l'écran d'accueil ».</Text>
            <Text style={styles.modaleTexte}>3. Confirmez avec « Ajouter ».</Text>
            <TouchableOpacity style={styles.action} onPress={installation.fermerAide}>
              <Text style={styles.actionTexte}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  barre: {
    width: 240,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#E2E0D8',
    padding: 16,
    justifyContent: 'space-between',
  },
  tiroir: { position: 'absolute', top: 0, bottom: 0, left: 0, zIndex: 30 },
  haut: { gap: 16, zIndex: 1000 },
  marque: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titre: { color: '#16273B', fontSize: 16, fontWeight: '700', flexShrink: 1 },
  titreAccent: { color: '#F59E0B', fontWeight: '600' },
  nav: { gap: 4 },
  lien: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 },
  lienActif: { backgroundColor: '#F7F6F1' },
  lienTexte: { color: '#1E293B', fontSize: 14, fontWeight: '600' },
  lienTexteActif: { color: '#16273B' },
  bas: { gap: 4 },
  badge: { alignSelf: 'flex-start', backgroundColor: '#16273B', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 8 },
  badgeTexte: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  action: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 },
  actionTexte: { color: '#16273B', fontSize: 14, fontWeight: '600' },
  dev: { color: '#687581', fontSize: 11, paddingHorizontal: 12 },
  voile: { flex: 1, backgroundColor: 'rgba(22, 39, 59, 0.48)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modale: { width: '100%', maxWidth: 420, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E0D8', padding: 20, gap: 8 },
  modaleTitre: { color: '#16273B', fontSize: 18, fontWeight: '700' },
  modaleTexte: { color: '#1E293B', fontSize: 14, lineHeight: 20 },
});
