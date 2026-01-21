import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Appliance {
  id: string;
  name: string;
  base_price: number;
  icon: string;
}

export default function DashboardScreen() {
  const router = useRouter();
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    loadUserInfo();
    loadAppliances();
  }, []);

  const loadUserInfo = async () => {
    try {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        setUserName(user.name || 'User');
      }
    } catch (error) {
      console.error('Error loading user info:', error);
    }
  };

  const loadAppliances = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/appliances`);
      const data = await response.json();
      setAppliances(data);
    } catch (error) {
      console.error('Error loading appliances:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAppliancePress = (appliance: Appliance) => {
    router.push({
      pathname: '/appliance/[id]',
      params: {
        id: appliance.id,
        name: appliance.name,
        basePrice: appliance.base_price.toString(),
        icon: appliance.icon,
      },
    });
  };

  const ApplianceCard = ({ item }: { item: Appliance }) => {
    const borderAnim = useRef(new Animated.Value(0)).current;

    const handlePressIn = () => {
      Animated.timing(borderAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
      }).start();
    };

    const handlePressOut = () => {
      Animated.timing(borderAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: false,
      }).start();
    };

    const borderColor = borderAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['#000000', '#60a5fa'],
    });

    return (
      <TouchableOpacity
        onPress={() => handleAppliancePress(item)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.95}
        style={styles.cardWrapper}
      >
        <Animated.View
          style={[
            styles.card,
            {
              borderColor,
            },
          ]}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>{item.icon}</Text>
          </View>
          <Text style={styles.applianceName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.price}>₹{item.base_price}</Text>
          <View style={styles.arrowContainer}>
            <Ionicons name="arrow-forward" size={18} color="#2563eb" />
          </View>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {userName}!</Text>
          <Text style={styles.subgreeting}>What needs repair today?</Text>
        </View>
        <TouchableOpacity style={styles.profileButton}>
          <Ionicons name="person-circle" size={40} color="#2563eb" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={appliances}
        renderItem={({ item }) => <ApplianceCard item={item} />}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
  },
  subgreeting: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  profileButton: {
    padding: 4,
  },
  grid: {
    padding: 12,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardWrapper: {
    width: '48%',
  },
  card: {
    width: '100%',
    height: 180,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#000000',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 28,
  },
  applianceName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
    textAlign: 'center',
    lineHeight: 18,
    height: 36,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4b5563',
  },
  arrowContainer: {
    marginTop: 4,
  },
});
