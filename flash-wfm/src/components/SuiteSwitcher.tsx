import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { URLS_SUITE } from '../lib/suite';

const APPLICATIONS = [
  { id: 'people', label: 'E-Z People', url: URLS_SUITE.people },
  { id: 'perf', label: 'E-Z Perf', url: URLS_SUITE.perf },
  { id: 'forecast', label: 'E-Z Forecast', url: URLS_SUITE.forecast },
] as const;

function garderOuvert(event: { stopPropagation?: () => void; preventDefault?: () => void }) {
  event.stopPropagation?.();
  event.preventDefault?.();
}

export default function SuiteSwitcher() {
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!ouvert || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const fermerExterieur = (event: Event) => {
      const noeud = boite.current;
      const cible = event.target;
      if (noeud?.contains && cible instanceof Node && noeud.contains(cible)) return;
      setOuvert(false);
    };
    const echap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOuvert(false);
    };
    document.addEventListener('mousedown', fermerExterieur);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('mousedown', fermerExterieur);
      document.removeEventListener('keydown', echap);
    };
  }, [ouvert]);

  const ouvrirExterne = (url: string) => {
    setOuvert(false);
    if (Platform.OS === 'web') return;
    void Linking.openURL(url);
  };

  return (
    <View ref={(noeud) => { boite.current = noeud as unknown as HTMLElement | null; }} style={[styles.boite, ouvert && styles.boiteOuverte]}>
      <Pressable
        style={styles.declencheur}
        onPress={() => setOuvert((actuel) => !actuel)}
        accessibilityRole="button"
        accessibilityLabel="E-Z SUITE"
        accessibilityState={{ expanded: ouvert }}
      >
        <Text style={styles.declencheurTexte}>E-Z SUITE</Text>
        <Text style={styles.chevron}>{ouvert ? '▴' : '▾'}</Text>
      </Pressable>
      {ouvert ? (
        <View style={styles.menu}>
          {APPLICATIONS.map((application) => {
            const courant = application.id === 'forecast';
            if (courant) {
              return (
                <Pressable
                  key={application.id}
                  style={[styles.ligne, styles.ligneCourante]}
                  onPress={() => setOuvert(false)}
                  // @ts-expect-error événement DOM du menu web
                  onMouseDown={garderOuvert}
                  accessibilityRole="button"
                  accessibilityState={{ selected: true }}
                >
                  <Text style={[styles.ligneTexte, styles.ligneTexteCourante]}>{application.label}</Text>
                </Pressable>
              );
            }
            if (Platform.OS === 'web') {
              return (
                <a
                  key={application.id}
                  href={application.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styleLien}
                  onMouseDown={garderOuvert}
                  onClick={() => setOuvert(false)}
                >
                  {application.label}
                </a>
              );
            }
            return (
              <Pressable
                key={application.id}
                style={styles.ligne}
                onPress={() => ouvrirExterne(application.url)}
                accessibilityRole="link"
              >
                <Text style={styles.ligneTexte}>{application.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styleLien = {
  display: 'flex',
  alignItems: 'center',
  minHeight: 40,
  paddingLeft: 12,
  paddingRight: 12,
  textDecoration: 'none',
  color: '#1E293B',
  fontSize: 14,
  fontWeight: 600,
  fontFamily: 'Inter, system-ui, sans-serif',
} as const;

const styles = StyleSheet.create({
  boite: { position: 'relative', zIndex: 40, marginTop: 6 },
  boiteOuverte: { zIndex: 1000 },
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
  declencheurTexte: { color: '#16273B', fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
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
    zIndex: 1000,
    elevation: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  ligne: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12 },
  ligneCourante: { backgroundColor: '#F7F6F1' },
  ligneTexte: { color: '#1E293B', fontSize: 14, fontWeight: '600' },
  ligneTexteCourante: { color: '#16273B', fontWeight: '700' },
});
