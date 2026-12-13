import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/client';
import { ServiceListSkeleton } from '../../components/SkeletonLoader';
import { COLORS, DEFAULT_SERVICE_IMAGE } from '../../utils/theme';

export default function ServicesScreen({ route, navigation }) {
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState(route?.params?.categoryId || 'all');
  const [search, setSearch] = useState(route?.params?.initialSearch || '');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (route?.params?.categoryId) setSelectedCat(route.params.categoryId);
    if (route?.params?.initialSearch !== undefined) setSearch(route.params.initialSearch);
  }, [route?.params]);

  useEffect(() => {
    api.get('/categories?activeOnly=true').then((res) => {
      setCategories(res.data.categories || []);
    });
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ activeOnly: 'true' });
      if (selectedCat !== 'all') params.set('categoryId', selectedCat);
      if (search.trim()) params.set('search', search.trim());
      const { data } = await api.get(`/services?${params.toString()}`);
      setServices(data.services || []);
    } finally {
      setLoading(false);
    }
  }, [selectedCat, search]);

  useEffect(() => {
    const t = setTimeout(fetchServices, 220);
    return () => clearTimeout(t);
  }, [fetchServices]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search services..."
            placeholderTextColor={COLORS.textSecondary}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            onPress={() => setSelectedCat('all')}
            style={[styles.chip, selectedCat === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCat === 'all' && styles.chipTextActive]}>
              All Services
            </Text>
          </Pressable>
          {categories.map((c) => (
            <Pressable
              key={c._id}
              onPress={() => setSelectedCat(c._id)}
              style={[styles.chip, selectedCat === c._id && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedCat === c._id && styles.chipTextActive]}>
                {c.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          <ServiceListSkeleton />
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search" size={36} color="#CBD5E1" />
              <Text style={styles.emptyText}>No matching services found</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('ServiceDetails', { serviceId: item._id })}
              style={styles.card}
            >
              <Image source={{ uri: item.image || DEFAULT_SERVICE_IMAGE }} style={styles.image} />
              <View style={{ flex: 1 }}>
                <Text style={styles.catLabel}>{item.categoryId?.name}</Text>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.desc} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={styles.rowFooter}>
                  <Text style={styles.price}>${item.price}</Text>
                  <Text style={styles.meta}>
                    {item.durationMinutes} mins • ★ {item.rating}
                  </Text>
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  chipsRow: { gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: { width: 92, height: 92, borderRadius: 12, backgroundColor: '#E2E8F0' },
  catLabel: { fontSize: 10, fontWeight: '800', color: COLORS.primary, textTransform: 'uppercase' },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  desc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  rowFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  price: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  emptyBox: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyText: { fontSize: 14, color: COLORS.textSecondary },
});
