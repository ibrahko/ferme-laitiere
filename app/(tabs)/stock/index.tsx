import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Modal,
  TextInput, Alert, ScrollView, StyleSheet, RefreshControl
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllAliments, getAlimentsEnAlerte, insertAliment,
  enregistrerMouvement, getMouvementsRecents,
  Aliment, MouvementStock
} from '../../../data';
import { checkStockAlertsAndNotify } from '@/services/notifications';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';

export default function StockScreen() {
  const [aliments, setAliments]       = useState<Aliment[]>([]);
  const [mouvements, setMouvements]   = useState<MouvementStock[]>([]);
  const [alertes, setAlertes]         = useState<Aliment[]>([]);
  const [refreshing, setRefreshing]   = useState(false);
  const [tab, setTab]                 = useState<'stock' | 'mouvements'>('stock');

  // Modal ajout aliment
  const [showAddAliment, setShowAddAliment] = useState(false);
  const [nomAliment, setNomAliment]         = useState('');
  const [typeAliment, setTypeAliment]       = useState('');
  const [uniteAliment, setUniteAliment]     = useState('kg');
  const [stockInit, setStockInit]           = useState('');
  const [seuilAlerte, setSeuilAlerte]       = useState('10');
  const [prixUnit, setPrixUnit]             = useState('');

  // Modal mouvement
  const [showMvt, setShowMvt]         = useState(false);
  const [alimentSel, setAlimentSel]   = useState<Aliment | null>(null);
  const [typeMvt, setTypeMvt]         = useState<'entree' | 'sortie'>('entree');
  const [qttMvt, setQttMvt]           = useState('');
  const [motifMvt, setMotifMvt]       = useState('');

  const loadData = useCallback(async () => {
    setAliments(await getAllAliments());
    setAlertes(await getAlimentsEnAlerte());
    setMouvements(await getMouvementsRecents(30));
    setRefreshing(false);
    checkStockAlertsAndNotify().catch(() => {});
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const handleAddAliment = async () => {
    if (!nomAliment.trim()) return Alert.alert('Erreur', 'Nom obligatoire');
    try {
      await insertAliment({
        nom: nomAliment.trim(),
        type: typeAliment || undefined,
        quantite_stock: parseFloat(stockInit) || 0,
        unite: uniteAliment || 'kg',
        seuil_alerte: parseFloat(seuilAlerte) || 10,
        prix_unitaire: parseFloat(prixUnit) || 0,
      });
      setShowAddAliment(false);
      setNomAliment(''); setTypeAliment(''); setStockInit('');
      setSeuilAlerte('10'); setPrixUnit(''); setUniteAliment('kg');
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message);
    }
  };

  const handleMouvement = async () => {
    if (!alimentSel) return;
    const qtt = parseFloat(qttMvt);
    if (isNaN(qtt) || qtt <= 0) return Alert.alert('Erreur', 'Quantité invalide');
    try {
      await enregistrerMouvement({
        aliment_id: alimentSel.id!,
        type_mvt:   typeMvt,
        quantite:   qtt,
        motif:      motifMvt || undefined,
      });
      setShowMvt(false);
      setAlimentSel(null); setQttMvt(''); setMotifMvt('');
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message);
    }
  };

  const ouvrirMouvement = (a: Aliment, type: 'entree' | 'sortie') => {
    setAlimentSel(a);
    setTypeMvt(type);
    setShowMvt(true);
  };

  const getPctStock = (a: Aliment) => {
    if (!a.seuil_alerte || a.seuil_alerte === 0) return 1;
    return Math.min(a.quantite_stock / (a.seuil_alerte * 3), 1);
  };

  const renderAliment = ({ item }: { item: Aliment }) => {
    const pct    = getPctStock(item);
    const alerte = item.quantite_stock <= item.seuil_alerte;
    return (
      <View style={[styles.card, alerte && styles.cardAlerte, Shadows.sm]}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardNom}>{item.nom}</Text>
            {item.type && <Text style={styles.cardType}>{item.type}</Text>}
          </View>
          <View style={styles.stockInfo}>
            <Text style={[styles.stockVal, { color: alerte ? Colors.error : Colors.primary }]}>
              {item.quantite_stock}
            </Text>
            <Text style={styles.stockUnite}>{item.unite}</Text>
          </View>
        </View>

        {/* Barre progression */}
        <View style={styles.progressBg}>
          <View style={[
            styles.progressFill,
            {
              width: `${pct * 100}%`,
              backgroundColor: alerte ? Colors.error : Colors.primary,
            },
          ]} />
        </View>
        <Text style={styles.seuilText}>Seuil alerte : {item.seuil_alerte} {item.unite}</Text>

        {alerte && (
          <View style={styles.alerteBadge}>
            <Ionicons name="warning" size={12} color={Colors.error} />
            <Text style={styles.alerteText}>Stock bas !</Text>
          </View>
        )}

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.primaryLight }]}
            onPress={() => ouvrirMouvement(item, 'entree')}
          >
            <Ionicons name="add" size={14} color={Colors.primary} />
            <Text style={[styles.actionText, { color: Colors.primary }]}>Entrée</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.errorLight }]}
            onPress={() => ouvrirMouvement(item, 'sortie')}
          >
            <Ionicons name="remove" size={14} color={Colors.error} />
            <Text style={[styles.actionText, { color: Colors.error }]}>Sortie</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Alertes */}
      {alertes.length > 0 && (
        <View style={styles.alerteBar}>
          <Ionicons name="warning" size={16} color={Colors.error} />
          <Text style={styles.alerteBarText}>
            {alertes.length} aliment(s) en dessous du seuil d'alerte
          </Text>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabBar}>
        {[
          { key: 'stock',      label: `Stock (${aliments.length})` },
          { key: 'mouvements', label: `Mouvements (${mouvements.length})` },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            onPress={() => setTab(t.key as any)}
          >
            <Text style={[styles.tabBtnText, tab === t.key && styles.tabBtnTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'stock' ? (
        <FlatList
          data={aliments}
          keyExtractor={item => String(item.id)}
          renderItem={renderAliment}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadData(); }}
              colors={[Colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>🌾</Text>
              <Text style={styles.emptyTitle}>Aucun aliment</Text>
              <Text style={styles.emptySub}>Appuyez sur + pour ajouter un aliment</Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={mouvements}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.mvtRow}>
              <View style={[
                styles.mvtIcon,
                { backgroundColor: item.type_mvt === 'entree' ? Colors.primaryLight : Colors.errorLight },
              ]}>
                <Ionicons
                  name={item.type_mvt === 'entree' ? 'arrow-down' : 'arrow-up'}
                  size={14}
                  color={item.type_mvt === 'entree' ? Colors.primary : Colors.error}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.mvtNom}>{item.nom_aliment}</Text>
                {item.motif && <Text style={styles.mvtMotif}>{item.motif}</Text>}
              </View>
              <Text style={[
                styles.mvtQtt,
                { color: item.type_mvt === 'entree' ? Colors.primary : Colors.error },
              ]}>
                {item.type_mvt === 'entree' ? '+' : '-'}{item.quantite}
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 48 }}>📦</Text>
              <Text style={styles.emptyTitle}>Aucun mouvement</Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowAddAliment(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Modal : Ajouter aliment */}
      <Modal visible={showAddAliment} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowAddAliment(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nouvel aliment</Text>
            <TouchableOpacity style={styles.saveBtn} onPress={handleAddAliment}>
              <Text style={styles.saveBtnText}>Ajouter</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            {[
              { label: 'Nom *',         val: nomAliment,   set: setNomAliment,   ph: 'Ex: Son de mil' },
              { label: 'Type',          val: typeAliment,  set: setTypeAliment,  ph: 'Ex: Fourrage, Concentré...' },
              { label: 'Unité',         val: uniteAliment, set: setUniteAliment, ph: 'kg, L, sac...' },
              { label: 'Stock initial', val: stockInit,    set: setStockInit,    ph: '0', numeric: true },
              { label: 'Seuil alerte',  val: seuilAlerte,  set: setSeuilAlerte,  ph: '10', numeric: true },
              { label: 'Prix unitaire (FCFA)', val: prixUnit, set: setPrixUnit,  ph: '0', numeric: true },
            ].map(f => (
              <View key={f.label} style={{ gap: 6 }}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput
                  style={styles.input}
                  value={f.val}
                  onChangeText={f.set}
                  placeholder={f.ph}
                  keyboardType={(f as any).numeric ? 'decimal-pad' : 'default'}
                  placeholderTextColor={Colors.textFaint}
                />
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Modal : Mouvement */}
      <Modal visible={showMvt} animationType="slide" presentationStyle="formSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowMvt(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {typeMvt === 'entree' ? '📥 Entrée stock' : '📤 Sortie stock'}
            </Text>
            <TouchableOpacity style={[
              styles.saveBtn,
              { backgroundColor: typeMvt === 'entree' ? Colors.primary : Colors.error },
            ]} onPress={handleMouvement}>
              <Text style={styles.saveBtnText}>Confirmer</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            {alimentSel && (
              <View style={styles.alimentSelCard}>
                <Text style={styles.cardNom}>{alimentSel.nom}</Text>
                <Text style={styles.stockVal}>
                  Stock actuel : {alimentSel.quantite_stock} {alimentSel.unite}
                </Text>
              </View>
            )}
            <Text style={styles.fieldLabel}>Quantité ({alimentSel?.unite ?? 'kg'}) *</Text>
            <TextInput
              style={[styles.input, { fontSize: Fonts.sizes.xl, textAlign: 'center', fontFamily: 'Nunito-Bold' }]}
              value={qttMvt}
              onChangeText={setQttMvt}
              placeholder="0"
              keyboardType="decimal-pad"
              placeholderTextColor={Colors.textFaint}
              autoFocus
            />
            <Text style={styles.fieldLabel}>Motif (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={motifMvt}
              onChangeText={setMotifMvt}
              placeholder="Ex: Achat, Rationnement..."
              placeholderTextColor={Colors.textFaint}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  alerteBar: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.errorLight, padding: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  alerteBarText: { fontSize: Fonts.sizes.xs, color: Colors.error, fontFamily: 'Inter-SemiBold' },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tabBtn:          { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabBtnActive:    { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabBtnText:      { fontSize: Fonts.sizes.sm, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  tabBtnTextActive:{ color: Colors.primary, fontFamily: 'Inter-SemiBold' },
  list: { padding: Spacing.md, paddingBottom: 100 },
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm, gap: Spacing.sm,
  },
  cardAlerte: { borderWidth: 1.5, borderColor: Colors.error },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  cardNom:     { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  cardType:    { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  stockInfo:   { alignItems: 'flex-end' },
  stockVal:    { fontSize: Fonts.sizes.xl, fontFamily: 'Nunito-ExtraBold' },
  stockUnite:  { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  progressBg:  { height: 6, backgroundColor: Colors.divider, borderRadius: 3 },
  progressFill:{ height: 6, borderRadius: 3 },
  seuilText:   { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  alerteBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    alignSelf: 'flex-start', backgroundColor: Colors.errorLight,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full,
  },
  alerteText: { fontSize: Fonts.sizes.xs, color: Colors.error, fontFamily: 'Inter-SemiBold' },
  cardActions:{ flexDirection: 'row', gap: Spacing.sm },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingVertical: 8, borderRadius: Radius.md,
  },
  actionText: { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold' },
  mvtRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, padding: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  mvtIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  mvtNom:  { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  mvtMotif:{ fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  mvtQtt:  { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold' },
  empty:   { alignItems: 'center', paddingTop: 80, gap: Spacing.sm },
  emptyTitle:{ fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptySub:  { fontSize: Fonts.sizes.sm, color: Colors.textMuted, textAlign: 'center' },
  fab: {
    position: 'absolute', bottom: 24, right: 24, backgroundColor: Colors.primary,
    width: 56, height: 56, borderRadius: Radius.full,
    alignItems: 'center', justifyContent: 'center', ...Shadows.lg,
  },
  modal:       { flex: 1, backgroundColor: Colors.bg },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  modalBody:  { padding: Spacing.md, gap: Spacing.md },
  fieldLabel: { fontSize: Fonts.sizes.sm, fontFamily: 'Inter-SemiBold', color: Colors.text },
  input: {
    height: 48, backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, fontSize: Fonts.sizes.base,
    color: Colors.text, fontFamily: 'Inter-Regular',
    borderWidth: 1, borderColor: Colors.border,
  },
  alimentSelCard: {
    backgroundColor: Colors.primaryLight, padding: Spacing.md,
    borderRadius: Radius.md, marginBottom: Spacing.sm,
  },
  saveBtn:     { backgroundColor: Colors.primary, paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.full },
  saveBtnText: { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.sm },
});