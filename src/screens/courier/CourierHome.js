import React, { useEffect, useState, useContext } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  SafeAreaView, // Ditambahkan
  Platform,
} from "react-native";
import { collection, onSnapshot, doc, updateDoc, query, where } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "../../config/firebase";
import { AuthContext } from "../../context/AuthContext";

// Constants (Konsisten dengan styling sebelumnya)
const PRIMARY_COLOR = "#007AFF";
const DANGER_COLOR = "#FF3B30";
const SUCCESS_COLOR = "#34C759";
const BACKGROUND_COLOR = "#F7F7F7";
const CARD_COLOR = "#FFFFFF";
const TEXT_COLOR = "#1C1C1E";
const BORDER_COLOR = "#E5E5E5";
const INFO_COLOR = "#FFC107"; // Warna untuk status menunggu

// Icons
const LogoutIcon = () => <Text style={{ color: DANGER_COLOR, fontWeight: '600' }}>🚪 Logout</Text>;

export default function CourierHome() {
  const { userData } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    // Ambil semua order
    const q = collection(db, "orders");
    
    // Perhatikan: Dalam aplikasi skala nyata, sebaiknya Anda memfilter di Firestore
    // (misalnya, hanya order yang statusnya 'menunggu_kurir' atau courierId adalah UID saat ini).
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setOrders(list);
    });
    return () => unsub();
  }, []);

  /* =========================
      ACTIONS
  ========================= */

  /* Ambil order (menunggu_kurir -> sedang_dikirim) */
  const handleTakeOrder = async (order) => {
    if (!order.location) {
      Alert.alert("Error", "Order ini belum memiliki lokasi yang valid.");
      return;
    }

    Alert.alert(
      "Ambil Order",
      `Apakah Anda yakin ingin mengambil order **${order.buyerName}**?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Ambil",
          style: "default",
          onPress: async () => {
            try {
                const orderRef = doc(db, "orders", order.id);
                await updateDoc(orderRef, {
                    status: "sedang_dikirim",
                    courierId: auth.currentUser.uid,
                    courierName: userData?.name || "",
                });
                Alert.alert("Sukses", "Order berhasil diambil! Selamat mengantar!");
            } catch (e) {
                Alert.alert("Gagal", "Gagal mengambil order. Coba lagi.");
            }
          },
        },
      ]
    );
  };

  /* Selesaikan order (sedang_dikirim -> selesai) */
  const handleCompleteOrder = async (order) => {
    Alert.alert(
      "Selesaikan Pengantaran",
      `Konfirmasi bahwa pesanan **${order.buyerName}** telah **SELESAI** dikirim?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Selesai",
          style: "default",
          onPress: async () => {
            try {
                const orderRef = doc(db, "orders", order.id);
                await updateDoc(orderRef, { status: "selesai" });
                Alert.alert("Sukses", "Order telah selesai dan terkirim!");
            } catch (e) {
                Alert.alert("Gagal", "Gagal menyelesaikan order. Coba lagi.");
            }
          },
        },
      ]
    );
  };

  /* Buka Google Maps */
  const openMaps = (location) => {
    if (!location || typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
      Alert.alert("Error", "Lokasi tidak tersedia");
      return;
    }
    // Format URL untuk Google Maps (menggunakan q untuk pencarian koordinat)
    const url = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
    Linking.openURL(url).catch(err => {
        console.error("Failed to open URL:", err);
        Alert.alert("Error", "Gagal membuka aplikasi Maps.");
    });
  };

  /* =========================
      DATA FILTERING
  ========================= */
  const currentCourierId = auth.currentUser?.uid;
  const waitingOrders = orders.filter((o) => o.status === "menunggu_kurir");
  const myDeliveries = orders.filter(
    (o) => o.status === "sedang_dikirim" && o.courierId === currentCourierId
  );
  const finishedOrders = orders.filter(
    (o) => o.status === "selesai" && o.courierId === currentCourierId
  ).sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate()); // Sort terbaru di atas

  /* =========================
      RENDER COMPONENTS
  ========================= */

  const renderItem = ({ item, index }) => {
    const type = item.status === "menunggu_kurir" ? "waiting" : 
                 item.status === "sedang_dikirim" ? "delivery" : "finished";
    
    let cardStyle = styles.orderCard;
    let btnColor = PRIMARY_COLOR;

    if (type === "waiting") {
        cardStyle = [styles.orderCard, styles.cardWaiting];
        btnColor = SUCCESS_COLOR; // Warna ambil order
    } else if (type === "delivery") {
        cardStyle = [styles.orderCard, styles.cardDelivery];
        btnColor = SUCCESS_COLOR; // Warna selesai
    } else if (type === "finished") {
        cardStyle = [styles.orderCard, styles.cardFinished];
    }


    return (
      <View style={cardStyle}>
        <View style={styles.orderHeader}>
            <Text style={styles.orderNumber}>
                {type === 'waiting' ? 'Siap Antar' : type === 'delivery' ? 'Dalam Pengantaran' : 'Selesai'}
            </Text>
            <Text style={styles.orderQuantity}>💧 {item.jumlahGalon} Galon</Text>
        </View>

        <Text style={styles.buyerName}>👤 {item.buyerName}</Text>
        <Text style={styles.detailText}>📞 {item.buyerPhone || item.buyerEmail}</Text>
        <Text style={styles.detailText}>💵 Bayar: **{item.paymentMethod}**</Text>
        <Text style={[styles.detailText, styles.addressText]}>📍 {item.alamat}</Text>

        {/* Action Buttons */}
        <View style={styles.btnRow}>
            {type === "waiting" && (
                <TouchableOpacity
                    style={[styles.takeBtn, { backgroundColor: btnColor }]}
                    onPress={() => handleTakeOrder(item)}
                >
                    <Text style={styles.btnText}>🛵 AMBIL ORDER</Text>
                </TouchableOpacity>
            )}
            
            {type === "delivery" && (
                <>
                    {item.location && (
                        <TouchableOpacity
                            style={styles.mapBtn}
                            onPress={() => openMaps(item.location)}
                        >
                            <Text style={styles.btnText}>🗺️ Buka Maps</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={[styles.takeBtn, { backgroundColor: SUCCESS_COLOR }]}
                        onPress={() => handleCompleteOrder(item)}
                    >
                        <Text style={styles.btnText}>✅ SELESAI</Text>
                    </TouchableOpacity>
                </>
            )}
            
            {/* Finished orders do not need buttons */}
        </View>
      </View>
    );
  };

  const renderSection = (title, data, emptyMessage) => (
    <View style={styles.sectionContainer}>
      <Text style={styles.sectionTitle}>{title} ({data.length})</Text>
      {data.length === 0 ? (
        <Text style={styles.emptyText}>{emptyMessage}</Text>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          scrollEnabled={false} // Agar bisa di-scroll oleh ScrollView utama
          ListFooterComponent={<View style={{ height: 10 }} />}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={[{ key: 'main' }]} // FlatList dengan satu item agar bisa menampung banyak section
        renderItem={() => (
            <View>
                {/* HEADER */}
                <View style={styles.header}>
                    <Text style={styles.title}>Kurir Dash 🏍️</Text>
                    <TouchableOpacity onPress={() => signOut(auth)}>
                        <LogoutIcon />
                    </TouchableOpacity>
                </View>

                {/* CONTENT SECTIONS */}
                {renderSection(
                    "Order Menunggu",
                    waitingOrders,
                    "🎉 Tidak ada order yang perlu diambil saat ini!"
                )}

                {renderSection(
                    "Pengantaran Saya",
                    myDeliveries,
                    "Belum ada pengantaran aktif."
                )}

                {renderSection(
                    "Riwayat Selesai",
                    finishedOrders,
                    "Belum ada riwayat pengantaran selesai."
                )}
            </View>
        )}
        keyExtractor={() => 'main_content'}
        contentContainerStyle={styles.flatListContent}
      />
    </SafeAreaView>
  );
}

/* =========================
    STYLES
========================= */

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: CARD_COLOR },
  flatListContent: { paddingHorizontal: 20, paddingBottom: 30, backgroundColor: BACKGROUND_COLOR },
  
  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: CARD_COLOR, 
    marginHorizontal: -20, // Tarik ke samping untuk menutupi padding
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  title: { fontSize: 22, fontWeight: "800", color: PRIMARY_COLOR },
  
  // Sections
  sectionContainer: {
    marginTop: 10,
  },
  sectionTitle: { 
    fontSize: 18, 
    fontWeight: "700", 
    marginVertical: 10, 
    color: TEXT_COLOR,
    borderLeftWidth: 4,
    borderLeftColor: PRIMARY_COLOR,
    paddingLeft: 10,
  },
  emptyText: { textAlign: "center", marginTop: 10, color: '#888', fontStyle: 'italic', paddingVertical: 10 },
  
  // Order Card
  orderCard: {
    backgroundColor: CARD_COLOR,
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 6,
    ...Platform.select({
        ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3 },
        android: { elevation: 3 },
    }),
  },
  cardWaiting: { borderLeftColor: PRIMARY_COLOR },
  cardDelivery: { borderLeftColor: INFO_COLOR },
  cardFinished: { borderLeftColor: SUCCESS_COLOR, opacity: 0.8 },
  
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  orderNumber: { fontWeight: "bold", fontSize: 15, color: PRIMARY_COLOR },
  orderQuantity: { fontWeight: "bold", fontSize: 15, color: TEXT_COLOR },
  
  buyerName: { fontWeight: "700", fontSize: 16, color: TEXT_COLOR, marginTop: 5 },
  detailText: { fontSize: 14, color: '#555', marginTop: 3 },
  addressText: { fontStyle: 'italic', marginTop: 5, marginBottom: 5, },
  
  // Buttons
  btnRow: {
    flexDirection: "row",
    marginTop: 15,
    justifyContent: "space-between",
    gap: 10,
  },
  takeBtn: {
    padding: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: "center",
  },
  mapBtn: {
    backgroundColor: PRIMARY_COLOR,
    padding: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: "center",
  },
  btnText: { color: CARD_COLOR, fontWeight: "bold", fontSize: 14 },
});