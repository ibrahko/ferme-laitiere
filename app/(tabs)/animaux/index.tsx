import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, StyleSheet, RefreshControl
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getAllAnimaux, getStatsAnimaux, Animal } from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';

type Filtre = 'tous' | 'vache' | 'taureau' | 'veau' | 'genisse';
type Etat   = 'tous' | 'en_lactation' | 'en_gestation' | 'tarie' | 'vendu' | 'mort';

const ESPECE_EMOJI: Record<string, string> = {
  vache:   '🐄',
  taureau: '🐂',
  veau:    '🐮',
  genisse: '🐄',
};

const ETAT_COLORS: Record<string, string> = {
  en_lactation: Colors.success,
  en_gestation: Colors.accent,
  tarie:        Colors.textMuted,
  vendu:        Colors.info,
  mort:         Colors.error,
  actif:        Colors.primary,
};

const ETAT_LABELS: Record<string, string> = {
  en_lactation: 'Lactation',
  en_gestation: 'Gestation',
  tarie:        'Tarie',
  vendu:        'Vendu(e)',
  mort:         'Décédé(e)',
  actif:        'Actif',
};

export default function AnimauxScreen() {
  const router = useRouter();
  const [animaux, setAnimaux]     = useState<Animal[]>([]);
  const [stats, setStats]         = useState({ total: 0, enLactation: 0, enGestation: 0, taries: 0 });
  const [search, setSearch]       = useState('');
  const [filtre, setFiltre]       = useState<Filtre>('tous');
  const [filtreEtat, setFiltreEtat] = useState<Etat>('tous');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    setAnimaux(await getAllAnimaux());
    setStats(await getStatsAnimaux());
    setRefreshing(false);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const filtered = animaux.filter(a => {
    const matchSearch =
      !search ||
      a.id_identification.toLowerCase().includes(search.toLowerCase()) ||
      (a.nom ?? '').toLowerCase().includes(search.toLowerCase());
    const matchEspece = filtre === 'tous' || a.race === filtre;
    const matchEtat   = filtreEtat === 'tous' || a.etat === filtreEtat;
    return matchSearch && matchEspece && matchEtat;
  });

  const renderAnimal = ({ item }: { item: Animal }) => {
    const etatColor = ETAT_COLORS[item.etat ?? 'actif'] ?? Colors.textMuted;
    const emoji     = ESPECE_EMOJI[item.race ?? 'vache'] ?? '🐄';
    return (
      <TouchableOpacity
        style={[styles.card, Shadows.sm]}
        onPress={() => router.push(`/(tabs)/animaux/${item.id}`)}
        activeOpacity={0.75}
      >
        <View style={styles.cardLeft}>
          <View style={[styles.avatarCircle, { backgroundColor: `${etatColor}18` }]}>
            <Text style={styles.avatarEmoji}>{emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.cardTitleRow}>
              <Text style={styles.cardId}>{item.id_identification}</Text>
              {item.nom && (
                <Text style={styles.cardNom}>— {item.nom}</Text>
              )}
            </View>
            <View style={styles.cardMeta}>
              <Text style={styles.cardEspece}>
                {item.race ? item.race.charAt(0).toUpperCase() + item.race.slice(1) : '—'}
              </Text>
              {item.race && (
                <Text style={styles.cardRace}>• {item.race}</Text>
              )}
              {item.date_naissance && (
                <Text style={styles.cardAge}>• {calcAge(item.date_naissance)}</Text>
              )}
            </View>
          </View>
        </View>
        <View style={styles.cardRight}>
          <View style={[styles.etatBadge, { backgroundColor: `${etatColor}18` }]}>
            <Text style={[styles.etatBadgeText, { color: etatColor }]}>
              {ETAT_LABELS[item.etat ?? 'actif']}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={Colors.textFaint} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher par ID ou nom..."
            placeholderTextColor={Colors.textFaint}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(tabs)/animaux/nouveau')}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats rapides */}
      <View style={styles.statsRow}>
        {[
          { label: 'Total',      val: stats.total,       color: Colors.text },
          { label: 'Lactation',  val: stats.enLactation, color: Colors.success },
          { label: 'Gestation',  val: stats.enGestation, color: Colors.accent },
          { label: 'Taries',     val: stats.taries,      color: Colors.textMuted },
        ].map(s => (
          <View key={s.label} style={styles.statItem}>
            <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Filtre espèce */}
      <View style={styles.filtresRow}>
        {(['tous', 'vache', 'taureau', 'veau', 'genisse'] as Filtre[]).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filtreChip, filtre === f && styles.filtreChipActive]}
            onPress={() => setFiltre(f)}
          >
            <Text style={[styles.filtreChipText, filtre === f && styles.filtreChipTextActive]}>
              {f === 'tous' ? 'Tous' :
               f === 'vache' ? '🐄 Vache' :
               f === 'taureau' ? '🐂 Taureau' :
               f === 'veau' ? '🐮 Veau' : '🐄 Génisse'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Filtre état */}
      <View style={styles.filtresRow}>
        {([
          { key: 'tous',         label: 'Tous états' },
          { key: 'en_lactation', label: '🥛 Lactation' },
          { key: 'en_gestation', label: '🤰 Gestation' },
          { key: 'tarie',        label: '⭕ Tarie' },
          { key: 'actif',        label: '✅ Actif' },
        ] as { key: Etat; label: string }[]).map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filtreChip, filtreEtat === f.key && styles.filtreChipActive]}
            onPress={() => setFiltreEtat(f.key)}
          >
            <Text style={[styles.filtreChipText, filtreEtat === f.key && styles.filtreChipTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Résultat */}
      <View style={styles.resultBar}>
        <Text style={styles.resultText}>{filtered.length} animal(aux)</Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => String(item.id)}
        renderItem={renderAnimal}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 56 }}>🐄</Text>
            <Text style={styles.emptyTitle}>
              {animaux.length === 0 ? 'Aucun animal enregistré' : 'Aucun résultat'}
            </Text>
            <Text style={styles.emptySub}>
              {animaux.length === 0
                ? 'Appuyez sur + pour ajouter votre premier animal'
                : 'Modifiez les filtres de recherche'}
            </Text>
            {animaux.length === 0 && (
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push('/(tabs)/animaux/nouveau')}
              >
                <Text style={styles.emptyBtnText}>+ Ajouter un animal</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </View>
  );
}

function calcAge(dateNaissance: string): string {
  const diff = Date.now() - new Date(dateNaissance).getTime();
  const mois = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
  if (mois < 1)  return '< 1 mois';
  if (mois < 12) return `${mois} mois`;
  const ans = Math.floor(mois / 12);
  return `${ans} an${ans > 1 ? 's' : ''}`;
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', gap: Spacing.sm,
    padding: Spacing.md, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.bg, borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md, height: 44,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: {
    flex: 1, fontSize: Fonts.sizes.base, fontFamily: 'Inter-Regular', color: Colors.text,
  },
  addBtn: {
    width: 44, height: 44, backgroundColor: Colors.primary,
    borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  statItem: {
    flex: 1, alignItems: 'center', paddingVertical: Spacing.sm,
    borderRightWidth: 1, borderRightColor: Colors.divider,
  },
  statVal:   { fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-ExtraBold' },
  statLabel: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  filtresRow: {
    flexDirection: 'row', paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  filtreChip: {
    paddingHorizontal: Spacing.md, paddingVertical: 6,
    borderRadius: Radius.full, backgroundColor: Colors.bg,
    borderWidth: 1, borderColor: Colors.border,
  },
  filtreChipActive:    { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filtreChipText:      { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  filtreChipTextActive:{ color: '#fff' },
  resultBar: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    backgroundColor: Colors.bg,
  },
  resultText: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  list:  { padding: Spacing.md, paddingBottom: 100, gap: Spacing.sm },
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  cardLeft:    { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  avatarCircle:{ width: 48, height: 48, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  avatarEmoji: { fontSize: 24 },
  cardTitleRow:{ flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardId:      { fontSize: Fonts.sizes.base, fontFamily: 'Nunito-Bold', color: Colors.text },
  cardNom:     { fontSize: Fonts.sizes.sm, color: Colors.primary, fontFamily: 'Inter-Medium' },
  cardMeta:    { flexDirection: 'row', gap: 4, marginTop: 2 },
  cardEspece:  { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  cardRace:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  cardAge:     { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  cardRight:   { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  etatBadge:   { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  etatBadgeText:{ fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold' },
  empty:       { alignItems: 'center', paddingTop: 80, gap: Spacing.md },
  emptyTitle:  { fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptySub:    { fontSize: Fonts.sizes.sm, color: Colors.textMuted, textAlign: 'center' },
  emptyBtn: {
    backgroundColor: Colors.primary, paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm, borderRadius: Radius.full,
  },
  emptyBtnText:{ color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.sm },
});