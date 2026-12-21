import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import CalculatorScreen from './src/screens/CalculatorScreen';
import PercentageScreen from './src/screens/PercentageScreen';
import AgeScreen from './src/screens/AgeScreen';
import DiscountScreen from './src/screens/DiscountScreen';
import UnitConverterScreen from './src/screens/UnitConverterScreen';
import CategoriesListScreen from './src/screens/CategoriesListScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const LIGHT = {
  background: '#F5F7FB',
  surface: '#FFFFFF',
  primary: '#3457F5',
  text: '#172033',
  secondary: '#748096',
  border: '#E6EAF1',
};

const DARK = {
  background: '#0B1020',
  surface: '#151D30',
  primary: '#6685FF',
  text: '#F4F6FC',
  secondary: '#A0AAC0',
  border: '#29334A',
};

const categories = [
  { name: 'Calculators', icon: 'calculator-outline', color: '#4777FF' },
  { name: 'Converters', icon: 'swap-horizontal-outline', color: '#13A88A' },
  { name: 'Date & Time', icon: 'calendar-outline', color: '#A16BF5' },
  { name: 'Text Tools', icon: 'document-text-outline', color: '#E69B37' },
  { name: 'QR Tools', icon: 'qr-code-outline', color: '#E36D8D' },
  { name: 'Productivity', icon: 'checkbox-outline', color: '#25A6C7' },
];

const popularTools = [
  { name: 'Basic Calculator', icon: 'calculator-outline', category: 'Calculators', screen: 'Calculator' },
  { name: 'Percentage Calculator', icon: 'stats-chart-outline', category: 'Calculators', screen: 'Percentage' },
  { name: 'Age Calculator', icon: 'person-outline', category: 'Calculators', screen: 'Age' },
  { name: 'Discount Calculator', icon: 'pricetag-outline', category: 'Calculators', screen: 'Discount' },
  { name: 'Unit Converter', icon: 'swap-horizontal-outline', category: 'Converters', screen: 'Units' },
];

function Header({ title, theme }) {
  return (
    <View style={styles.header}>
      <View>
        <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
        <Text style={[styles.heading, { color: theme.text }]}>{title}</Text>
      </View>
      <View style={[styles.logo, { backgroundColor: theme.primary }]}>
        <Ionicons name="apps-outline" size={23} color="#FFFFFF" />
      </View>
    </View>
  );
}

function Page({ theme, children }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

function CenterPage({ theme, icon, title, hint }) {
  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <Ionicons name={icon} size={48} color={theme.primary} />
      <Text style={[styles.heading, { color: theme.text, marginTop: 15 }]}>{title}</Text>
      <Text style={[styles.sectionHint, { color: theme.secondary, marginTop: 8 }]}>{hint}</Text>
    </View>
  );
}

function HomeScreen({ theme, navigation }) {
  const [search, setSearch] = useState('');

  const filteredTools = popularTools.filter((tool) =>
    tool.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Page theme={theme}>
      <Header title="Everything you need." theme={theme} />

      <View style={[styles.hero, { backgroundColor: theme.primary }]}>
        <Text style={styles.heroLabel}>WELCOME TO SMARTTOOLS</Text>
        <Text style={styles.heroTitle}>Your everyday tools, all in one place.</Text>
        <Text style={styles.heroDescription}>
          Simple, smart and useful tools for your daily tasks.
        </Text>
      </View>

      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search-outline" size={20} color={theme.secondary} />
        <TextInput
          placeholder="Search your tools..."
          placeholderTextColor={theme.secondary}
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Categories</Text>
        <Text style={[styles.sectionHint, { color: theme.secondary }]}>Explore tools</Text>
      </View>

      <View style={styles.categoryGrid}>
        {categories.map((category) => (
          <TouchableOpacity
            key={category.name}
            style={[styles.categoryCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => navigation.navigate('Categories')}
          >
            <View style={[styles.categoryIcon, { backgroundColor: category.color + '20' }]}>
              <Ionicons name={category.icon} size={23} color={category.color} />
            </View>
            <Text style={[styles.categoryName, { color: theme.text }]}>{category.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Popular tools</Text>
        <Text style={[styles.sectionHint, { color: theme.secondary }]}>
          {filteredTools.length} tools
        </Text>
      </View>

      {filteredTools.map((tool) => (
        <TouchableOpacity
          key={tool.name}
          style={[styles.toolRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() => navigation.navigate(tool.screen || 'Categories')}
        >
          <Ionicons name={tool.icon} size={23} color={theme.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.toolName, { color: theme.text }]}>{tool.name}</Text>
            <Text style={{ color: theme.secondary, fontSize: 12 }}>{tool.category}</Text>
          </View>
          <Ionicons name="chevron-forward" color={theme.secondary} size={18} />
        </TouchableOpacity>
      ))}

      {filteredTools.length === 0 && (
        <Text style={{ color: theme.secondary, textAlign: 'center', padding: 20 }}>
          No matching tools found.
        </Text>
      )}
    </Page>
  );
}

function CategoriesScreen({ theme }) {
  return (
    <Page theme={theme}>
      <Header title="Explore categories" theme={theme} />
      {categories.map((category) => (
        <View
          key={category.name}
          style={[styles.toolRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name={category.icon} size={25} color={category.color} />
          <Text style={[styles.toolName, { color: theme.text, flex: 1 }]}>{category.name}</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.secondary} />
        </View>
      ))}
      <Text style={[styles.sectionHint, { color: theme.secondary, marginTop: 15 }]}>
        Tools will be added category by category during development.
      </Text>
    </Page>
  );
}

function FavoritesScreen({ theme }) {
  return (
    <CenterPage
      theme={theme}
      icon="heart-outline"
      title="Your favorites"
      hint="Your saved tools will appear here."
    />
  );
}

function HistoryScreen({ theme }) {
  return (
    <CenterPage
      theme={theme}
      icon="time-outline"
      title="Recent activity"
      hint="Your recently used tools will appear here."
    />
  );
}

function SettingsScreen({ theme, isDark, toggleTheme }) {
  return (
    <Page theme={theme}>
      <Header title="Settings" theme={theme} />

      <View style={[styles.settingsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.settingsRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.toolName, { color: theme.text }]}>Dark Mode</Text>
            <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 5 }}>
              Switch between light and dark appearance.
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: '#C5CBD8', true: theme.primary }}
          />
        </View>
      </View>

      <View style={[styles.settingsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.toolName, { color: theme.text }]}>SmartTools</Text>
        <Text style={{ color: theme.secondary, marginTop: 7 }}>Version 1.0.0</Text>
        <Text style={{ color: theme.secondary, marginTop: 7 }}>
          Everyday Tools, One Simple App.
        </Text>
      </View>
    </Page>
  );
}

function MainApp() {
  const [isDark, setIsDark] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadTheme() {
      try {
        const savedTheme = await AsyncStorage.getItem('smarttools-theme');
        setIsDark(savedTheme === 'dark');
      } catch (error) {
        console.log('Theme loading error:', error);
      } finally {
        setLoaded(true);
      }
    }
    loadTheme();
  }, []);

  const toggleTheme = async (value) => {
    setIsDark(value);
    try {
      await AsyncStorage.setItem('smarttools-theme', value ? 'dark' : 'light');
    } catch (error) {
      console.log('Theme saving error:', error);
    }
  };

  if (!loaded) return null;

  const theme = isDark ? DARK : LIGHT;
  const base = isDark ? DarkTheme : DefaultTheme;

  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      notification: theme.primary,
    },
  };

  const icons = {
    Home: 'home-outline',
    Categories: 'grid-outline',
    Favorites: 'heart-outline',
    History: 'time-outline',
    Settings: 'settings-outline',
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack.Navigator>
        <Stack.Screen name="Tabs" options={{ headerShown: false }}>
          {() => (
            <Tab.Navigator
              screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: theme.primary,
                tabBarInactiveTintColor: theme.secondary,
                tabBarStyle: {
                  backgroundColor: theme.surface,
                  borderTopColor: theme.border,
                },
                tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name={icons[route.name]} size={size} color={color} />
                ),
              })}
            >
              <Tab.Screen name="Home">
                {(props) => <HomeScreen {...props} theme={theme} />}
              </Tab.Screen>
              <Tab.Screen name="Categories">
                {(props) => (
                  <CategoriesListScreen
                    {...props}
                    theme={theme}
                    categories={categories}
                    tools={popularTools}
                  />
                )}
              </Tab.Screen>
              <Tab.Screen name="Favorites">
                {(props) => <FavoritesScreen {...props} theme={theme} />}
              </Tab.Screen>
              <Tab.Screen name="History">
                {(props) => <HistoryScreen {...props} theme={theme} />}
              </Tab.Screen>
              <Tab.Screen name="Settings">
                {(props) => (
                  <SettingsScreen {...props} theme={theme} isDark={isDark} toggleTheme={toggleTheme} />
                )}
              </Tab.Screen>
            </Tab.Navigator>
          )}
        </Stack.Screen>
        <Stack.Screen
          name="Calculator"
          options={{
            title: 'Basic Calculator',
            headerStyle: { backgroundColor: theme.surface },
            headerTintColor: theme.text,
            headerShadowVisible: false,
          }}
        >
          {() => <CalculatorScreen theme={theme} />}
        </Stack.Screen>
        <Stack.Screen
          name="Percentage"
          options={{
            title: 'Percentage Calculator',
            headerStyle: { backgroundColor: theme.surface },
            headerTintColor: theme.text,
            headerShadowVisible: false,
          }}
        >
          {() => <PercentageScreen theme={theme} />}
        </Stack.Screen>
        <Stack.Screen
          name="Age"
          options={{
            title: 'Age Calculator',
            headerStyle: { backgroundColor: theme.surface },
            headerTintColor: theme.text,
            headerShadowVisible: false,
          }}
        >
          {() => <AgeScreen theme={theme} />}
        </Stack.Screen>
        <Stack.Screen
          name="Discount"
          options={{
            title: 'Discount Calculator',
            headerStyle: { backgroundColor: theme.surface },
            headerTintColor: theme.text,
            headerShadowVisible: false,
          }}
        >
          {() => <DiscountScreen theme={theme} />}
        </Stack.Screen>
        <Stack.Screen
          name="Units"
          options={{
            title: 'Unit Converter',
            headerStyle: { backgroundColor: theme.surface },
            headerTintColor: theme.text,
            headerShadowVisible: false,
          }}
        >
          {() => <UnitConverterScreen theme={theme} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingBottom: 30 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  brand: { fontSize: 11, fontWeight: '800', letterSpacing: 2, marginBottom: 5 },
  heading: { fontSize: 23, fontWeight: '800' },
  logo: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { borderRadius: 22, padding: 22, marginBottom: 18 },
  heroLabel: { color: '#DCE5FF', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    lineHeight: 33,
    fontWeight: '800',
    marginTop: 12,
  },
  heroDescription: { color: '#E4E9FF', fontSize: 13, lineHeight: 20, marginTop: 10 },
  searchBox: {
    height: 52,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    marginTop: 5,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  sectionHint: { fontSize: 12 },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 23,
  },
  categoryCard: {
    width: '48%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 12,
  },
  categoryIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  categoryName: { fontSize: 13, fontWeight: '700' },
  toolRow: {
    minHeight: 68,
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  toolName: { fontSize: 14, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 25 },
  settingsCard: { borderRadius: 16, padding: 17, borderWidth: 1, marginBottom: 14 },
  settingsRow: { flexDirection: 'row', alignItems: 'center' },
});