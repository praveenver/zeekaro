import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Alert,
  Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface TechnicianBid {
  id: string;
  technician_name: string;
  rating: number;
  price: number;
  eta_minutes: number;
}

export default function BiddingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { requestId, applianceName, userBudget } = params;

  const [bids, setBids] = useState<TechnicianBid[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBid, setSelectedBid] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    const interval = setInterval(fetchBids, 2000);
    fetchBids();

    return () => clearInterval(interval);
  }, []);

  const fetchBids = async () => {
    try {
      const response = await fetch(
        `${BACKEND_URL}/api/bid-requests/${requestId}/bids`
      );
      const data = await response.json();

      if (data.length > 0) {
        setBids(data);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching bids:', error);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedBid) {
      Alert.alert('Error', 'Please select a technician first');
      return;
    }

    setPlacingOrder(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      const response = await fetch(`${BACKEND_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bid_request_id: requestId,
          bid_id: selectedBid,
        }),
      });

      const data = await response.json();
      if (data.id) {
        router.replace({
          pathname: '/order-confirmation/[orderId]',
          params: { orderId: data.id },
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const BidCard = ({ item }: { item: TechnicianBid }) => {
    const isSelected = selectedBid === item.id;
    const isPriceGood = item.price <= parseInt(userBudget as string);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePress = () => {
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 0.95,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
      setSelectedBid(item.id);
    };

    return (
      <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
        <Animated.View
          style={[
            styles.bidCard,
            isSelected && styles.bidCardSelected,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          {isSelected && (
            <View style={styles.selectedBadge}>
              <Ionicons name="checkmark-circle" size={24} color="#2563eb" />
            </View>
          )}

          <View style={styles.bidHeader}>
            <View style={styles.technicianInfo}>
              <View style={styles.avatarContainer}>
                <Ionicons name="person" size={24} color="#2563eb" />
              </View>
              <View style={styles.technicianDetails}>
                <Text style={styles.technicianName}>{item.technician_name}</Text>
                <View style={styles.ratingContainer}>
                  <Ionicons name="star" size={16} color="#f59e0b" />
                  <Text style={styles.rating}>{item.rating}</Text>
                  <Text style={styles.ratingCount}>(245 reviews)</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.bidDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="cash-outline" size={20} color="#9ca3af" />
              <Text style={styles.detailLabel}>Price</Text>
              <Text style={[styles.price, isPriceGood && styles.priceGood]}>
                ₹{item.price}
              </Text>
            </View>

            <View style={styles.detailItem}>
              <Ionicons name="time-outline" size={20} color="#9ca3af" />
              <Text style={styles.detailLabel}>Arrival</Text>
              <Text style={styles.detailValue}>{item.eta_minutes} mins</Text>
            </View>
          </View>

          {isPriceGood && (
            <View style={styles.goodDealBadge}>
              <Text style={styles.goodDealText}>Within your budget!</Text>
            </View>
          )}
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{applianceName}</Text>
          <Text style={styles.headerSubtitle}>Your budget: ₹{userBudget}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Waiting for technician bids...</Text>
          <Text style={styles.loadingSubtext}>
            Technicians are reviewing your request
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.bidsHeader}>
            <Text style={styles.bidsTitle}>
              {bids.length} Technician{bids.length !== 1 ? 's' : ''} Available
            </Text>
            <Text style={styles.bidsSubtitle}>Select one to place your order</Text>
          </View>

          <FlatList
            data={bids}
            renderItem={({ item }) => <BidCard item={item} />}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.bidsList}
          />

          <View style={styles.bottomContainer}>
            <TouchableOpacity
              style={[
                styles.button,
                (!selectedBid || placingOrder) && styles.buttonDisabled,
              ]}
              onPress={handlePlaceOrder}
              disabled={!selectedBid || placingOrder}
              activeOpacity={0.8}
            >
              {placingOrder ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Place Order</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#000000',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  backButton: {
    padding: 8,
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 16,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
  bidsHeader: {
    padding: 16,
    backgroundColor: '#000000',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  bidsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  bidsSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  bidsList: {
    padding: 16,
    paddingBottom: 100,
  },
  bidCard: {
    backgroundColor: '#000000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#1f2937',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  bidCardSelected: {
    borderColor: '#2563eb',
    backgroundColor: '#0a0a0a',
    shadowOpacity: 0.4,
  },
  selectedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  bidHeader: {
    marginBottom: 16,
  },
  technicianInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1f2937',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  technicianDetails: {
    flex: 1,
  },
  technicianName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 4,
    marginRight: 4,
  },
  ratingCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  bidDetails: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#9ca3af',
    marginLeft: 8,
    flex: 1,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  priceGood: {
    color: '#10b981',
  },
  goodDealBadge: {
    backgroundColor: '#064e3b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 12,
  },
  goodDealText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#000000',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
  },
  button: {
    backgroundColor: '#2563eb',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
