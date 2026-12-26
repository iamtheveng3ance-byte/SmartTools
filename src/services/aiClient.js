import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const API_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SESSION_KEY = 'smarttools-ai-session';

async function authRequest(path, body) {
  const res = await fetch(`${BASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: API_KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.msg || data.error_description || data.message || 'Could not start a session.');
  }
  return data;
}

function toSession(d) {
  return {
    accessToken: d.access_token,
    refreshToken: d.refresh_token,
    expiresAt: d.expires_at ? d.expires_at * 1000 : Date.now() + (d.expires_in || 3600) * 1000,
  };
}

async function loadSession() {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

async function saveSession(session) {
  try {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (error) {
    console.log('AI session save error:', error);
  }
}

async function getAccessToken(forceNew = false) {
  if (!BASE_URL || !API_KEY) {
    throw new Error('The assistant is not configured in this build.');
  }

  let session = forceNew ? null : await loadSession();

  if (session && session.expiresAt - Date.now() > 60000) {
    return session.accessToken;
  }

  if (session && session.refreshToken) {
    try {
      session = toSession(
        await authRequest('token?grant_type=refresh_token', { refresh_token: session.refreshToken })
      );
      await saveSession(session);
      return session.accessToken;
    } catch (error) {
      // fall through and create a new anonymous session
    }
  }

  session = toSession(await authRequest('signup', { data: {} }));
  await saveSession(session);
  return session.accessToken;
}

async function callFunction(token, messages) {
  const res = await fetch(`${BASE_URL}/functions/v1/ai-chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: API_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function askAssistant(messages) {
  let token = await getAccessToken();
  let result = await callFunction(token, messages);

  if (result.status === 401) {
    token = await getAccessToken(true);
    result = await callFunction(token, messages);
  }

  if (!result.ok) {
    const error = new Error(result.data.error || 'Something went wrong. Please try again.');
    error.code = result.data.code;
    throw error;
  }
  return result.data.reply;
}import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const API_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SESSION_KEY = 'smarttools-ai-session';

async function authRequest(path, body) {
  const res = await fetch(`${BASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: API_KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.msg || data.error_description || data.message || 'Could not start a session.');
  }
  return data;
}

function toSession(d) {
  return {
    accessToken: d.access_token,
    refreshToken: d.refresh_token,
    expiresAt: d.expires_at ? d.expires_at * 1000 : Date.now() + (d.expires_in || 3600) * 1000,
  };
}

async function loadSession() {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

async function saveSession(session) {
  try {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (error) {
    console.log('AI session save error:', error);
  }
}

async function getAccessToken(forceNew = false) {
  if (!BASE_URL || !API_KEY) {
    throw new Error('The assistant is not configured in this build.');
  }

  let session = forceNew ? null : await loadSession();

  if (session && session.expiresAt - Date.now() > 60000) {
    return session.accessToken;
  }

  if (session && session.refreshToken) {
    try {
      session = toSession(
        await authRequest('token?grant_type=refresh_token', { refresh_token: session.refreshToken })
      );
      await saveSession(session);
      return session.accessToken;
    } catch (error) {
      // fall through and create a new anonymous session
    }
  }

  session = toSession(await authRequest('signup', { data: {} }));
  await saveSession(session);
  return session.accessToken;
}

async function callFunction(token, messages) {
  const res = await fetch(`${BASE_URL}/functions/v1/ai-chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: API_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function askAssistant(messages) {
  let token = await getAccessToken();
  let result = await callFunction(token, messages);

  if (result.status === 401) {
    token = await getAccessToken(true);
    result = await callFunction(token, messages);
  }

  if (!result.ok) {
    const error = new Error(result.data.error || 'Something went wrong. Please try again.');
    error.code = result.data.code;
    throw error;
  }
  return result.data.reply;
}