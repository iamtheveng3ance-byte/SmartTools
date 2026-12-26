import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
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
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { categories, tools } from './src/data/tools';
import { ToolsProvider } from './src/services/ToolsContext';
import { NotebookProvider } from './src/services/NotebookContext';
import { CampusProvider } from './src/services/CampusContext';
import { QuizProvider } from './src/services/QuizContext';
import { LanguageProvider, useLanguage } from './src/services/LanguageContext';
import ToolRow from './src/components/ToolRow';
import CategoriesListScreen from './src/screens/CategoriesListScreen';
import FavoritesListScreen from './src/screens/FavoritesListScreen';
import HistoryListScreen from './src/screens/HistoryListScreen';
import CalculatorScreen from './src/screens/CalculatorScreen';
import PercentageScreen from './src/screens/PercentageScreen';
import AgeScreen from './src/screens/AgeScreen';
import DiscountScreen from './src/screens/DiscountScreen';
import UnitConverterScreen from './src/screens/UnitConverterScreen';
import WordCounterScreen from './src/screens/WordCounterScreen';
import CaseConverterScreen from './src/screens/CaseConverterScreen';
import StopwatchScreen from './src/screens/StopwatchScreen';
import CountdownScreen from './src/screens/CountdownScreen';
import PasswordScreen from './src/screens/PasswordScreen';
import QRGeneratorScreen from './src/screens/QRGeneratorScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TipScreen from './src/screens/TipScreen';
import LoanScreen from './src/screens/LoanScreen';
import NotesScreen from './src/screens/NotesScreen';
import NotebooksScreen from './src/screens/NotebooksScreen';
import CollageScreen from './src/screens/CollageScreen';
import StudioScreen from './src/screens/StudioScreen';
import CampusScreen from './src/screens/CampusScreen';
import SubjectDetailScreen from './src/screens/SubjectDetailScreen';
import AttendanceScreen from './src/screens/AttendanceScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import SyllabusScreen from './src/screens/SyllabusScreen';
import AssignmentsScreen from './src/screens/AssignmentsScreen';
import AssignmentDetailScreen from './src/screens/AssignmentDetailScreen';
import QuizzesScreen from './src/screens/QuizzesScreen';
import QuizEditorScreen from './src/screens/QuizEditorScreen';
import QuizResultsScreen from './src/screens/QuizResultsScreen';
import QuizAttemptScreen from './src/screens/QuizAttemptScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import AssistantScreen from './src/screens/AssistantScreen';
import NotebookNotesScreen from './src/screens/NotebookNotesScreen';
import NoteEditorScreen from './src/screens/NoteEditorScreen';
import ImageToPdfScreen from './src/screens/ImageToPdfScreen';
import DocumentScannerScreen from './src/screens/DocumentScannerScreen';
import PdfManagerScreen from './src/screens/PdfManagerScreen';
import AccountScreen from './src/screens/AccountScreen';
import ClassesScreen from './src/screens/ClassesScreen';
import ClassScreen from './src/screens/ClassScreen';
import StudyScreen from './src/screens/StudyScreen';
import OnlineQuizScreen from './src/screens/OnlineQuizScreen';
import OnlineMarkingScreen from './src/screens/OnlineMarkingScreen';
import AnalyticsScreen from './src/screens/AnalyticsScreen';
import AlertsScreen from './src/screens/AlertsScreen';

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

const TOOL_SCREENS = [
  { name: 'Calculator', title: 'Basic Calculator', Component: CalculatorScreen },
  { name: 'Percentage', title: 'Percentage Calculator', Component: PercentageScreen },
  { name: 'Age', title: 'Age Calculator', Component: AgeScreen },
  { name: 'Discount', title: 'Discount Calculator', Component: DiscountScreen },
  { name: 'Units', title: 'Unit Converter', Component: UnitConverterScreen },
  { name: 'WordCounter', title: 'Word Counter', Component: WordCounterScreen },
  { name: 'CaseConverter', title: 'Case Converter', Component: CaseConverterScreen },
  { name: 'Stopwatch', title: 'Stopwatch', Component: StopwatchScreen },
  { name: 'Countdown', title: 'Countdown Timer', Component: CountdownScreen },
  { name: 'Password', title: 'Password Generator', Component: PasswordScreen },
  { name: 'QRGenerator', title: 'QR Generator', Component: QRGeneratorScreen },
  { name: 'Tip', title: 'Tip Calculator', Component: TipScreen },
  { name: 'Loan', title: 'Loan EMI Calculator', Component: LoanScreen },
  { name: 'Notes', title: 'Notes & To-Do', Component: NotesScreen },
  { name: 'Notebooks', title: 'Digital Notebook', Component: NotebooksScreen },
  { name: 'Collage', title: 'Collage Maker', Component: CollageScreen },
  { name: 'Studio', title: 'Smart Studio', Component: StudioScreen },
  { name: 'Study', title: 'Study', Component: StudyScreen },
  { name: 'Campus', title: 'Smart Campus', Component: CampusScreen },
  { name: 'Account', title: 'My Account', Component: AccountScreen },
  { name: 'Classes', title: 'Meri Classes', Component: ClassesScreen },
  { name: 'Class', title: 'Class', Component: ClassScreen },
  { name: 'OnlineQuiz', title: 'Online Quiz', Component: OnlineQuizScreen },
  { name: 'OnlineMarking', title: 'Marking', Component: OnlineMarkingScreen },
  { name: 'Analytics', title: 'Analytics', Component: AnalyticsScreen },
  { name: 'Alerts', title: 'Alerts', Component: AlertsScreen },
  { name: 'SubjectDetail', title: 'Subject', Component: SubjectDetailScreen },
  { name: 'Attendance', title: 'Attendance', Component: AttendanceScreen },
  { name: 'Reports', title: 'Attendance Reports', Component: ReportsScreen },
  { name: 'Syllabus', title: 'Syllabus', Component: SyllabusScreen },
  { name: 'Assignments', title: 'Assignments', Component: AssignmentsScreen },
  { name: 'AssignmentDetail', title: 'Assignment', Component: AssignmentDetailScreen },
  { name: 'Quizzes', title: 'Quizzes', Component: QuizzesScreen },
  { name: 'QuizEditor', title: 'Quiz', Component: QuizEditorScreen },
  { name: 'QuizResults', title: 'Quiz Results', Component: QuizResultsScreen },
  { name: 'QuizAttempt', title: 'Attempt', Component: QuizAttemptScreen },
  { name: 'Scanner', title: 'QR & Barcode Scanner', Component: ScannerScreen },
    { name: 'Assistant', title: 'AI Assistant', Component: AssistantScreen },
  { name: 'NotebookNotes', title: 'Notebook', Component: NotebookNotesScreen },
  { name: 'NoteEditor', title: 'Note', Component: NoteEditorScreen },
  { name: 'ImageToPdf', title: 'Image to PDF', Component: ImageToPdfScreen },
  { name: 'DocScanner', title: 'Document Scanner', Component: DocumentScannerScreen },
  { name: 'PdfManager', title: 'PDF Manager', Component: PdfManagerScreen },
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
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

function HomeScreen({ theme, navigation }) {
  const { t, tx } = useLanguage();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  // Search matches both the English and the translated names.
  const filteredTools = tools.filter((tool) =>
    (
      tool.name +
      ' ' +
      tx('tool.' + tool.name, tool.name) +
      ' ' +
      tool.category +
      ' ' +
      tx('cat.' + tool.category, tool.category)
    )
      .toLowerCase()
      .includes(query)
  );

  return (
    <Page theme={theme}>
      <Header title={t('home.heading')} theme={theme} />

      <View style={[styles.hero, { backgroundColor: theme.primary }]}>
        <Text style={styles.heroLabel}>{t('home.welcomeLabel')}</Text>
        <Text style={styles.heroTitle}>{t('home.heroTitle')}</Text>
        <Text style={styles.heroDescription}>{t('home.heroDesc')}</Text>
      </View>

      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search-outline" size={20} color={theme.secondary} />
        <TextInput
          placeholder={t('home.search')}
          placeholderTextColor={theme.secondary}
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('home.categories')}</Text>
        <Text style={[styles.sectionHint, { color: theme.secondary }]}>{t('home.explore')}</Text>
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
            <Text style={[styles.categoryName, { color: theme.text }]}>
              {tx('cat.' + category.name, category.name)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('home.allTools')}</Text>
        <Text style={[styles.sectionHint, { color: theme.secondary }]}>
          {t('home.toolsCount', { count: filteredTools.length })}
        </Text>
      </View>

      {filteredTools.map((tool) => (
        <ToolRow key={tool.name} tool={tool} theme={theme} navigation={navigation} />
      ))}

      {filteredTools.length === 0 && (
        <Text style={{ color: theme.secondary, textAlign: 'center', padding: 20 }}>
          {t('home.noMatch')}
        </Text>
      )}
    </Page>
  );
}

const TAB_ICONS = {
  Home: 'home-outline',
  Categories: 'grid-outline',
  Favorites: 'heart-outline',
  History: 'time-outline',
  Settings: 'settings-outline',
};

function Tabs({ theme, isDark, toggleTheme }) {
  const { t } = useLanguage();
  return (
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
          <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" options={{ title: t('tab.Home') }}>
        {(props) => <HomeScreen {...props} theme={theme} />}
      </Tab.Screen>
      <Tab.Screen name="Categories" options={{ title: t('tab.Categories') }}>
        {(props) => <CategoriesListScreen {...props} theme={theme} />}
      </Tab.Screen>
      <Tab.Screen name="Favorites" options={{ title: t('tab.Favorites') }}>
        {(props) => <FavoritesListScreen {...props} theme={theme} />}
      </Tab.Screen>
      <Tab.Screen name="History" options={{ title: t('tab.History') }}>
        {(props) => <HistoryListScreen {...props} theme={theme} />}
      </Tab.Screen>
      <Tab.Screen name="Settings" options={{ title: t('tab.Settings') }}>
        {(props) => (
          <SettingsScreen {...props} theme={theme} isDark={isDark} toggleTheme={toggleTheme} />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function MainApp() {
  const { tx } = useLanguage();
  const [isDark, setIsDark] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [onboarded, setOnboarded] = useState(true);

  useEffect(() => {
    async function loadTheme() {
      try {
        const savedTheme = await AsyncStorage.getItem('smarttools-theme');
        setIsDark(savedTheme === 'dark');
        const seen = await AsyncStorage.getItem('smarttools-onboarded');
        setOnboarded(seen === 'yes');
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

  const finishOnboarding = async () => {
    setOnboarded(true);
    try {
      await AsyncStorage.setItem('smarttools-onboarded', 'yes');
    } catch (error) {
      console.log('Onboarding save error:', error);
    }
  };

  if (!onboarded) {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <OnboardingScreen theme={theme} onFinish={finishOnboarding} />
      </>
    );
  }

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

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack.Navigator>
        <Stack.Screen name="Tabs" options={{ headerShown: false }}>
          {() => <Tabs theme={theme} isDark={isDark} toggleTheme={toggleTheme} />}
        </Stack.Screen>
        {TOOL_SCREENS.map(({ name, title, Component }) => (
          <Stack.Screen
            key={name}
            name={name}
            options={{
              title: tx('tool.' + title, tx('title.' + title, title)),
              headerStyle: { backgroundColor: theme.surface },
              headerTintColor: theme.text,
              headerShadowVisible: false,
            }}
          >
            {(props) => <Component {...props} theme={theme} />}
          </Stack.Screen>
        ))}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <ToolsProvider>
          <NotebookProvider>
            <CampusProvider>
              <QuizProvider>
                <MainApp />
              </QuizProvider>
            </CampusProvider>
          </NotebookProvider>
        </ToolsProvider>
      </LanguageProvider>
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
  toolName: { fontSize: 14, fontWeight: '700' },
  settingsCard: { borderRadius: 16, padding: 17, borderWidth: 1, marginBottom: 14 },
  settingsRow: { flexDirection: 'row', alignItems: 'center' },
});