import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function ApplianceDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { id, name, basePrice, icon } = params;

  const [budget, setBudget] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendBidRequest = async () => {
    if (!budget || parseInt(budget) <= 0) {
      Alert.alert('Error', 'Please enter a valid budget amount');
      return;
    }

    const budgetAmount = parseInt(budget);
    const basePriceAmount = parseInt(basePrice as string);

    if (budgetAmount < basePriceAmount * 0.5) {
      Alert.alert(
        'Low Budget',
        `Your budget is quite low. Base price is ₹${basePrice}. Are you sure you want to continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => submitBidRequest(budgetAmount) },
        ]
      );
      return;
    }

    submitBidRequest(budgetAmount);
  };

  const submitBidRequest = async (budgetAmount: number) => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      const response = await fetch(`${BACKEND_URL}/api/bid-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          appliance_id: id,
          appliance_name: name,
          user_budget: budgetAmount,
        }),
      });

      const data = await response.json();
      if (data.id) {
        router.push({
          pathname: '/bidding/[requestId]',
          params: {
            requestId: data.id,
            applianceName: name as string,
            userBudget: budgetAmount.toString(),
          },
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send bid request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView style={styles.flex} contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Service Details</Text>
            <View style={styles.placeholder} />
          </View>

          <View style={styles.applianceContainer}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>{icon}</Text>
            </View>
            <Text style={styles.applianceName}>{name}</Text>
            <Text style={styles.description}>Professional repair service at your doorstep</Text>
          </View>

          <View style={styles.priceCard}>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Base Service Price</Text>
              <Text style={styles.basePrice}>₹{basePrice}</Text>
            </View>
            <Text style={styles.priceNote}>
              This is the starting price. Final price may vary based on the issue.
            </Text>
          </View>

          <View style={styles.featuresContainer}>
            <Text style={styles.sectionTitle}>What's Included</Text>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              <Text style={styles.featureText}>Expert technicians</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              <Text style={styles.featureText}>Quality parts & tools</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              <Text style={styles.featureText}>30-day service warranty</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              <Text style={styles.featureText}>Same-day service available</Text>
            </View>
          </View>

          <View style={styles.budgetContainer}>
            <Text style={styles.sectionTitle}>Your Budget</Text>
            <Text style={styles.budgetHint}>
              Enter your budget and receive competitive bids from technicians
            </Text>
            <View style={styles.inputContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your budget"
                placeholderTextColor="#6b7280"
                keyboardType="number-pad"
                value={budget}
                onChangeText={setBudget}
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSendBidRequest}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.buttonText}>Send Bid Request</Text>
                <Ionicons name="arrow-forward" size={20} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  applianceContainer: {
    backgroundColor: '#000000',
    alignItems: 'center',
    padding: 32,
    marginBottom: 16,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1f2937',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 48,
  },
  applianceName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  priceCard: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 16,
    color: '#9ca3af',
  },
  basePrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  priceNote: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  featuresContainer: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#d1d5db',
    marginLeft: 12,
  },
  budgetContainer: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#1f2937',
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
  },
  budgetHint: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#2563eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#111111',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2563eb',
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 18,
    color: '#ffffff',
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
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
