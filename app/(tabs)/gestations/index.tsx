import { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getGestationsEnCours, Gestation } from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';

export default function GestationsScreen() {
  const router = useRouter();
  const [gestations, setGestations] = useState<Gestation[]>([]);

  useFocusEffect(useCallback(() => {
    (async () => {
      setGestations(await getGestationsEnCours());
    })();
  }, []));

  const aujourd_hui  = new Date().toISOString().split('T')[0];
  const dans7jours   = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

  const imminentes   = gestations.filter(g => g.date_mise_bas_estimee && g.date_mise_bas_estimee <= dans7jours);
  const enCours      = gestations.filter(g => !g.date_mise_bas_estimee || g.date_mise_bas_estimee > dans7jours);

  function joursRestants(dateEstimee: string): string {
    const diff = Math.ceil((new Date(dateEstimee).getTime() - Date.now()) / 86400000);
    if (diff < 0)  return `⚠️ ${Math.abs(diff)}j de retard`;
    if (diff === 0) return '🔴 Aujourd\'hui !';
    if (diff <= 7)  return `🟠 Dans ${diff}j`;
    return `🟢 Dans ${diff}j`;
  }

  function progressionGestation(moisEstimatifs: number): number {
    return Math.min((moisEstimatifs / 9) * 100, 100);
  }

  const GestCard = ({ g }: { g: Gestation }) => {
    const restant = g.date_mise_bas_estimee ? joursRestants(g.date_mise_bas_estimee) : null;
    const pct = progressionGestation(g.mois_estimatifs);
    const enRetard = g.date_mise_bas_estimee && g.date_mise_bas_estimee < aujourd_hui;

    return (
      <TouchableOpacity
        style={[styles.card, Shadows.sm, enRetard && styles.cardEnRetard]}
        onPress={() => router.push(`/(tabs)/animaux/${g.animal_id}`)}
        activeOpacity={0.75}
      >
        <View style={styles.cardHeader}>
          <View style={styles.animalInfo}>
            <Text style={{ fontSize: 24 }}>🐄</Text>
            <View>
              <Text style={styles.animalId}>{g.id_identification}</Text>
              {g.nom && <Text style={styles.animalNom}>{g.nom}</Text>}
            </View>
          </View>
          {restant && (
            <Text style={styles.joursRestants}>{restant}</Text>
          )}
        </View>

        {/* Barre de progression gestation */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBg}>
            <View style={[styles.progressBar, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.progressLabel}>{g.mois_estimatifs}/9 mois</Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Fouille</Text>
            <Text style={styles.infoVal}>{g.date_fouille}</Text>
          </View>
          {g.date_mise_bas_estimee && (
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Mise bas estimée</Text>
              <Text style={[styles.infoVal, enRetard ? { color: Colors.error } : { color: Colors.accent }]}>
                {g.date_mise_bas_estimee}
              </Text>
            </View>
          )}
        </View>

        {g.notes && <Text style={styles.notes} numberOfLines={1}>📝 {g.notes}</Text>}

        <View style={styles.voirFiche}>
          <Text style={styles.voirFicheText}>Voir fiche animal</Text>
          <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🤰 Gestations en cours</Text>
      </View>

      {/* KPIs */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { borderLeftColor: Colors.accent }]}>
          <Text style={[styles.kpiVal, { color: Colors.accent }]}>{gestations.length}</Text>
          <Text style={styles.kpiLabel}>En gestation</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: Colors.error }]}>
          <Text style={[styles.kpiVal, { color: Colors.error }]}>{imminentes.length}</Text>
          <Text style={styles.kpiLabel}>Dans 7 jours</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: Colors.success }]}>
          <Text style={[styles.kpiVal, { color: Colors.success }]}>
            {gestations.length > 0
              ? `${Math.round(gestations.reduce((s, g) => s + g.mois_estimatifs, 0) / gestations.length)}m`
              : '—'}
          </Text>
          <Text style={styles.kpiLabel}>Moy. avancement</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {gestations.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>🤰</Text>
            <Text style={styles.emptyTitle}>Aucune gestation en cours</Text>
            <Text style={styles.emptyText}>
              Les gestations sont enregistrées depuis la fiche de chaque animal (onglet Gestations).
            </Text>
          </View>
        ) : (
          <>
            {/* Imminentes */}
            {imminentes.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionDot, { backgroundColor: Colors.error }]} />
                  <Text style={[styles.sectionLabel, { color: Colors.error }]}>
                    MISES BAS IMMINENTES ({imminentes.length})
                  </Text>
                </View>
                {imminentes.map(g => <GestCard key={g.id} g={g} />)}
              </>
            )}

            {/* En cours normales */}
            {enCours.length > 0 && (
              <>
                <View style={[styles.sectionHeader, { marginTop: imminentes.length > 0 ? Spacing.md : 0 }]}>
                  <View style={[styles.sectionDot, { backgroundColor: Colors.accent }]} />
                  <Text style={styles.sectionLabel}>EN COURS ({enCours.length})</Text>
                </View>
                {enCours.map(g => <GestCard key={g.id} g={g} />)}
              </>
            )}
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.bg },
  header:       { backgroundColor: Colors.surface, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerTitle:  { fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-Bold', color: Colors.text },
  kpiRow:       { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md, paddingBottom: 0 },
  kpiCard:      { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.sm, borderLeftWidth: 3, ...Shadows.sm, alignItems: 'center' },
  kpiVal:       { fontSize: Fonts.sizes.xl, fontFamily: 'Nunito-ExtraBold' },
  kpiLabel:     { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular', textAlign: 'center' },
  body:         { padding: Spacing.md, gap: Spacing.sm },
  sectionHeader:{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: 4 },
  sectionDot:   { width: 8, height: 8, borderRadius: 4 },
  sectionLabel: { fontSize: Fonts.sizes.xs, fontFamily: 'Nunito-Bold', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  card:         { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  cardEnRetard: { borderWidth: 1, borderColor: Colors.error },
  cardHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  animalInfo:   { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  animalId:     { fontSize: Fonts.sizes.base, fontFamily: 'Inter-Bold', color: Colors.text },
  animalNom:    { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-Regular', color: Colors.primary },
  joursRestants:{ fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold' },
  progressContainer:{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  progressBg:   { flex: 1, height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  progressBar:  { height: 8, backgroundColor: Colors.accent, borderRadius: 4 },
  progressLabel:{ fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.accent, minWidth: 50 },
  infoRow:      { flexDirection: 'row', gap: Spacing.md },
  infoItem:     { flex: 1, gap: 2 },
  infoLabel:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  infoVal:      { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  notes:        { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  voirFiche:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  voirFicheText:{ fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.primary },
  empty:        { alignItems: 'center', paddingVertical: 60, gap: Spacing.sm },
  emptyTitle:   { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptyText:    { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Regular', textAlign: 'center', maxWidth: 260 },
});