import { Stack } from 'expo-router';
import { View } from 'react-native';

export default function RootLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="appliance/[id]" />
        <Stack.Screen name="bidding/[requestId]" />
        <Stack.Screen name="order-confirmation/[orderId]" />
      </Stack>
    </View>
  );
}
