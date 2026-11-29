// History: all entries with month filter or all time
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { useApp } from '../AppContext';
import { C } from '../theme';
import { Card, Stepper } from '../ui';
import { money, num, prettyMonth, shiftMonth, thisMonth } from '../utils';
import EntryList from './EntryList';

export default function HistoryScreen({ dataVersion }) {
  const { toast } = useApp();
  const [month, setMonth] = useState(thisMonth()); // '' = all time
  const [data, setData] = useState({ entries: [], totals: { days: 0, km: 0, earnings: 0 } });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api('/api/entries' + (month ? '?month=' + month : '')));
    } catch (e) {
      toast(e.message);
    }
  }, [month, toast]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const label = month ? prettyMonth(month) : 'All time';

  return (
    <ScrollView
      contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 24 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
          colors={[C.green]}
          tintColor={C.green}
        />
      }>
      <View style={st.filters}>
        <Stepper
          style={{ flex: 1, justifyContent: 'space-between', paddingVertical: 3, opacity: month ? 1 : 0.6 }}
          label={month ? prettyMonth(month) : 'Choose month'}
          onPrev={() => setMonth(shiftMonth(month || thisMonth(), month ? -1 : 0))}
          onNext={() => setMonth(shiftMonth(month || thisMonth(), month ? 1 : 0))}
          nextDisabled={!!month && month >= thisMonth()}
        />
        <Pressable style={[st.chip, !month && st.chipOn]} onPress={() => setMonth(month ? '' : thisMonth())}>
          <Text style={[st.chipText, !month && { color: C.white }]}>All time</Text>
        </Pressable>
      </View>

      <Card style={{ marginBottom: 14 }}>
        <Text style={st.sumTitle}>{label}</Text>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1.4 }}>
            <Text style={st.sumNum} adjustsFontSizeToFit numberOfLines={1}>
              {money(data.totals.earnings)}
            </Text>
            <Text style={st.sumLabel}>Earned</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.sumNum}>{num(data.totals.km)}</Text>
            <Text style={st.sumLabel}>km</Text>
          </View>
          <View style={{ flex: 0.8 }}>
            <Text style={st.sumNum}>{data.totals.days}</Text>
            <Text style={st.sumLabel}>Days</Text>
          </View>
        </View>
      </Card>

      <EntryList entries={data.entries} emptyText={month ? `No entries in ${label}` : 'No entries yet'} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1.5, borderColor: C.inputBorder, backgroundColor: C.white, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  chipOn: { backgroundColor: C.green, borderColor: C.green },
  chipText: { fontSize: 13, fontWeight: '600', color: C.greenDark },
  sumTitle: { fontSize: 13, fontWeight: '700', color: C.muted, marginBottom: 8 },
  sumNum: { fontSize: 18, fontWeight: '800', color: C.greenDark },
  sumLabel: { fontSize: 11, color: C.muted },
});
