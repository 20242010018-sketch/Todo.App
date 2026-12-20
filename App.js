import React, { useEffect, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, LayoutAnimation, Modal, Platform,
  Pressable, SafeAreaView, StatusBar, StyleSheet, Text, TextInput, UIManager, View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@tasks';
const C = {
  bg: '#BFE4FF', ink: '#2B1B5A', muted: '#6E6399', white: '#FFFFFF',
  silver: '#E4E2F2', shade: '#6F65A8', pink: '#FF6EC7', lilac: '#C7B3FF', lime: '#DDFF55',
};
const MONO = Platform.OS === 'ios' ? 'Courier' : 'monospace';
const FILTERS = ['Semua', 'Belum Selesai', 'Selesai'];

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
const animate = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState('Semua');
  const [editor, setEditor] = useState(null); // null | { id?, title }

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setTasks(JSON.parse(raw));
        setLoaded(true);
      })
      .catch(() => Alert.alert('Gagal memuat', 'Data lama tidak bisa dibaca. Perubahan tidak akan disimpan.'));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
      .catch(() => Alert.alert('Gagal menyimpan', 'Perubahan terakhir belum tersimpan.'));
  }, [tasks, loaded]);

  const update = (fn) => { animate(); setTasks(fn); };

  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  const pending = total - done;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const visible = tasks.filter((t) =>
    filter === 'Semua' ? true : filter === 'Selesai' ? t.completed : !t.completed
  );

  const save = () => {
    const title = editor.title.trim();
    if (!title) return Alert.alert('Ups!', 'Judul tugas tidak boleh kosong.');
    if (editor.id) {
      update((list) => list.map((t) => (t.id === editor.id ? { ...t, title } : t)));
    } else {
      update((list) => [{ id: Date.now().toString(), title, completed: false }, ...list]);
      if (filter === 'Selesai') setFilter('Semua');
    }
    setEditor(null);
  };

  const toggle = (id) =>
    update((list) => list.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

  const remove = (task) =>
    Alert.alert('Hapus tugas?', `"${task.title}" akan dihapus permanen.`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => update((l) => l.filter((t) => t.id !== task.id)) },
    ]);

  const clearDone = () => {
    if (!done) return Alert.alert('Belum ada', 'Tidak ada tugas selesai untuk dihapus.');
    Alert.alert('Hapus yang selesai?', `${done} tugas selesai akan dihapus permanen.`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => update((l) => l.filter((t) => !t.completed)) },
    ]);
  };

  const win = (name, color, children) => (
    <View style={s.window}>
      <View style={[s.titleBar, { backgroundColor: color }]}>
        <Text style={s.fileName}>{name}</Text>
        <Text style={s.winButtons}>_ □ ✕</Text>
      </View>
      <View style={s.windowBody}>{children}</View>
    </View>
  );

  const header = (
    <View>
      {win('my_tasks.exe', C.pink, (
        <>
          <Text style={s.title}>My Tasks 💿</Text>
          <Text style={s.subtitle}>Kerjain dulu, healing kemudian 💅</Text>
          <Text style={s.loading}>
            {percent === 100 ? 'Selesai 100%. Bestie, kamu keren! 🦋' : `Loading produktivitas... ${percent}%`}
          </Text>
          <View style={s.track}>
            {Array.from({ length: 12 }, (_, i) => (
              <View key={i} style={[s.block, i < Math.floor((percent * 12) / 100) && s.blockOn]} />
            ))}
          </View>
        </>
      ))}

      <View style={s.stats}>
        {[['💾', total, 'Total'], ['📟', pending, 'Belum'], ['💖', done, 'Selesai']].map(([icon, n, label]) => (
          <View key={label} style={s.stat}>
            <Text style={s.statIcon}>{icon}</Text>
            <Text style={s.statNum}>{n}</Text>
            <Text style={s.statLabel}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={s.tabBar}>
        {FILTERS.map((f) => (
          <Pressable key={f} onPress={() => { animate(); setFilter(f); }} style={[s.tab, filter === f && s.tabOn]}>
            <Text style={s.tabText}>{f}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={clearDone} style={s.clear}>
        <Text style={s.tabText}>🗑️ Hapus yang Selesai</Text>
      </Pressable>
      {total > 0 && <Text style={s.hint}>Ketuk untuk menandai, tekan lama untuk edit.</Text>}
    </View>
  );

  return (
    <SafeAreaView style={s.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <FlatList
        style={{ flex: 1 }}
        data={visible}
        keyExtractor={(t) => String(t.id)}
        ListHeaderComponent={header}
        contentContainerStyle={s.content}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => toggle(item.id)}
            onLongPress={() => setEditor({ id: item.id, title: item.title })}
            style={({ pressed }) => [s.card, item.completed && s.cardDone, pressed && s.pressed]}
          >
            <View style={[s.check, item.completed && s.checkOn]}>
              <Text style={s.tick}>{item.completed ? '✓' : ''}</Text>
            </View>
            <Text style={[s.task, item.completed && s.taskDone]}>{item.title}</Text>
            <Pressable onPress={() => remove(item)} hitSlop={8} style={s.del} accessibilityLabel="Hapus tugas">
              <Text style={s.tabText}>✕</Text>
            </Pressable>
          </Pressable>
        )}
        ListEmptyComponent={win('kosong.txt', C.lilac, (
          <>
            <Text style={s.emptyIcon}>{total ? '🔍' : '🦋'}</Text>
            <Text style={s.emptyText}>
              {total ? 'Tidak ada tugas di filter ini.' : 'Belum ada tugas. Yuk, mulai produktif!'}
            </Text>
          </>
        ))}
      />

      <View style={s.footer}>
        <Pressable onPress={() => setEditor({ title: '' })} disabled={!loaded} style={({ pressed }) => [s.add, pressed && s.pressed]}>
          <Text style={s.addText}>＋ Tambah Tugas</Text>
        </Pressable>
      </View>

      <Modal visible={!!editor} transparent animationType="fade" onRequestClose={() => setEditor(null)}>
        <KeyboardAvoidingView behavior="padding" style={s.overlay}>
          <View style={s.dialog}>
            <Text style={s.dialogTitle}>{editor?.id ? 'Edit tugas ✏️' : 'Tugas baru 💫'}</Text>
            <TextInput
              value={editor?.title ?? ''}
              onChangeText={(title) => setEditor((e) => ({ ...e, title }))}
              onSubmitEditing={save}
              placeholder="Mau ngerjain apa?"
              placeholderTextColor={C.muted}
              style={s.input}
              autoFocus
            />
            <View style={s.row}>
              <Pressable onPress={() => setEditor(null)} style={s.btn}>
                <Text style={s.btnText}>Batal</Text>
              </Pressable>
              <Pressable onPress={save} style={[s.btn, { backgroundColor: C.lime }]}>
                <Text style={s.btnText}>Simpan</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const bevel = { borderWidth: 3, borderTopColor: C.white, borderLeftColor: C.white, borderRightColor: C.shade, borderBottomColor: C.shade };

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  content: { padding: 16, width: '100%', maxWidth: 600, alignSelf: 'center' },
  window: { ...bevel, backgroundColor: C.silver },
  titleBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6 },
  fileName: { fontFamily: MONO, fontWeight: '700', color: C.ink },
  winButtons: { fontFamily: MONO, fontWeight: '700', color: C.ink },
  windowBody: { padding: 16 },
  title: { fontSize: 34, fontWeight: '900', fontStyle: 'italic', color: C.ink },
  subtitle: { fontSize: 15, fontWeight: '700', color: C.ink, marginTop: 4 },
  loading: { fontFamily: MONO, fontSize: 12, color: C.ink, marginTop: 18, marginBottom: 6 },
  track: { flexDirection: 'row', gap: 3, padding: 4, backgroundColor: C.white, borderWidth: 2, borderColor: C.shade },
  block: { flex: 1, height: 18 },
  blockOn: { backgroundColor: C.pink },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { ...bevel, flex: 1, alignItems: 'center', paddingVertical: 10, backgroundColor: C.lilac },
  statIcon: { fontSize: 24 },
  statNum: { fontFamily: MONO, fontSize: 26, fontWeight: '700', color: C.ink },
  statLabel: { fontSize: 12, fontWeight: '700', color: C.ink },
  tabBar: { ...bevel, flexDirection: 'row', gap: 6, padding: 5, marginTop: 14, backgroundColor: C.silver },
  tab: { ...bevel, flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: C.silver },
  tabOn: { backgroundColor: C.lime, borderTopColor: C.shade, borderLeftColor: C.shade, borderRightColor: C.white, borderBottomColor: C.white },
  tabText: { fontSize: 13, fontWeight: '800', color: C.ink },
  clear: { ...bevel, alignSelf: 'flex-end', marginTop: 10, marginBottom: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#FFC2E6' },
  hint: { color: C.ink, fontSize: 12, marginBottom: 10 },
  card: { ...bevel, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 10, backgroundColor: C.white },
  cardDone: { backgroundColor: C.silver },
  pressed: { transform: [{ scale: 0.97 }] },
  check: { width: 30, height: 30, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: C.lime },
  tick: { fontSize: 17, fontWeight: '900', color: C.ink },
  task: { flex: 1, fontSize: 16, fontWeight: '700', color: C.ink },
  taskDone: { textDecorationLine: 'line-through', color: C.muted },
  del: { ...bevel, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFC2E6' },
  emptyIcon: { width: '100%', textAlign: 'center', fontSize: 56, lineHeight: 74 },
  emptyText: { textAlign: 'center', fontWeight: '700', color: C.ink, marginTop: 8 },
  footer: { padding: 10, paddingBottom: 24, backgroundColor: C.silver, borderTopWidth: 3, borderTopColor: C.white },
  add: { ...bevel, alignItems: 'center', paddingVertical: 14, backgroundColor: C.pink },
  addText: { fontSize: 17, fontWeight: '900', color: C.ink },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(43,27,90,0.65)' },
  dialog: { ...bevel, backgroundColor: C.silver, padding: 20, width: '100%', maxWidth: 420, alignSelf: 'center' },
  dialogTitle: { fontFamily: MONO, fontSize: 20, fontWeight: '700', color: C.ink, marginBottom: 14 },
  input: { borderWidth: 2, borderColor: C.shade, backgroundColor: C.white, padding: 12, fontSize: 16, color: C.ink },
  btn: { ...bevel, flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: C.silver },
  btnText: { fontWeight: '800', color: C.ink },
});