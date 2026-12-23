import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../services/supabase';

export default function AccountScreen({ navigation, theme }) {
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [checking, setChecking] = useState(!!supabase);
  const [busy, setBusy] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [role, setRole] = useState('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  useEffect(() => {
    let active = true;
    setProfile(null);
    setProfileError('');
    if (!userId) return undefined;
    supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setProfileError(error.message);
        else setProfile(data);
      });
    return () => {
      active = false;
    };
  }, [userId, retry]);

  const submit = async () => {
    const mail = email.trim().toLowerCase();
    if (isNew && !name.trim()) return Alert.alert('Apna naam likhein');
    if (!mail.includes('@')) return Alert.alert('Sahi email likhein');
    if (password.length < 8) return Alert.alert('Password kam az kam 8 characters ka ho');

    setBusy(true);
    const { data, error } = isNew
      ? await supabase.auth.signUp({
          email: mail,
          password,
          options: { data: { full_name: name.trim(), role } },
        })
      : await supabase.auth.signInWithPassword({ email: mail, password });
    setBusy(false);

    if (error) return Alert.alert(isNew ? 'Account nahi bana' : 'Login nahi hua', error.message);
    setPassword('');
    if (isNew && !data.session) {
      Alert.alert('Email check karein', 'Email mein diye link se account confirm karein, phir login karein.');
      setIsNew(false);
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) Alert.alert('Logout nahi hua', error.message);
  };

  if (!supabase || checking) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        {checking ? (
          <ActivityIndicator color={theme.primary} />
        ) : (
          <Text style={{ color: theme.text, textAlign: 'center' }}>
            Supabase keys nahi milin. .env.local check karke server dobara chalayein.
          </Text>
        )}
      </View>
    );
  }

  const card = { backgroundColor: theme.surface, borderColor: theme.border };
  const input = [styles.input, { color: theme.text, borderColor: theme.border }];
  const button = [styles.button, { backgroundColor: theme.primary }];
  const chip = (value, label) => (
    <TouchableOpacity
      onPress={() => setRole(value)}
      style={[styles.chip, { borderColor: theme.primary, backgroundColor: role === value ? theme.primary : 'transparent' }]}
    >
      <Text style={{ color: role === value ? '#fff' : theme.primary, fontWeight: '600' }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {session ? (
          <View style={[styles.card, card]}>
            <Text style={[styles.heading, { color: theme.text }]}>
              {profile ? profile.full_name : 'Login ho gaya'}
            </Text>
            <Text style={{ color: theme.secondary }}>{session.user.email}</Text>
            {profile && (
              <Text style={{ color: theme.primary, fontWeight: '600', marginTop: 8 }}>
                {profile.role === 'teacher' ? 'Teacher' : 'Student'}
              </Text>
            )}
            {!!profileError && (
              <TouchableOpacity onPress={() => setRetry((n) => n + 1)}>
                <Text style={{ color: theme.secondary, marginTop: 8 }}>
                  Profile load nahi hui: {profileError}. Dobara koshish ke liye tap karein.
                </Text>
              </TouchableOpacity>
            )}
            {profile && (
              <TouchableOpacity style={[button, { marginTop: 16 }]} onPress={() => navigation.navigate('Classes')}>
                <Text style={styles.buttonText}>Meri classes</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[button, { marginTop: 10 }]} onPress={signOut}>
              <Text style={styles.buttonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.card, card]}>
            <Text style={[styles.heading, { color: theme.text, marginBottom: 12 }]}>
              {isNew ? 'Naya account' : 'Login'}
            </Text>
            {isNew && (
              <>
                <View style={styles.row}>
                  {chip('student', 'Student')}
                  {chip('teacher', 'Teacher')}
                </View>
                <TextInput style={input} placeholder="Poora naam" placeholderTextColor={theme.secondary} value={name} onChangeText={setName} />
              </>
            )}
            <TextInput
              style={input} placeholder="Email" placeholderTextColor={theme.secondary}
              autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
              value={email} onChangeText={setEmail}
            />
            <TextInput
              style={input} placeholder="Password" placeholderTextColor={theme.secondary}
              secureTextEntry autoCapitalize="none" value={password} onChangeText={setPassword}
            />
            <TouchableOpacity style={button} onPress={submit} disabled={busy}>
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>{isNew ? 'Account banayein' : 'Login'}</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.link} onPress={() => setIsNew(!isNew)} disabled={busy}>
              <Text style={{ color: theme.primary }}>
                {isNew ? 'Account pehle se hai? Login' : 'Naya account banayein'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16 },
  heading: { fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 10 },
  button: { borderRadius: 10, padding: 13, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  link: { alignItems: 'center', paddingTop: 14 },
});