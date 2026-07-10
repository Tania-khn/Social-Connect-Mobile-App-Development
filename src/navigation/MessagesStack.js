/**
 * Messages Stack — nested inside the Chats tab.
 * Screens: Messages (conversation list) → Chat (1-on-1)
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import MessagesScreen from '@screens/MessagesScreen';
import ChatScreen from '@screens/ChatScreen';
import {useTheme} from '@contexts/ThemeContext';

const Stack = createNativeStackNavigator();

export default function MessagesStack() {
  const {colors} = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: colors.background},
        headerTitleStyle: {fontWeight: '700', color: colors.text},
        headerTintColor: colors.primary,
        headerShadowVisible: false,
        contentStyle: {backgroundColor: colors.background},
      }}>
      <Stack.Screen
        name="MessagesMain"
        component={MessagesScreen}
        options={{headerShown: false}}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({route}) => ({
          title: route.params?.otherUserName || 'Chat',
          headerBackTitle: 'Back',
        })}
      />
    </Stack.Navigator>
  );
}
