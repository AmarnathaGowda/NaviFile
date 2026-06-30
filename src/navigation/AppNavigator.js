import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import BrowserScreen from '../screens/BrowserScreen';
import BookmarksScreen from '../screens/BookmarksScreen';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Browser">
      <Stack.Screen
        name="Browser"
        component={BrowserScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Bookmarks"
        component={BookmarksScreen}
        options={{
          title: 'Bookmarks',
          headerTintColor: colors.accentWeb,
        }}
      />
    </Stack.Navigator>
  );
}
