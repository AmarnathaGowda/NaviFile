import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppNavigator from './src/navigation/AppNavigator';
import SplashAnimation from './src/components/SplashAnimation';
import { BookmarksProvider } from './src/context/BookmarksContext';

export default function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <BookmarksProvider>
        {/* Splash wraps the phone navigation stack only; the car surfaces
            (CarAppService / CarPlay scene) are native and bypass this tree. */}
        <SplashAnimation>
          <NavigationContainer>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
            <AppNavigator />
          </NavigationContainer>
        </SplashAnimation>
      </BookmarksProvider>
    </SafeAreaProvider>
  );
}
