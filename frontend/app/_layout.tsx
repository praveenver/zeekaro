import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="appliance/[id]" />
        <Stack.Screen name="bidding/[requestId]" />
        <Stack.Screen name="order-confirmation/[orderId]" />
      </Stack>
    </GestureHandlerRootView>
  );
}
