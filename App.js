import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';
import { supabase, invokeEdge, adminApi, OFFLINE_MOCK, API_BASE_URL } from './src/services/api';
import { colors, money, val, date } from './src/theme';
import { useStore } from './src/state/store';
import Toast from './src/components/Toast';

const TABS = ['Overview','Products','Warranty','Reviews','More'];
const ADMIN_EMAIL = process.env.EXPO_PUBLIC_ADMIN_EMAIL || 'tivrasolar@gmail.com';
const ADMIN_PHONE = process.env.EXPO_PUBLIC_ADMIN_PHONE || '9870379354';

export default function App() {
  const store = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('Overview');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => store.setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => store.setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (store.session) loadAll(); }, [store.session]);

  async function loadAll() {
    store.setBusy(true); store.setError('');
    try {
      const d = await invokeEdge('overview');
      store.setData(d);
      const [rv, wc] = await Promise.all([
        supabase.from('reviews').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('warranty_claims').select('*').order('created_at', { ascending: false }).limit(200),
      ]);
      if (!rv.error) store.setReviews(rv.data || []);
      if (!wc.error) store.setWarranties(wc.data || []);
    } catch (e) { store.setError(e.message || 'Could not load data'); }
    finally { store.setBusy(false); }
  }

  async function login() {
    if (!email.trim() || !password) { Alert.alert('Sign in', 'Enter admin email and password.'); return; }
    store.setBusy(true); store.setError('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    store.setBusy(false);
    if (error) Alert.alert('Sign in failed', error.message);
  }

  async function logout() { await supabase.auth.signOut(); store.setData({ orders:[],items:[],products:[],expenses:[],events:[] }); store.setReviews([]); store.setWarranties([]); }

  const paid = store.data.orders.filter(o => o.payment_status === 'paid');
  const sales = paid.reduce((s, o) => s + Number(o.total_amount || 0), 0);

  if (!store.session) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.login}>
          <Text style={styles.brand}>TIVRAA</Text>
          <Text style={styles.kicker}>BUSINESS MANAGEMENT</Text>
          <Text style={styles.h1}>Welcome back.</Text>
          <Text style={styles.muted}>Sign in with your authorized admin account.</Text>
          {OFFLINE_MOCK && <Text style={styles.warn}>OFFLINE MOCK MODE — live mutations disabled</Text>}
          <TextInput style={styles.input} placeholder="Admin email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
          <Pressable style={styles.btn} onPress={login} disabled={store.busy}><Text style={styles.btnText}>Sign in</Text></Pressable>
          {store.busy && <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />}
          {!!store.error && <Text style={styles.error}>{store.error}</Text>}
        </View>
        <Toast toast={store.toast} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <View style={styles.header}>
        <View><Text style={styles.brand}>TIVRAA</Text><Text style={styles.kicker}>BUSINESS CONTROL</Text></View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={styles.smallBtn} onPress={loadAll}><Text style={styles.smallBtnText}>Refresh</Text></Pressable>
          <Pressable style={styles.smallBtn} onPress={logout}><Text style={styles.smallBtnText}>Sign out</Text></Pressable>
        </View>
      </View>
      <View style={styles.tabWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
          {TABS.map(t => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>{tab}</Text>
        {store.busy && <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Syncing…</Text></View>}
        {!!store.error && <View style={styles.errorBox}><Text style={styles.error}>{store.error}</Text><Pressable onPress={loadAll}><Text style={styles.link}>Try again</Text></Pressable></View>}

        {tab === 'Overview' && (
          <>
            <View style={styles.grid}>
              <Metric label="Total revenue" value={money(sales)} />
              <Metric label="Orders" value={store.data.orders.length} />
              <Metric label="Paid orders" value={paid.length} />
              <Metric label="Active products" value={store.data.products.filter(p => p.is_active).length} />
            </View>
            <Panel title="Pending badges">
              <Text style={styles.line}>Warranty pending: <Text style={styles.bold}>{store.warranties.filter(w => (w.status || w.claim_status) === 'pending').length}</Text></Text>
              <Text style={styles.line}>Reviews pending: <Text style={styles.bold}>{store.reviews.filter(r => !r.approved).length}</Text></Text>
            </Panel>
            <Panel title="Recent orders">{store.data.orders.slice(0, 6).map(o => <OrderRow key={o.id} o={o} />)}</Panel>
          </>
        )}

        {tab === 'Products' && (
          <Panel title={`Products (${store.data.products.length})`}>
            {store.data.products.map(p => (
              <View key={p.id} style={styles.item}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.bold}>{val(p.name)}</Text>
                  <Text style={{ color: colors.primary, fontWeight: '900' }}>{money(p.price)}</Text>
                </View>
                <Text style={styles.muted}>SKU {val(p.sku)} · Stock {val(p.stock_on_hand)} · {p.is_active ? 'Active' : 'Inactive'}</Text>
                {p.ah && <Text style={styles.muted}>Ah {p.ah} · V {p.voltage} · BMS {p.bms_rating}</Text>}
              </View>
            ))}
            {store.data.products.length === 0 && <Text style={styles.muted}>No products. Add via Inventory screen or backend.</Text>}
          </Panel>
        )}

        {tab === 'Warranty' && (
          <Panel title={`Warranty claims (${store.warranties.length})`}>
            {store.warranties.map((w, i) => (
              <View key={w.id || i} style={styles.item}>
                <Text style={styles.bold}>{val(w.customer_name || w.name || `Claim ${i + 1}`)}</Text>
                <Text style={styles.muted}>{val(w.customer_phone || w.phone)} · {val(w.product_name || w.product)}</Text>
                <Text style={styles.muted}>{val(w.status || w.claim_status || 'pending')}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <Pressable style={styles.primarySmall} onPress={() => { if (OFFLINE_MOCK) return store.showToast('Mock mode', 'error'); adminApi.warranty.update(w.id, { status: 'approved' }).then(() => { store.showToast('Approved'); loadAll(); }).catch(e => store.showToast(e.message, 'error')); }}>
                    <Text style={styles.primarySmallText}>Approve</Text>
                  </Pressable>
                  <Pressable style={styles.smallBtn} onPress={() => { if (OFFLINE_MOCK) return store.showToast('Mock mode', 'error'); adminApi.warranty.update(w.id, { status: 'rejected' }).then(() => { store.showToast('Rejected'); loadAll(); }).catch(e => store.showToast(e.message, 'error')); }}>
                    <Text style={styles.smallBtnText}>Reject</Text>
                  </Pressable>
                </View>
              </View>
            ))}
            {store.warranties.length === 0 && <Text style={styles.muted}>No claims found.</Text>}
          </Panel>
        )}

        {tab === 'Reviews' && (
          <Panel title={`Reviews (${store.reviews.length})`}>
            {store.reviews.map(r => (
              <View key={r.id} style={styles.item}>
                <Text style={styles.bold}>{val(r.customer_name || 'Customer')} · {'★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}</Text>
                <Text style={styles.muted}>{val(r.review)}</Text>
                <Text style={{ color: r.approved ? colors.primary : colors.muted, fontWeight: '800', fontSize: 11 }}>{r.approved ? 'Published' : 'Pending'}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  {!r.approved && <Pressable style={styles.primarySmall} onPress={() => { if (OFFLINE_MOCK) return store.showToast('Mock mode', 'error'); adminApi.reviews.update(r.id, { approved: true }).then(() => { store.showToast('Approved'); loadAll(); }).catch(e => store.showToast(e.message, 'error')); }}><Text style={styles.primarySmallText}>Approve</Text></Pressable>}
                  <Pressable style={styles.smallBtn} onPress={() => Alert.alert('Reject review?', 'Permanently delete?', [{ text: 'Cancel' }, { text: 'Reject', style: 'destructive', onPress: () => { if (OFFLINE_MOCK) return store.showToast('Mock mode', 'error'); adminApi.reviews.update(r.id, { approved: false }).then(() => { store.showToast('Rejected'); loadAll(); }).catch(e => store.showToast(e.message, 'error')); } }])}><Text style={styles.smallBtnText}>Reject</Text></Pressable>
                </View>
              </View>
            ))}
            {store.reviews.length === 0 && <Text style={styles.muted}>No reviews.</Text>}
          </Panel>
        )}

        {tab === 'More' && (
          <>
            <Panel title="Admin profile">
              <Text style={styles.line}>Email: {ADMIN_EMAIL}</Text>
              <Text style={styles.line}>Phone: {ADMIN_PHONE}</Text>
            </Panel>
            <Panel title="API health">
              <Pressable style={styles.btn} onPress={() => { if (OFFLINE_MOCK) return store.showToast('Mock mode', 'error'); adminApi.health().then(d => store.showToast('API healthy')).catch(e => store.showToast(e.message, 'error')); }}>
                <Text style={styles.btnText}>Check health</Text>
              </Pressable>
              <Text style={styles.muted}>Base URL: {API_BASE_URL}</Text>
            </Panel>
            <Panel title="Account">
              <Pressable style={[styles.btn, { backgroundColor: colors.danger }]} onPress={logout}><Text style={styles.btnText}>Sign out</Text></Pressable>
            </Panel>
          </>
        )}
        <Text style={styles.footer}>TIVRAA · Private owner workspace</Text>
      </ScrollView>
      <Toast toast={store.toast} />
    </SafeAreaView>
  );
}

function Metric({ label, value }) { return <View style={styles.metric}><Text style={styles.muted}>{label}</Text><Text style={styles.metricValue}>{value}</Text></View>; }
function Panel({ title, children }) { return <View style={styles.panel}><Text style={styles.panelTitle}>{title}</Text>{children}</View>; }
function OrderRow({ o }) { return <View style={styles.item}><Text style={styles.bold}>{val(o.order_number)} · {val(o.customer_name)}</Text><Text>{money(o.total_amount)} · {val(o.payment_status)} · {val(o.fulfilment_status)}</Text><Text style={styles.muted}>{date(o.created_at)}</Text></View>; }

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  login: { flex: 1, justifyContent: 'center', padding: 26 },
  brand: { fontSize: 27, fontWeight: '900', letterSpacing: 3, color: colors.primary },
  kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 2, color: '#648477', marginTop: 5 },
  h1: { fontSize: 31, fontWeight: '900', color: colors.text, marginTop: 42, letterSpacing: -0.6 },
  muted: { color: colors.muted, marginTop: 5, lineHeight: 19, fontSize: 13 },
  input: { backgroundColor: '#fff', borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 15, marginTop: 14, fontSize: 16, color: colors.text },
  btn: { backgroundColor: colors.primary, padding: 16, borderRadius: 14, alignItems: 'center', marginTop: 18 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  error: { color: colors.danger, marginTop: 12 },
  warn: { color: colors.danger, fontWeight: '800', marginTop: 8, fontSize: 12 },
  header: { paddingHorizontal: 18, paddingVertical: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff' },
  smallBtn: { backgroundColor: '#EAF2ED', borderWidth: 1, borderColor: colors.border, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 12 },
  smallBtnText: { color: '#075b3c', fontWeight: '800', fontSize: 12 },
  tabWrap: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  tab: { paddingHorizontal: 16, paddingVertical: 14 },
  tabActive: { borderBottomWidth: 3, borderBottomColor: colors.primary },
  tabText: { color: '#829087', fontWeight: '700', fontSize: 13 },
  tabTextActive: { color: colors.primary, fontWeight: '900' },
  content: { padding: 16, paddingBottom: 50 },
  pageTitle: { fontSize: 26, fontWeight: '900', color: colors.text, marginBottom: 15, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { width: '48%', backgroundColor: '#fff', borderRadius: 19, padding: 16, borderWidth: 1, borderColor: colors.border },
  metricValue: { fontSize: 24, fontWeight: '900', color: colors.text, marginTop: 9, letterSpacing: -0.4 },
  panel: { backgroundColor: '#fff', borderRadius: 20, padding: 17, marginTop: 15, borderWidth: 1, borderColor: colors.border },
  panelTitle: { fontSize: 17, fontWeight: '900', color: colors.text, marginBottom: 9 },
  item: { borderTopWidth: 1, borderTopColor: '#EEF3EF', paddingVertical: 13, gap: 5 },
  bold: { fontWeight: '800', color: colors.text },
  line: { paddingVertical: 6, color: '#4E5D54' },
  loading: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, backgroundColor: '#EAF4ED', borderRadius: 13 },
  errorBox: { backgroundColor: '#FFF0EF', padding: 14, borderRadius: 14 },
  link: { color: colors.primary, fontWeight: '800', marginTop: 8 },
  primarySmall: { backgroundColor: colors.primary, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 12, alignSelf: 'flex-start' },
  primarySmallText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  footer: { textAlign: 'center', color: colors.muted, marginTop: 26, fontSize: 11 },
});
