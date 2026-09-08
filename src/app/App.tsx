/**
 * @format
 */

import '../../global.css';

import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import {
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  View,
  useColorScheme,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from '@app/navigation/RootNavigator';
import { initDatabase } from '@shared/lib/db/client';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    initDatabase()
      .then(() => setDbReady(true))
      .catch(error => {
        console.error('Không thể khởi tạo database:', error);
      });
  }, []);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
        {dbReady ? (
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        ) : (
          <View
            style={styles.flex}
            className="items-center justify-center bg-white dark:bg-black"
          >
            <ActivityIndicator />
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
