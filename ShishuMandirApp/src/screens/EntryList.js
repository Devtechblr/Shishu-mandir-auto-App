// List of daily entries + full-size meter photo viewer
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { photoUrl } from '../api';
import { EvAutoDrive } from '../art';
import { C } from '../theme';
import { Btn, Sheet } from '../ui';
import { money, num, prettyDate } from '../utils';

export default function EntryList({ entries, emptyText }) {
  const [open, setOpen] = useState(null);

  if (!entries.length) {
    return (
      <View style={st.empty}>
        <EvAutoDrive width={140} animated={false} faded />
        <Text style={st.emptyText}>{emptyText}</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {entries.map((e) => (
        <Pressable key={e.id} style={({ pressed }) => [st.row, pressed && { opacity: 0.8 }]} onPress={() => setOpen(e)}>
          <Image source={{ uri: photoUrl(e.photo) }} style={st.thumb} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.date} numberOfLines={1}>
              {prettyDate(e.date)}
            </Text>
            <Text style={st.sub}>{num(e.km)} km</Text>
          </View>
          <Text style={st.amt}>{money(e.earnings)}</Text>
        </Pressable>
      ))}

      <Sheet visible={!!open} onClose={() => setOpen(null)}>
        {open && (
          <>
            <Image source={{ uri: photoUrl(open.photo) }} style={st.big} resizeMode="contain" />
            <Text style={st.caption}>
              {prettyDate(open.date)} · {num(open.km)} km · {money(open.earnings)}
            </Text>
            <Btn title="Close" onPress={() => setOpen(null)} />
          </>
        )}
      </Sheet>
    </View>
  );
}

const st = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    padding: 10,
  },
  thumb: { width: 52, height: 52, borderRadius: 12, backgroundColor: C.greenLight },
  date: { fontWeight: '600', fontSize: 14, color: C.greenDeep },
  sub: { fontSize: 12, color: C.muted, marginTop: 2 },
  amt: { fontWeight: '800', color: C.greenDark, fontSize: 15 },
  empty: { alignItems: 'center', paddingVertical: 16, gap: 6 },
  emptyText: { color: C.muted, fontSize: 13, textAlign: 'center' },
  big: { width: '100%', height: 320, borderRadius: 14, backgroundColor: C.greenLight },
  caption: { textAlign: 'center', fontWeight: '600', color: C.greenDeep },
});
