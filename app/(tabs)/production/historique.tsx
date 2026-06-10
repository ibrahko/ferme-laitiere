import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getHistoriqueProduction, getTotalProductionMois } from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';

type PointProd = { date: string; total: number };
type Periode = '7j' | '30j' | '90j';

export default function HistoriqueProductionScreen() {
  const router = useRouter();
  const [data, setData]             = useState<PointProd[]>([]);
  const [periode, setPeriode]       = useState<Periode>('30j');
  const [refreshing, setRefreshing] = useState(false);
  const [totalMois, setTotalMois]   = useState(0);

  const jours: Record<Periode, number> = { '7j': 7, '30j': 30, '90j': 90 };

  const loadData = useCallback(async () => {
    const now = new Date();
    setData(await getHistoriqueProduction(jours[periode]));
    setTotalMois(await getTotalProductionMois(now.getFullYear(), now.getMonth() + 1));
    setRefreshing(false);
  }, [periode]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const maxVal       = Math.max(...data.map(d => d.total), 1);
  const moyenne      = data.length ? (data.reduce((s, d) => s + d.total, 0) / data.length).toFixed(1) : '0';
  const totalPeriode = data.reduce((s, d) => s + d.total, 0).toFixed(1);
  const BAR_MAX_H    = 120;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Historique de production</Text>
      </View>

      <FlatList
        data={data}
        keyExtractor={item => item.date}
        refreshControl={
          <RefreshControl refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            colors={[Colors.primary]}
          />
        }
        ListHeaderComponent={
          <View>
            {/* KPIs */}
            <View style={styles.kpisRow}>
              {[
                { label: 'Total mois',      val: `${totalMois.toFixed(1)} L`, icon: '📅', color: Colors.primary },
                { label: `Moy/${periode}`,  val: `${moyenne} L`,              icon: '📊', color: Colors.accent },
                { label: `Total ${periode}`,val: `${totalPeriode} L`,         icon: '🥛', color: Colors.primaryMid },
              ].map(k => (
                <View key={k.label} style={[styles.kpiCard, Shadows.sm]}>
                  <Text style={styles.kpiIcon}>{k.icon}</Text>
                  <Text style={[styles.kpiVal, { color: k.color }]}>{k.val}</Text>
                  <Text style={styles.kpiLabel}>{k.label}</Text>
                </View>
              ))}
            </View>

            {/* Sélecteur période */}
            <View style={styles.periodeRow}>
              {(['7j', '30j', '90j'] as Periode[]).map(p => (
                <TouchableOpacity
                  key={p}
                  style={[styles.periodeBtn, periode === p && styles.periodeBtnActive]}
                  onPress={() => setPeriode(p)}
                >
                  <Text style={[styles.periodeBtnText, periode === p && styles.periodeBtnTextActive]}>
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Graphique barres */}
            {data.length > 0 && (
              <View style={[styles.chartCard, Shadows.sm]}>
                <Text style={styles.chartTitle}>Production journalière (L)</Text>
                <FlatList
                  data={data}
                  keyExtractor={item => item.date}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.barsContainer}
                  renderItem={({ item }) => {
                    const barH  = Math.max((item.total / maxVal) * BAR_MAX_H, 4);
                    const isTop = item.total === maxVal;
                    return (
                      <View style={styles.barItem}>
                        <Text style={[styles.barVal, isTop && { color: Colors.primary }]}>
                          {item.total.toFixed(1)}
                        </Text>
                        <View style={[styles.bar, {
                          height: barH,
                          backgroundColor: isTop ? Colors.primary : Colors.primaryLight,
                        }]} />
                        <Text style={styles.barDate}>{item.date.slice(5)}</Text>
                      </View>
                    );
                  }}
                />
              </View>
            )}

            <Text style={styles.listTitle}>Détail par jour</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowDate}>{item.date}</Text>
            <View style={styles.rowBar}>
              <View style={[styles.rowBarFill, { width: `${(item.total / maxVal) * 100}%` }]} />
            </View>
            <Text style={[styles.rowVal, { color: Colors.primary }]}>{item.total.toFixed(1)} L</Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>📊</Text>
            <Text style={styles.emptyTitle}>Aucune donnée</Text>
            <Text style={styles.emptySub}>Enregistrez des traites pour voir l'historique</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn:     { padding: Spacing.xs },
  headerTitle: { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  kpisRow: {
    flexDirection: 'row', padding: Spacing.md, gap: Spacing.sm,
    backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  kpiCard: {
    flex: 1, backgroundColor: Colors.bg, borderRadius: Radius.md,
    alignItems: 'center', paddingVertical: Spacing.sm, gap: 3,
  },
  kpiIcon:  { fontSize: 20 },
  kpiVal:   { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-ExtraBold' },
  kpiLabel: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Medium', textAlign: 'center' },
  periodeRow: {
    flexDirection: 'row', margin: Spacing.md, marginBottom: 0,
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: 4, borderWidth: 1, borderColor: Colors.border,
  },
  periodeBtn:          { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: Radius.md - 2 },
  periodeBtnActive:    { backgroundColor: Colors.primary },
  periodeBtnText:      { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  periodeBtnTextActive:{ color: '#fff' },
  chartCard: {
    backgroundColor: Colors.surface, margin: Spacing.md,
    borderRadius: Radius.lg, padding: Spacing.md,
  },
  chartTitle:   { fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', color: Colors.text, marginBottom: Spacing.md },
  barsContainer:{ alignItems: 'flex-end', paddingBottom: 24, gap: 4, height: 170 },
  barItem:      { alignItems: 'center', gap: 4, width: 36 },
  barVal:       { fontSize: 9, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  bar:          { width: 22, borderRadius: 4 },
  barDate:      { fontSize: 8, color: Colors.textMuted, textAlign: 'center' },
  listTitle: {
    fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', color: Colors.text,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.divider,
    backgroundColor: Colors.surface, gap: Spacing.sm,
  },
  rowDate:    { width: 100, fontSize: Fonts.sizes.xs, fontFamily: 'Inter-Medium', color: Colors.text },
  rowBar:     { flex: 1, height: 8, backgroundColor: Colors.divider, borderRadius: 4, overflow: 'hidden' },
  rowBarFill: { height: '100%', backgroundColor: Colors.primaryLight, borderRadius: 4 },
  rowVal:     { width: 60, textAlign: 'right', fontSize: Fonts.sizes.sm, fontFamily: 'Inter-Bold' },
  empty:      { alignItems: 'center', paddingTop: 60, gap: Spacing.sm },
  emptyTitle: { fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptySub:   { fontSize: Fonts.sizes.sm, color: Colors.textMuted, textAlign: 'center' },
});