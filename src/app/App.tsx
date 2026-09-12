/**
 * @format
 */

import '../../global.css';

import { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WelcomeScreen } from '@features/welcome/WelcomeScreen';
import { RootNavigator } from '@app/navigation/RootNavigator';
import { hasSeenWelcome } from '@shared/lib/db/appSettingsRepository';
import { initDatabase } from '@shared/lib/db/client';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);

  const setup = useCallback(() => {
    setDbError(null);
    initDatabase()
      .then(async () => {
        setShowWelcome(!(await hasSeenWelcome()));
        setDbReady(true);
      })
      .catch(error => {
        console.error('Không thể khởi tạo database:', error);
        setDbError(error instanceof Error ? error.message : String(error));
      });
  }, []);

  useEffect(() => {
    setup();
  }, [setup]);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        {dbReady ? (
          showWelcome ? (
            <WelcomeScreen onDone={() => setShowWelcome(false)} />
          ) : (
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
          )
        ) : (
          <View
            style={styles.flex}
            className="items-center justify-center gap-4 bg-white px-6 dark:bg-black"
          >
            {dbError ? (
              <>
                <Text className="text-center font-lato-bold text-red-500">
                  Không thể khởi tạo database
                </Text>
                <Text className="text-center text-neutral-500 dark:text-neutral-400">
                  {dbError}
                </Text>
                <Pressable
                  className="rounded-lg bg-teal-600 px-4 py-2.5"
                  onPress={setup}
                >
                  <Text className="font-lato-bold text-white">Thử lại</Text>
                </Pressable>
              </>
            ) : (
              <ActivityIndicator />
            )}
          </View>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});

export default App;
