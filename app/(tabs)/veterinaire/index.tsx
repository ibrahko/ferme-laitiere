import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, Modal,
  TextInput, Alert, ScrollView, StyleSheet, RefreshControl
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getAllTraitements, insertTraitement, deleteTraitement,
  getRappelsAVenir, getRappelsEnRetard, getAllAnimaux,
  Traitement, Animal
} from '../../../data';
import { Colors, Fonts, Spacing, Radius, Shadows } from '@/constants/Colors';
import { format } from 'date-fns';

type TabKey = 'tous' | 'rappels' | 'retard';

export default function VeterinaireScreen() {
  const [traitements, setTraitements] = useState<Traitement[]>([]);
  const [rappels, setRappels]         = useState<Traitement[]>([]);
  const [retards, setRetards]         = useState<Traitement[]>([]);
  const [animaux, setAnimaux]         = useState<Animal[]>([]);
  const [tab, setTab]                 = useState<TabKey>('tous');
  const [refreshing, setRefreshing]   = useState(false);
  const [showModal, setShowModal]     = useState(false);

  const [animalSel, setAnimalSel]     = useState<Animal | null>(null);
  const [dateIntv, setDateIntv]       = useState(format(new Date(), 'yyyy-MM-dd'));
  const [typeSoin, setTypeSoin]       = useState('');
  const [vet, setVet]                 = useState('');
  const [rapport, setRapport]         = useState('');
  const [rappel, setRappel]           = useState('');
  const [cout, setCout]               = useState('');
  const [saving, setSaving]           = useState(false);

  const loadData = useCallback(async () => {
    setTraitements(await getAllTraitements());
    setRappels(await getRappelsAVenir(7));
    setRetards(await getRappelsEnRetard());
    setAnimaux(await getAllAnimaux());
    setRefreshing(false);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const displayData =
    tab === 'rappels' ? rappels :
    tab === 'retard'  ? retards :
    traitements;

  const handleInsert = async () => {
    if (!animalSel) return Alert.alert('Erreur', 'Sélectionnez un animal');
    if (!dateIntv)  return Alert.alert('Erreur', 'Date obligatoire');
    setSaving(true);
    try {
      await insertTraitement({
        animal_id:         animalSel.id!,
        date_intervention: dateIntv,
        veterinaire:       vet.trim()    || undefined,
        type_traitement:   typeSoin.trim()|| undefined,
        rapport:           rapport.trim() || undefined,
        prochain_rappel:   rappel.trim()  || undefined,
        cout:              cout ? parseFloat(cout) : undefined,
      });
      setShowModal(false);
      resetForm();
      loadData();
    } catch (e: any) {
      Alert.alert('Erreur', e?.message);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setAnimalSel(null); setDateIntv(format(new Date(), 'yyyy-MM-dd'));
    setTypeSoin(''); setVet(''); setRapport(''); setRappel(''); setCout('');
  };

  const handleDelete = (id: number) => {
    Alert.alert('Supprimer', 'Supprimer ce soin ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => { deleteTraitement(id).then(loadData); } },
    ]);
  };

  const TYPES_SOIN = ['Vaccination', 'Déparasitage', 'Contrôle', 'Traitement', 'Chirurgie', 'Autre'];

  const renderItem = ({ item }: { item: Traitement }) => {
    const isRetard = item.prochain_rappel && item.prochain_rappel < format(new Date(), 'yyyy-MM-dd');
    return (
      <View style={[styles.card, Shadows.sm, isRetard && styles.cardRetard]}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardId}>{item.id_identification ?? `#${item.animal_id}`}</Text>
            {item.nom && <Text style={styles.cardNom}>{item.nom}</Text>}
          </View>
          <Text style={styles.cardDate}>{item.date_intervention}</Text>
          <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id!)}>
            <Ionicons name="trash-outline" size={16} color={Colors.error} />
          </TouchableOpacity>
        </View>

        {item.type_traitement && (
          <View style={[styles.typeBadge, { backgroundColor: Colors.primaryLight }]}>
            <Text style={[styles.typeBadgeText, { color: Colors.primary }]}>
              💉 {item.type_traitement}
            </Text>
          </View>
        )}

        <View style={styles.detailsGrid}>
          {item.veterinaire && (
            <Text style={styles.detail}>🩺 {item.veterinaire}</Text>
          )}
          {item.cout != null && (
            <Text style={styles.detail}>💰 {item.cout} FCFA</Text>
          )}
        </View>

        {item.rapport && (
          <Text style={styles.rapport} numberOfLines={2}>{item.rapport}</Text>
        )}

        {item.prochain_rappel && (
          <View style={[
            styles.rappelBadge,
            { backgroundColor: isRetard ? Colors.errorLight : Colors.accentLight },
          ]}>
            <Ionicons
              name="calendar"
              size={12}
              color={isRetard ? Colors.error : Colors.accent}
            />
            <Text style={[
              styles.rappelText,
              { color: isRetard ? Colors.error : Colors.accent },
            ]}>
              {isRetard ? '⚠️ Rappel en retard' : '📅 Rappel'} : {item.prochain_rappel}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Alertes rappels */}
      {(rappels.length > 0 || retards.length > 0) && (
        <View style={styles.alerteBar}>
          {retards.length > 0 && (
            <Text style={styles.alerteText}>
              🔴 {retards.length} rappel(s) en retard
            </Text>
          )}
          {rappels.length > 0 && (
            <Text style={styles.alerteText2}>
              🟡 {rappels.length} rappel(s) dans 7 jours
            </Text>
          )}
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabBar}>
        {[
          { key: 'tous',    label: `Tous (${traitements.length})` },
          { key: 'rappels', label: `Rappels (${rappels.length})` },
          { key: 'retard',  label: `Retard (${retards.length})` },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            onPress={() => setTab(t.key as TabKey)}
          >
            <Text style={[styles.tabBtnText, tab === t.key && styles.tabBtnTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={displayData}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadData(); }}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>💉</Text>
            <Text style={styles.emptyTitle}>Aucun soin enregistré</Text>
            <Text style={styles.emptySub}>Appuyez sur + pour ajouter une intervention</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => setShowModal(true)}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Modal nouveau soin */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setShowModal(false); resetForm(); }}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Nouveau soin vétérinaire</Text>
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.5 }]}
              onPress={handleInsert}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>{saving ? '...' : 'Enregistrer'}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            {/* Animal */}
            <Text style={styles.fieldLabel}>Animal * </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.sm }}>
              <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                {animaux.filter(a => a.etat !== 'vendu' && a.etat !== 'mort').map(a => (
                  <TouchableOpacity
                    key={a.id}
                    style={[styles.animalChip, animalSel?.id === a.id && styles.animalChipActive]}
                    onPress={() => setAnimalSel(a)}
                  >
                    <Text style={[styles.animalChipText, animalSel?.id === a.id && { color: '#fff' }]}>
                      {a.id_identification}
                      {a.nom ? `\n${a.nom}` : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Type de soin */}
            <Text style={styles.fieldLabel}>Type de soin</Text>
            <View style={styles.typesGrid}>
              {TYPES_SOIN.map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, typeSoin === t && styles.typeChipActive]}
                  onPress={() => setTypeSoin(typeSoin === t ? '' : t)}
                >
                  <Text style={[styles.typeChipText, typeSoin === t && { color: '#fff' }]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {[
              { label: "Date d'intervention *", val: dateIntv,  set: setDateIntv,  ph: 'AAAA-MM-JJ', num: true },
              { label: 'Vétérinaire',           val: vet,       set: setVet,       ph: 'Nom du vétérinaire' },
              { label: 'Prochain rappel',       val: rappel,    set: setRappel,    ph: 'AAAA-MM-JJ', num: true },
              { label: 'Coût (FCFA)',           val: cout,      set: setCout,      ph: '0', num: true },
            ].map(f => (
              <View key={f.label} style={{ gap: 6 }}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput
                  style={styles.input}
                  value={f.val}
                  onChangeText={f.set}
                  placeholder={f.ph}
                  keyboardType={(f as any).num ? 'default' : 'default'}
                  placeholderTextColor={Colors.textFaint}
                />
              </View>
            ))}

            <Text style={styles.fieldLabel}>Rapport / Observations</Text>
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top', paddingTop: Spacing.sm }]}
              value={rapport}
              onChangeText={setRapport}
              placeholder="Détails de l'intervention..."
              multiline
              placeholderTextColor={Colors.textFaint}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  alerteBar: {
    flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm,
    backgroundColor: Colors.errorLight, padding: Spacing.sm, paddingHorizontal: Spacing.md,
  },
  alerteText:  { fontSize: Fonts.sizes.xs, color: Colors.error,  fontFamily: 'Inter-SemiBold' },
  alerteText2: { fontSize: Fonts.sizes.xs, color: Colors.accent, fontFamily: 'Inter-SemiBold' },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tabBtn:          { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabBtnActive:    { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabBtnText:      { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Medium' },
  tabBtnTextActive:{ color: Colors.primary, fontFamily: 'Inter-SemiBold' },
  list: { padding: Spacing.md, paddingBottom: 100 },
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm, gap: Spacing.sm,
  },
  cardRetard: { borderWidth: 1.5, borderColor: Colors.error },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  cardId:     { fontSize: Fonts.sizes.md, fontFamily: 'Nunito-Bold', color: Colors.text },
  cardNom:    { fontSize: Fonts.sizes.xs, color: Colors.primary, fontFamily: 'Inter-Medium' },
  cardDate:   { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  deleteBtn:  { padding: 4 },
  typeBadge: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full,
  },
  typeBadgeText: { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold' },
  detailsGrid: { flexDirection: 'row', gap: Spacing.md, flexWrap: 'wrap' },
  detail:  { fontSize: Fonts.sizes.xs, color: Colors.textMuted, fontFamily: 'Inter-Regular' },
  rapport: { fontSize: Fonts.sizes.xs, color: Colors.text, fontFamily: 'Inter-Regular', lineHeight: 18 },
  rappelBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    padding: 6, borderRadius: Radius.md,
  },
  rappelText: { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold' },
  empty:      { alignItems: 'center', paddingTop: 80, gap: Spacing.sm },
  emptyTitle: { fontSize: Fonts.sizes.lg, fontFamily: 'Nunito-Bold', color: Colors.text },
  emptySub:   { fontSize: Fonts.sizes.sm, color: Colors.textMuted, textAlign: 'center' },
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
  typesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.xs },
  typeChip: {
    paddingHorizontal: Spacing.md, paddingVertical: 7,
    borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface,
  },
  typeChipActive:  { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeChipText:    { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.textMuted },
  animalChip: {
    paddingHorizontal: Spacing.md, paddingVertical: 8,
    borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface, minWidth: 70,
  },
  animalChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  animalChipText:   { fontSize: Fonts.sizes.xs, fontFamily: 'Inter-SemiBold', color: Colors.text, textAlign: 'center' },
  saveBtn:     { backgroundColor: Colors.primary, paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: Radius.full },
  saveBtnText: { color: '#fff', fontFamily: 'Inter-SemiBold', fontSize: Fonts.sizes.sm },
});