import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert, 
  Linking, 
  SafeAreaView, 
  ScrollView, 
  Platform 
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase";

// Constants (Konsisten dengan styling sebelumnya)
const PRIMARY_COLOR = "#007AFF";
const SUCCESS_COLOR = "#34C759";
const DANGER_COLOR = "#FF3B30";
const BACKGROUND_COLOR = "#F7F7F7";
const CARD_COLOR = "#FFFFFF";
const TEXT_COLOR = "#1C1C1E";
const BORDER_COLOR = "#E5E5E5";

export default function CourierOrderDetail({ route, navigation }) {
  const { orderId } = route.params;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- Fetch Order Data ---
  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const docRef = doc(db, "orders", orderId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setOrder(docSnap.data());
        } else {
          Alert.alert("Error", "Order tidak ditemukan");
          navigation.goBack();
        }
      } catch (err) {
        Alert.alert("Error", "Gagal memuat detail order.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId, navigation]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Memuat Detail Order...</Text>
      </View>
    );
  }
  
  if (!order) return null; // Should be covered by loading state

  // Koordinat lokasi pembeli
  const { latitude, longitude } = order.location || { latitude: -6.200000, longitude: 106.816666 };

  // --- Actions ---
  const openGoogleMaps = () => {
    if (!order.location) {
        Alert.alert("Error", "Lokasi tidak tersedia");
        return;
    }
    // Menggunakan q=latitude,longitude untuk navigasi
    const url = Platform.select({
        ios: `maps://app?daddr=${latitude},${longitude}&dirflg=d`,
        android: `google.navigation:q=${latitude},${longitude}`,
    });
    Linking.openURL(url).catch(err => {
        Alert.alert("Error", "Gagal membuka aplikasi Maps. Pastikan aplikasi Google Maps terinstal.");
        console.error("Failed to open URL:", err);
    });
  };

  const markAsDelivered = async () => {
    Alert.alert(
        "Konfirmasi Selesai",
        `Yakin pesanan ${order.buyerName} sudah diterima dan selesai diantar?`,
        [
            { text: "Batal", style: "cancel" },
            {
                text: "Selesai",
                style: "default",
                onPress: async () => {
                    try {
                        await updateDoc(doc(db, "orders", orderId), {
                            status: "selesai",
                        });
                        Alert.alert("Berhasil", "Order telah selesai dan dicatat!");
                        navigation.goBack();
                    } catch (err) {
                        Alert.alert("Error", err.message || "Gagal menandai order selesai.");
                    }
                }
            }
        ]
    );
  };

  const isCompleted = order.status === 'selesai';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        
        <View style={styles.header}>
            <Text style={styles.title}>Detail Pengantaran</Text>
            <Text style={[styles.statusBadge, isCompleted ? styles.statusSelesai : styles.statusDiproses]}>
                {isCompleted ? "SELESAI" : "DALAM PENGIRIMAN"}
            </Text>
        </View>

        {/* Card Detail Order */}
        <View style={styles.card}>
            <Text style={styles.cardTitle}>Informasi Pesanan</Text>
            <View style={styles.infoRow}>
                <Text style={styles.label}>Nama Pembeli:</Text>
                <Text style={styles.value}>{order.buyerName}</Text>
            </View>
            <View style={styles.infoRow}>
                <Text style={styles.label}>Nomor HP:</Text>
                <Text style={styles.value}>{order.buyerPhone || '-'}</Text>
            </View>
            <View style={styles.infoRow}>
                <Text style={styles.label}>Jumlah Galon:</Text>
                <Text style={styles.valueQuantity}>💧 {order.jumlahGalon}</Text>
            </View>
            <View style={styles.infoRow}>
                <Text style={styles.label}>Pembayaran:</Text>
                <Text style={styles.valuePayment}>{order.paymentMethod}</Text>
            </View>
            <View style={styles.addressContainer}>
                <Text style={styles.label}>Alamat Lengkap:</Text>
                <Text style={styles.addressValue}>{order.alamat}</Text>
            </View>
        </View>

        {/* Card Peta Lokasi */}
        <View style={styles.card}>
            <Text style={styles.cardTitle}>Lokasi Pengantaran</Text>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude,
                longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              }}
              pitchEnabled={false} // Kurir tidak perlu memutar peta
              rotateEnabled={false}
              scrollEnabled={!isCompleted}
              zoomEnabled={!isCompleted}
            >
              <Marker 
                coordinate={{ latitude, longitude }} 
                title="Lokasi Pembeli" 
                pinColor={isCompleted ? SUCCESS_COLOR : DANGER_COLOR}
              />
            </MapView>
            
            <TouchableOpacity style={styles.mapsBtn} onPress={openGoogleMaps} disabled={isCompleted}>
              <Text style={styles.mapsText}>🧭 Buka di Google Maps</Text>
            </TouchableOpacity>
        </View>

        {/* Tombol Aksi (hanya muncul jika belum selesai) */}
        {!isCompleted && (
            <TouchableOpacity style={styles.deliverBtn} onPress={markAsDelivered}>
              <Text style={styles.deliverText}>✅ TANDAI SELESAI KIRIM</Text>
            </TouchableOpacity>
        )}
        
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BACKGROUND_COLOR },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: BACKGROUND_COLOR },
  loadingText: { fontSize: 16, color: '#888' },
  container: { padding: 20 },
  
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  title: { fontSize: 22, fontWeight: "800", color: TEXT_COLOR },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    fontWeight: 'bold',
    fontSize: 12,
    color: CARD_COLOR,
  },
  statusDiproses: { backgroundColor: PRIMARY_COLOR },
  statusSelesai: { backgroundColor: SUCCESS_COLOR },

  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    ...Platform.select({
        ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3 },
        android: { elevation: 3 },
    }),
  },
  cardTitle: { 
    fontSize: 17, 
    fontWeight: "700", 
    marginBottom: 10, 
    color: PRIMARY_COLOR,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingBottom: 5,
  },
  
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: BACKGROUND_COLOR,
    paddingBottom: 5,
  },
  label: { fontWeight: "600", color: '#555' },
  value: { fontWeight: "700", color: TEXT_COLOR, maxWidth: '60%' },
  valueQuantity: { fontWeight: "800", color: DANGER_COLOR, fontSize: 16 },
  valuePayment: { fontWeight: "800", color: SUCCESS_COLOR, fontSize: 16 },

  addressContainer: { marginTop: 10 },
  addressValue: { fontSize: 15, color: TEXT_COLOR, fontStyle: 'italic', marginTop: 5, backgroundColor: BACKGROUND_COLOR, padding: 8, borderRadius: 5 },

  // Map Styles
  map: { 
    width: "100%", 
    height: 300, 
    marginVertical: 10, 
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  
  // Button Styles
  mapsBtn: { 
    backgroundColor: PRIMARY_COLOR, 
    padding: 15, 
    borderRadius: 10, 
    alignItems: "center", 
    marginBottom: 10 
  },
  mapsText: { color: CARD_COLOR, fontWeight: "bold", fontSize: 16 },
  
  deliverBtn: { 
    backgroundColor: SUCCESS_COLOR, 
    padding: 15, 
    borderRadius: 10, 
    alignItems: "center",
    marginTop: 10,
    ...Platform.select({
        ios: { shadowColor: SUCCESS_COLOR, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.4, shadowRadius: 5 },
        android: { elevation: 8 },
    }),
  },
  deliverText: { color: CARD_COLOR, fontWeight: "bold", fontSize: 18 },
});