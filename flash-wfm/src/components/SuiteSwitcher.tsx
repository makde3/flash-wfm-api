import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

const APPLICATIONS = [
  { id: 'people', label: 'E-Z People', url: 'https://ez-people.vercel.app' },
  { id: 'perf', label: 'E-Z Perf', url: 'https://ez-perf.vercel.app' },
  { id: 'forecast', label: 'E-Z Forecast', url: '' },
] as const;

function ouvrir(url: string) {
  if (!url) return;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.assign(url);
    return;
  }
  void Linking.openURL(url);
}

export default function SuiteSwitcher() {
  const [ouvert, setOuvert] = useState(false);
  return (
    <View style={styles.boite}>
      <Pressable
        style={styles.declencheur}
        onPress={() => setOuvert((actuel) => !actuel)}
        accessibilityRole="button"
        accessibilityLabel="E-Z SUITE"
      >
        <Text style={styles.declencheurTexte}>E-Z SUITE</Text>
        <Text style={styles.chevron}>{ouvert ? '▴' : '▾'}</Text>
      </Pressable>
      {ouvert ? (
        <View style={styles.menu}>
          {APPLICATIONS.map((application) => {
            const courant = application.id === 'forecast';
            return (
              <Pressable
                key={application.id}
                style={[styles.ligne, courant && styles.ligneCourante]}
                onPress={() => {
                  setOuvert(false);
                  ouvrir(application.url);
                }}
                accessibilityRole="button"
              >
                <Text style={[styles.ligneTexte, courant && styles.ligneTexteCourante]}>{application.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  boite: { position: 'relative', zIndex: 20, marginTop: 6 },
  declencheur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E0D8',
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  declencheurTexte: { color: '#0F2D46', fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  chevron: { color: '#F59E0B', fontSize: 10, fontWeight: '700' },
  menu: {
    position: 'absolute',
    top: 36,
    left: 0,
    minWidth: 180,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E0D8',
    paddingVertical: 4,
    zIndex: 30,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 2,
  },
  ligne: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12 },
  ligneCourante: { backgroundColor: '#F7F6F1' },
  ligneTexte: { color: '#1E293B', fontSize: 14, fontWeight: '600' },
  ligneTexteCourante: { color: '#0F2D46' },
});
