import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  Alert, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getFemellesEnLactation, saveCampagneTraite,
  getCampagnesDuJour, getTraitesByCampagne,
  Animal, CampagneTraite, Traite,
} from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';

type Onglet = 'saisie' | 'historique';

export default function ProductionScreen() {
  const today = new Date().toISOString().split('T')[0];
  const router = useRouter();

  // ✅ Types explicites — plus de never[] / unknown[]
  const [animaux, setAnimaux]           = useState<Animal[]>([]);
  const [periode, setPeriode]           = useState<'matin' | 'soir'>('matin');
  const [quantites, setQuantites]       = useState<Record<number, string>>({});
  const [notes, setNotes]               = useState('');
  const [onglet, setOnglet]             = useState<Onglet>('saisie');
  const [campagnes, setCampagnes]       = useState<CampagneTraite[]>([]);
  const [traitesDuJour, setTraitesDuJour] = useState<Traite[]>([]);
  const [saving, setSaving]             = useState(false);

  const loadData = useCallback(async () => {
    setAnimaux(await getFemellesEnLactation());
    setCampagnes(await getCampagnesDuJour(today));
  }, [today]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const chargerCampagneExistante = useCallback(async (p: 'matin' | 'soir') => {
    const campagnes = await getCampagnesDuJour(today);
    const campagne = campagnes.find((c: CampagneTraite) => c.periode === p);
    if (campagne?.id) {
      const traites = await getTraitesByCampagne(campagne.id);
      const map: Record<number, string> = {};
      traites.forEach((t: Traite) => {
        map[t.animal_id] = t.quantite_litres.toString();
      });
      setQuantites(map);
      setNotes(campagne.notes ?? '');
    } else {
      setQuantites({});
      setNotes('');
    }
  }, [today]);

  const handleChangePeriode = (p: 'matin' | 'soir') => {
    setPeriode(p);
    chargerCampagneExistante(p);
  };

  // ✅ Utilise saveCampagneTraite() — plus de SQL inline, plus d'erreur campagne unknown
  const sauvegarderTraite = async () => {
    const traites = Object.entries(quantites)
      .map(([id, q]) => ({
        animal_id: parseInt(id),
        quantite_litres: parseFloat(q) || 0,
      }))
      .filter(t => t.quantite_litres > 0);

    if (traites.length === 0) {
      Alert.alert('Attention', 'Aucune quantité saisie.');
      return;
    }

    setSaving(true);
    try {
      await saveCampagneTraite(today, periode, traites, notes || undefined);
      const total = traites.reduce((s, t) => s + t.quantite_litres, 0);
      Alert.alert(
        '✅ Enregistré',
        `${total.toFixed(1)} L enregistrés pour la traite du ${
          periode === 'matin' ? 'matin 🌅' : 'soir 🌆'
        }`,
      );
      loadData();
    } catch (e) {
      Alert.alert('Erreur', 'Impossible d\'enregistrer la traite.');
    } finally {
      setSaving(false);
    }
  };

  // Total saisi en temps réel
  const totalSaisi = Object.values(quantites)
    .reduce((s, v) => s + (parseFloat(v) || 0), 0);

  // Campagne déjà enregistrée pour cette période ?
  const campagneExistante = campagnes.find(c => c.periode === periode);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>🥛 Traite du jour</Text>
          <Text style={styles.headerDate}>{formatDate(today)}</Text>
        </View>
        {campagneExistante && (
          <View style={styles.dejaBadge}>
            <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
            <Text style={styles.dejaText}>
              {campagneExistante.total_litres?.toFixed(1)} L enregistrés
            </Text>
          </View>
        )}
        <TouchableOpacity
          style={styles.histoBtn}
          onPress={() => router.push('/(tabs)/production/historique')}
        >
          <Ionicons name="stats-chart" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* ── Onglets saisie / historique ── */}
      <View style={styles.tabBar}>
        {(['saisie', 'historique'] as Onglet[]).map(o => (
          <TouchableOpacity
            key={o}
            style={[styles.tabBtn, onglet === o && styles.tabBtnActive]}
            onPress={() => setOnglet(o)}
          >
            <Text style={[styles.tabLabel, onglet === o && styles.tabLabelActive]}>
              {o === 'saisie' ? '✍️ Saisie' : '📊 Historique'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ══════════════ ONGLET SAISIE ══════════════ */}
      {onglet === 'saisie' && (
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">

          {/* Sélecteur Période */}
          <View style={styles.periodeRow}>
            {(['matin', 'soir'] as const).map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.periodeBtn, periode === p && styles.periodeBtnActive]}
                onPress={() => handleChangePeriode(p)}
              >
                <Text style={[styles.periodeBtnText, periode === p && styles.periodeBtnTextActive]}>
                  {p === 'matin' ? '🌅 Matin' : '🌆 Soir'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Compteur total en temps réel */}
          <View style={[styles.totalCard, Shadows.sm]}>
            <Text style={styles.totalLabel}>Total saisi</Text>
            <Text style={styles.totalVal}>{totalSaisi.toFixed(1)} L</Text>
            <Text style={styles.totalSub}>
              {animaux.filter(a => quantites[a.id!] && parseFloat(quantites[a.id!]) > 0).length}
              /{animaux.length} vaches
            </Text>
          </View>

          {/* Liste des vaches */}
          {animaux.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>🐄</Text>
              <Text style={styles.emptyTitle}>Aucune vache en lactation</Text>
              <Text style={styles.emptyText}>
                Passez une vache à l'état "Lactation" dans la fiche animal.
              </Text>
            </View>
          ) : (
            animaux.map(a => (
              <View key={a.id} style={[styles.animalRow, Shadows.sm]}>
                <View style={styles.animalInfo}>
                  <Text style={styles.animalCode}>🐄 {a.id_identification}</Text>
                  {a.nom && <Text style={styles.animalNom}>{a.nom}</Text>}
                  {a.race && <Text style={styles.animalRace}>{a.race}</Text>}
                </View>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[
                      styles.litresInput,
                      quantites[a.id!] && parseFloat(quantites[a.id!]) > 0
                        && styles.litresInputFilled,
                    ]}
                    value={quantites[a.id!] ?? ''}
                    onChangeText={v =>
                      setQuantites(prev => ({ ...prev, [a.id!]: v }))
                    }
                    keyboardType="decimal-pad"
                    placeholder="0.0"
                    placeholderTextColor={Colors.textMuted}
                    selectTextOnFocus
                  />
                  <Text style={styles.litresUnit}>L</Text>
                </View>
              </View>
            ))
          )}

          {/* Notes optionnelles */}
          <View style={styles.notesWrap}>
            <Text style={styles.notesLabel}>Notes (optionnel)</Text>
            <TextInput
              style={styles.notesInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="Observations sur cette traite..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Bouton sauvegarder */}
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={sauvegarderTraite}
            disabled={saving || animaux.length === 0}
          >
            <Ionicons name="save-outline" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>
              {campagneExistante ? 'Mettre à jour la traite' : 'Enregistrer la traite'}
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}

      {/* ══════════════ ONGLET HISTORIQUE ══════════════ */}
      {onglet === 'historique' && (
        <ScrollView contentContainerStyle={styles.body}>
          {campagnes.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>📭</Text>
              <Text style={styles.emptyTitle}>Aucune traite aujourd'hui</Text>
            </View>
          ) : (
            campagnes.map(c => (
              <CampagneCard key={c.id} campagne={c} />
            ))
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

// ── Sous-composant : carte campagne avec détail par vache ──
function CampagneCard({ campagne }: { campagne: CampagneTraite }) {
  const [open, setOpen] = useState(false);
  const [traites, setTraites] = useState<Traite[]>([]);

  const toggle = async () => {
    if (!open && campagne.id) {
      setTraites(await getTraitesByCampagne(campagne.id));
    }
    setOpen(v => !v);
  };

  return (
    <View style={[styles.campagneCard, Shadows.sm]}>
      <TouchableOpacity style={styles.campagneHeader} onPress={toggle}>
        <View style={styles.campagnePeriodeBadge}>
          <Text style={styles.campagnePeriodeText}>
            {campagne.periode === 'matin' ? '🌅 Matin' : '🌆 Soir'}
          </Text>
        </View>
        <Text style={styles.campagneTotal}>
          {campagne.total_litres?.toFixed(1)} L
        </Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={Colors.textMuted}
        />
      </TouchableOpacity>

      {open && (
        <View style={styles.campagneDetail}>
          {traites.length === 0 ? (
            <Text style={styles.emptyText}>Aucun détail</Text>
          ) : (
            traites.map(t => (
              <View key={t.id} style={styles.traiteRow}>
                <Text style={styles.traiteCode}>
                  🐄 {t.id_identification ?? `#${t.animal_id}`}
                  {t.nom ? ` — ${t.nom}` : ''}
                </Text>
                <Text style={[styles.traiteLitres, { color: Colors.primary }]}>
                  {t.quantite_litres.toFixed(1)} L
                </Text>
              </View>
            ))
          )}
          {campagne.notes && (
            <Text style={styles.campagneNotes}>📝 {campagne.notes}</Text>
          )}
        </View>
      )}
    </View>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle:   { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  headerDate:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  dejaBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.successLight, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: Radius.full,
  },
  dejaText:      { fontSize: Fonts.sizes.xs, color: Colors.success, fontFamily: 'Inter-SemiBold' },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tabBtn:        { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabBtnActive:  { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabLabel:      { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-Medium', color: Colors.textMuted },
  tabLabelActive:{ color: Colors.primary, fontFamily: 'Inter-SemiBold' },
  body:          { padding: Spacing.md, gap: Spacing.sm },
  periodeRow:    { flexDirection: 'row', gap: Spacing.sm },
  periodeBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 12,
    borderRadius: Radius.md, backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border,
  },
  periodeBtnActive: {
    backgroundColor: Colors.primaryLight, borderColor: Colors.primary,
  },
  periodeBtnText:      { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  periodeBtnTextActive:{ color: Colors.primary },
  totalCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, alignItems: 'center', gap: 2,
  },
  totalLabel:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  totalVal:      { fontSize: Fonts.sizes.xxl ?? 28, fontFamily: 'Nunito-ExtraBold', color: Colors.primary },
  totalSub:      { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  animalRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    padding: Spacing.sm, gap: Spacing.sm,
  },
  animalInfo:    { flex: 1, gap: 2 },
  animalCode:    { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  animalNom:     { fontSize: Fonts.sizes.xs, color: Colors.primary, fontFamily: 'Inter-Medium' },
  animalRace:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  inputWrap:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  litresInput: {
    width: 72, height: 44, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.bg, textAlign: 'center',
    fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text,
    paddingHorizontal: Spacing.xs,
  },
  litresInputFilled: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  litresUnit:    { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  notesWrap:     { gap: 6 },
  notesLabel:    { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  notesInput: {
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border,
    padding: Spacing.sm, fontSize: Fonts.sizes.sm,
    fontFamily: 'Inter-Regular', color: Colors.text,
    minHeight: 80, textAlignVertical: 'top',
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.primary,
    borderRadius: Radius.md, paddingVertical: 14, marginTop: Spacing.sm,
  },
  saveBtnDisabled:{ opacity: 0.5 },
  saveBtnText:   { fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold', color: '#fff' },
  campagneCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden',
  },
  campagneHeader: {
    flexDirection: 'row', alignItems: 'center',
    padding: Spacing.md, gap: Spacing.sm,
  },
  campagnePeriodeBadge: {
    paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: Colors.primaryLight, borderRadius: Radius.full,
  },
  campagnePeriodeText: { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.primary },
  campagneTotal: { flex: 1, fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-Bold', color: Colors.text },
  campagneDetail:{ padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.divider, gap: Spacing.xs },
  traiteRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  histoBtn: {
      width: 40, height: 40, borderRadius: Radius.full,
      backgroundColor: Colors.primaryLight,
      alignItems: 'center', justifyContent: 'center',
      marginLeft: Spacing.sm,
  },
  traiteCode:    { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-Medium', color: Colors.text },
  traiteLitres:  { fontSize: Fonts.sizes.sm, fontFamily: 'Nunito-Bold' },
  campagneNotes: { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular', marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: Spacing.xl, gap: Spacing.sm },
  emptyTitle:    { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptyText:     { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Regular', textAlign: 'center' },
});