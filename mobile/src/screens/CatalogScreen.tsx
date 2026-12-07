import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_BASE_URL, COLORS, formatKgs, mobileRequest } from '../api/client';

export function CatalogScreen({ navigation, route }: any) {
  const [query, setQuery] = useState(route?.params?.initialQuery || '');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [categories, setCategories] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    mobileRequest<{ categories: any[] }>('/api/categories').then((r) => setCategories(r.categories));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    params.set('sort', sort);
    mobileRequest<{ products: any[] }>(`/api/products?${params.toString()}`).then((r) =>
      setProducts(r.products),
    );
  }, [query, selectedCategory, sort]);

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search catalog..."
          placeholderTextColor={COLORS.textMuted}
          style={styles.input}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catRow}>
          <TouchableOpacity
            onPress={() => setSelectedCategory('')}
            style={[styles.tab, !selectedCategory && styles.tabActive]}
          >
            <Text style={[styles.tabText, !selectedCategory && styles.tabTextActive]}>All</Text>
          </TouchableOpacity>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.slug}
              onPress={() => setSelectedCategory(c.slug)}
              style={[styles.tab, selectedCategory === c.slug && styles.tabActive]}
            >
              <Text style={[styles.tabText, selectedCategory === c.slug && styles.tabTextActive]}>
                {c.nameEn}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.sortRow}>
          {(['newest', 'price_asc', 'price_desc'] as const).map((s) => (
            <TouchableOpacity key={s} onPress={() => setSort(s)} style={styles.sortBtn}>
              <Text style={[styles.sortText, sort === s && { color: COLORS.emerald }]}>
                {s === 'newest' ? 'Newest' : s === 'price_asc' ? 'Price ↑' : 'Price ↓'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const uri = item.images?.[0]
            ? item.images[0].startsWith('http')
              ? item.images[0]
              : `${API_BASE_URL}${item.images[0]}`
            : undefined;
          return (
            <TouchableOpacity
              style={styles.rowCard}
              onPress={() => navigation.navigate('ProductDetails', { productId: item.id })}
            >
              <View style={styles.thumb}>
                {uri ? <Image source={{ uri }} style={styles.thumbImg} /> : null}
              </View>
              <View style={styles.info}>
                <Text style={styles.meta}>
                  {item.city} · {item.condition}
                </Text>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.price}>{formatKgs(item.priceKgs)}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  controls: { padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 10 },
  input: {
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    color: COLORS.text,
  },
  catRow: { flexDirection: 'row' },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    marginRight: 8,
  },
  tabActive: { backgroundColor: COLORS.emerald },
  tabText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: COLORS.bg },
  sortRow: { flexDirection: 'row', gap: 16 },
  sortBtn: { paddingVertical: 4 },
  sortText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  list: { padding: 14, gap: 10 },
  rowCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    gap: 12,
    alignItems: 'center',
  },
  thumb: { width: 84, height: 64, borderRadius: 8, backgroundColor: '#0D1411', overflow: 'hidden' },
  thumbImg: { width: '100%', height: '100%' },
  info: { flex: 1, gap: 3 },
  meta: { color: COLORS.textMuted, fontSize: 11 },
  title: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  price: { color: COLORS.emerald, fontSize: 14, fontWeight: '700' },
});
