import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, RefreshControl, ScrollView, Share, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampus } from '../services/CampusContext';
import { supabase } from '../services/supabase';
import { useLanguage } from '../services/LanguageContext';

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

export default function ClassesScreen({ navigation, theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { subjects, studentsOf } = useCampus();
  const [role, setRole] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [roll, setRoll] = useState('');

  const load = useCallback(async () => {
    if (!supabase) {
      setError(t('account.noSupabase'));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data: auth } = await supabase.auth.getSession();
    const userId = auth.session?.user.id;
    if (!userId) {
      setError(t('classes.loginFirst'));
      setLoading(false);
      return;
    }
    const [profile, list] = await Promise.all([
      supabase.from('profiles').select('role').eq('id', userId).single(),
      supabase
        .from('classes')
        .select('id, name, code, section, join_code, local_subject_id, enrollments(id, full_name, roll_no, status)')
        .order('created_at', { ascending: false }),
    ]);
    const failed = profile.error || list.error;
    if (failed) setError(failed.message);
    else {
      setRole(profile.data.role);
      setClasses(list.data);
    }
    setLoading(false);
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  // Har server action: chalao, error dikhao, list dobara lo
  const run = async (request, onDone) => {
    if (busy) return;
    setBusy(true);
    const { error: failed } = await request();
    setBusy(false);
    if (failed) {
      const message = failed.message.includes('one_approved_roll')
        ? t('classes.duplicateRoll')
        : failed.message;
      return Alert.alert(t('classes.actionFailed'), message);
    }
    onDone?.();
    load();
  };

  const publish = (subject) =>
    run(() =>
      supabase.from('classes').insert({
        name: subject.name,
        code: subject.code,
        section: subject.section,
        local_subject_id: subject.id,
      })
    );

  const approve = (enrollment) =>
    run(() => supabase.from('enrollments').update({ status: 'approved' }).eq('id', enrollment.id));

  const confirm = (title, message, action) =>
    Alert.alert(title, message, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('yes'), style: 'destructive', onPress: action },
    ]);

  const join = () => {
    if (!code.trim() || !roll.trim()) return Alert.alert(t('classes.joinRequired'));
    run(
      () => supabase.rpc('join_class', { p_code: code, p_roll: roll }),
      () => {
        setCode('');
        setRoll('');
        Alert.alert(t('classes.requestSent'), t('classes.waitApproval'));
      }
    );
  };

  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }];
  const input = [styles.input, { color: theme.text, borderColor: theme.border }];
  const title = [styles.title, { color: theme.text }];
  const muted = { color: theme.secondary };
  const link = { color: theme.primary, fontWeight: '600' };
  const offline = subjects.filter((s) => !classes.some((c) => c.local_subject_id === s.id));

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      {!!error && (
        <View style={card}>
          <Text style={{ color: theme.text }}>{error}</Text>
          <TouchableOpacity onPress={load} style={styles.action}>
            <Text style={link}>{t('online.retryHint')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {!error && role === 'student' && (
        <>
          <View style={card}>
            <Text style={title}>{t('classes.join')}</Text>
            <TextInput
              style={input} placeholder={t('classes.code')} placeholderTextColor={theme.secondary}
              autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={setCode}
            />
            <TextInput
              style={input} placeholder={t('campus.student.roll')} placeholderTextColor={theme.secondary}
              value={roll} onChangeText={setRoll}
            />
            <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={join} disabled={busy}>
              <Text style={styles.buttonText}>{t('classes.sendRequest')}</Text>
            </TouchableOpacity>
          </View>
          {classes.map((c) => (
            <View key={c.id} style={card}>
              <Text style={title}>{c.name}</Text>
              <Text style={muted}>{[c.code, c.section].filter(Boolean).join(' · ')}</Text>
              {c.enrollments.map((e) => (
                <Text key={e.id} style={[link, { marginTop: 6 }]}>
                  {t('classes.rollStatus', { roll: e.roll_no, status: e.status === 'approved' ? t('classes.approved') : t('classes.approvalPending') })}
                </Text>
              ))}
              {c.enrollments.some((e) => e.status === 'approved') && (
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: theme.primary }]}
                  onPress={() => navigation.navigate('Class', { classId: c.id })}
                >
                  <Text style={styles.buttonText}>{t('classes.openClass')}</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </>
      )}

      {!error && role === 'teacher' && (
        <>
          {classes.map((c) => {
            const local = studentsOf(c.local_subject_id);
            return (
              <View key={c.id} style={card}>
                <Text style={title}>{c.name}</Text>
                <Text style={muted}>{[c.code, c.section].filter(Boolean).join(' · ')}</Text>
                <Text selectable style={[styles.code, { color: theme.primary }]}>{c.join_code}</Text>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: theme.primary, marginBottom: 10 }]}
                  onPress={() => navigation.navigate('Class', { classId: c.id })}
                >
                  <Text style={styles.buttonText}>{t('classes.openClassData')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => Share.share({ message: `${c.name} ka class code: ${c.join_code}` })}
                >
                  <Text style={link}>{t('classes.shareCode')}</Text>
                </TouchableOpacity>

                {c.enrollments.map((e) => {
                  const match = local.find((s) => same(s.rollNo, e.roll_no));
                  return (
                    <View key={e.id} style={[styles.request, { borderColor: theme.border }]}>
                      <Text style={{ color: theme.text }}>{e.roll_no} · {e.full_name}</Text>
                      <Text style={muted}>
                        {match ? t('classes.localStudent', { name: match.name }) : t('classes.rollNotOnDevice')}
                      </Text>
                      <View style={styles.row}>
                        {e.status === 'pending' ? (
                          <TouchableOpacity onPress={() => approve(e)} disabled={busy}>
                            <Text style={link}>{t('classes.approve')}</Text>
                          </TouchableOpacity>
                        ) : (
                          <Text style={muted}>{t('classes.approved')}</Text>
                        )}
                        <TouchableOpacity
                          disabled={busy}
                          onPress={() =>
                            confirm(t('classes.removeStudentTitle'), e.full_name, () =>
                              run(() => supabase.from('enrollments').delete().eq('id', e.id))
                            )
                          }
                        >
                          <Text style={muted}>{e.status === 'pending' ? t('classes.reject') : t('remove')}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                <TouchableOpacity
                  style={styles.action}
                  onPress={() =>
                    confirm(t('classes.deleteOnlineTitle'), t('classes.deleteOnlineBody'), () =>
                      run(() => supabase.from('classes').delete().eq('id', c.id))
                    )
                  }
                >
                  <Text style={muted}>{t('classes.deleteOnline')}</Text>
                </TouchableOpacity>
              </View>
            );
          })}

          {offline.map((s) => (
            <View key={s.id} style={card}>
              <Text style={title}>{s.name}</Text>
              <Text style={muted}>{t('classes.offlineOnly')}</Text>
              <TouchableOpacity onPress={() => publish(s)} disabled={busy} style={styles.action}>
                <Text style={link}>{t('classes.publishOnline')}</Text>
              </TouchableOpacity>
            </View>
          ))}
          {!loading && subjects.length === 0 && classes.length === 0 && (
            <Text style={muted}>{t('analytics.noSubject')}</Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 8 },
  button: { borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: '600' },
  code: { fontSize: 24, fontWeight: '800', letterSpacing: 2, marginVertical: 8 },
  request: { borderTopWidth: 1, marginTop: 12, paddingTop: 10 },
  row: { flexDirection: 'row', gap: 24, marginTop: 8 },
  action: { marginTop: 12 },
});