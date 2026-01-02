import React, { useState, useContext, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
  ScrollView,
  Modal,
  SafeAreaView, // Ditambahkan
  Platform, // Ditambahkan
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import { addDoc, collection, serverTimestamp, doc, getDoc, GeoPoint, onSnapshot } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import { AuthContext } from "../../context/AuthContext";
import { signOut } from "firebase/auth";

// Constants (Konsisten dengan styling AdminDashboard sebelumnya)
const PRIMARY_COLOR = "#007AFF";
const DANGER_COLOR = "#FF3B30";
const SUCCESS_COLOR = "#34C759";
const BACKGROUND_COLOR = "#F7F7F7";
const CARD_COLOR = "#FFFFFF";
const TEXT_COLOR = "#1C1C1E";
const BORDER_COLOR = "#E5E5E5";

// Icons
const LogoutIcon = () => <Text style={{ color: DANGER_COLOR, fontWeight: '600' }}>🚪 Logout</Text>;

export default function OrderScreen({ navigation }) {
  const { userData } = useContext(AuthContext);

  const [name, setName] = useState(userData?.name || "");
  const [phone, setPhone] = useState(userData?.phone || "");
  const [jumlah, setJumlah] = useState("");
  const [alamat, setAlamat] = useState("");
  const [payment, setPayment] = useState("COD");
  const [loading, setLoading] = useState(false);
  const [rekening, setRekening] = useState("");
  const [location, setLocation] = useState(null);
  const [region, setRegion] = useState(null);

  const [myOrders, setMyOrders] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  /* =========================
      DATA FETCHING & INIT
  ========================= */

  // Ambil nomor rekening dari Firestore
  useEffect(() => {
    const fetchPayment = async () => {
      const docRef = doc(db, "settings", "payment");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setRekening(docSnap.data().onlinePayment || "");
      }
    };
    fetchPayment();
  }, []);

  // Ambil lokasi user
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Izin lokasi ditolak", "Aplikasi memerlukan izin lokasi untuk menentukan titik antar.");
        return;
      }
      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      setRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    })();
  }, []);

  // Ambil daftar pesanan user
  useEffect(() => {
    const ordersCollectionRef = collection(db, "orders");
    const unsubscribe = onSnapshot(ordersCollectionRef, (snapshot) => {
      const orders = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(order => order.buyerId === auth.currentUser?.uid)
        .sort((a, b) => b.createdAt - a.createdAt); // Urutkan terbaru dulu
      setMyOrders(orders);
    });
    return () => unsubscribe();
  }, []);

  /* =========================
      ACTIONS
  ========================= */

  // Logout
  const handleLogout = async () => {
    Alert.alert("Logout", "Yakin ingin logout?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await signOut(auth);
        },
      },
    ]);
  };

  // Order
  const handleOrder = async () => {
    if (!name || !phone || !jumlah || !alamat || !location) {
      Alert.alert("Error", "Semua field wajib diisi dan lokasi harus tersedia");
      return;
    }
    if (Number(jumlah) <= 0) {
        Alert.alert("Error", "Jumlah galon harus lebih dari 0");
        return;
    }

    try {
      setLoading(true);

      await addDoc(collection(db, "orders"), {
        buyerId: auth.currentUser.uid,
        buyerName: name,
        buyerPhone: phone,
        buyerEmail: auth.currentUser.email,
        jumlahGalon: Number(jumlah),
        alamat,
        paymentMethod: payment,
        location: new GeoPoint(location.latitude, location.longitude),
        status: "menunggu_kurir",
        createdAt: serverTimestamp(),
      });

      Alert.alert("Berhasil", "Pesanan berhasil dibuat. Kami akan segera mencarikan kurir.");

      setJumlah("");
      setAlamat("");
      setPayment("COD");
    } catch (error) {
      console.error("Error creating order:", error);
      Alert.alert("Error", error.message || "Gagal membuat pesanan.");
    } finally {
      setLoading(false);
    }
  };
  
  /* =========================
      RENDER COMPONENTS
  ========================= */
  
  // Komponen Tombol Pembayaran yang dimodernisasi
  function PaymentButton({ title, active, onPress }) {
    return (
      <TouchableOpacity
        style={[styles.payBtn, active && styles.payActive]}
        onPress={onPress}
      >
        <Text style={active ? styles.payTextActive : styles.payText}>{title}</Text>
      </TouchableOpacity>
    );
  }

  // Komponen Card Pesanan
  const renderOrderItem = (order, index) => {
    let statusStyle;
    let statusText;
    
    switch (order.status) {
      case "menunggu_kurir":
        statusStyle = styles.statusPending;
        statusText = "Menunggu Kurir";
        break;
      case "diproses":
        statusStyle = styles.statusProcessing;
        statusText = "Sedang Diproses Kurir";
        break;
      case "selesai":
        statusStyle = styles.statusCompleted;
        statusText = "Selesai";
        break;
      case "dibatalkan":
        statusStyle = styles.statusCancelled;
        statusText = "Dibatalkan";
        break;
      default:
        statusStyle = styles.statusPending;
        statusText = order.status;
    }

    return (
      <View key={order.id} style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <Text style={styles.orderTitle}>Pesanan #{myOrders.length - index}</Text>
          <Text style={[styles.orderStatus, statusStyle]}>{statusText}</Text>
        </View>
        <Text style={styles.orderDetailText}>Jumlah Galon: {order.jumlahGalon}</Text>
        <Text style={styles.orderDetailText}>Pembayaran: {order.paymentMethod}</Text>
        <TouchableOpacity
          style={styles.viewBtn}
          onPress={() => {
            setSelectedOrder(order);
            setModalVisible(true);
          }}
        >
          <Text style={styles.viewBtnText}>Lihat Detail</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // Komponen Modal Detail Pesanan
  const renderOrderModal = () => (
    <Modal
      visible={modalVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {selectedOrder && (
            <>
              <Text style={styles.modalTitle}>Detail Pesanan</Text>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Status:</Text>
                <Text style={styles.modalValue}>{selectedOrder.status.replace('_', ' ').toUpperCase()}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Nama:</Text>
                <Text style={styles.modalValue}>{selectedOrder.buyerName}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>HP:</Text>
                <Text style={styles.modalValue}>{selectedOrder.buyerPhone}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Galon:</Text>
                <Text style={styles.modalValue}>{selectedOrder.jumlahGalon}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Bayar:</Text>
                <Text style={styles.modalValue}>{selectedOrder.paymentMethod}</Text>
              </View>
              <Text style={styles.modalLabel}>Alamat Pengantaran:</Text>
              <Text style={styles.modalValueAddress}>{selectedOrder.alamat}</Text>
              
              {/* Tambahkan Peta di Modal */}
              {selectedOrder.location && (
                  <MapView
                      style={styles.modalMap}
                      initialRegion={{
                          latitude: selectedOrder.location.latitude,
                          longitude: selectedOrder.location.longitude,
                          latitudeDelta: 0.01,
                          longitudeDelta: 0.01,
                      }}
                      scrollEnabled={false}
                  >
                      <Marker
                          coordinate={{
                              latitude: selectedOrder.location.latitude,
                              longitude: selectedOrder.location.longitude,
                          }}
                          pinColor={PRIMARY_COLOR}
                      />
                  </MapView>
              )}
            </>
          )}
          <TouchableOpacity
            style={styles.modalCloseBtn}
            onPress={() => setModalVisible(false)}
          >
            <Text style={styles.modalCloseText}>Tutup</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollViewContent}>
        
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.title}>ERO Delivery 💧</Text>
          <TouchableOpacity onPress={handleLogout}>
            <LogoutIcon />
          </TouchableOpacity>
        </View>

        {/* FORM ORDER SECTION */}
        <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Pesan Air Galon</Text>
            
            <Text style={styles.label}>Nama Penerima</Text>
            <TextInput style={styles.input} placeholder="Masukkan nama" value={name} onChangeText={setName} />

            <Text style={styles.label}>Nomor HP</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan nomor HP"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Jumlah Galon</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Contoh: 2"
              value={jumlah}
              onChangeText={setJumlah}
            />

            <Text style={styles.label}>Alamat Pengantaran Detail</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              placeholder="Masukkan alamat lengkap (mis: Nama jalan, nomor rumah, patokan)"
              value={alamat}
              onChangeText={setAlamat}
            />

            <Text style={styles.label}>Tandai Lokasi di Peta (Geser pin)</Text>
            {region ? (
                <MapView
                    style={styles.map}
                    initialRegion={region}
                    onRegionChangeComplete={(reg) => {
                        setRegion(reg);
                    }}
                >
                    <Marker
                        coordinate={{
                            latitude: location?.latitude || region.latitude,
                            longitude: location?.longitude || region.longitude,
                        }}
                        draggable
                        onDragEnd={(e) => setLocation(e.nativeEvent.coordinate)}
                        pinColor={DANGER_COLOR}
                    />
                </MapView>
            ) : (
                <View style={styles.mapPlaceholder}>
                    <Text style={{color: '#888'}}>Memuat peta...</Text>
                </View>
            )}

            <Text style={[styles.label, { marginTop: 20 }]}>Metode Pembayaran</Text>
            <View style={styles.paymentRow}>
                <PaymentButton title="Tunai (COD)" active={payment === "COD"} onPress={() => setPayment("COD")} />
                <PaymentButton title="Transfer Bank" active={payment === "Online"} onPress={() => setPayment("Online")} />
            </View>

            {payment === "Online" && (
                <View style={styles.onlineContainer}>
                    <Text style={styles.onlineTextTitle}>Transfer ke:</Text>
                    <Text style={styles.onlineText}>{rekening || "Nomor rekening belum diatur oleh Admin"}</Text>
                </View>
            )}

            <TouchableOpacity
              style={[styles.orderButton, loading && styles.orderButtonDisabled]}
              onPress={handleOrder}
              disabled={loading}
            >
              <Text style={styles.orderText}>{loading ? "Memproses Pesanan..." : "Pesan Sekarang"}</Text>
            </TouchableOpacity>
        </View>

        {/* PESANAN SAYA SECTION */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Riwayat Pesanan Saya ({myOrders.length})</Text>
          {myOrders.length === 0 ? (
            <Text style={styles.emptyText}>Anda belum memiliki riwayat pesanan.</Text>
          ) : (
            myOrders.map((order, index) => renderOrderItem(order, index))
          )}
        </View>

        {/* MODAL VIEW PESANAN */}
        {renderOrderModal()}
        
        <View style={{height: 50}} /> 
      </ScrollView>
    </SafeAreaView>
  );
}


/* =========================
    STYLES
========================= */

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: CARD_COLOR },
  scrollViewContent: { flex: 1, paddingHorizontal: 20, backgroundColor: BACKGROUND_COLOR },
  
  // Header
  header: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: CARD_COLOR, // Pastikan header berwarna putih
    marginHorizontal: -20, // Tarik ke samping untuk menutupi padding
    paddingHorizontal: 20,
  },
  title: { fontSize: 22, fontWeight: "800", color: PRIMARY_COLOR },
  
  // Card Section
  sectionCard: {
    backgroundColor: CARD_COLOR,
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
    marginBottom: 10,
    ...Platform.select({
        ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3 },
        android: { elevation: 3 },
    }),
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", marginBottom: 15, color: TEXT_COLOR, borderLeftWidth: 3, borderLeftColor: PRIMARY_COLOR, paddingLeft: 10 },

  // Form
  label: { marginTop: 15, fontWeight: "600", fontSize: 14, color: TEXT_COLOR },
  input: { 
    backgroundColor: BACKGROUND_COLOR, 
    borderRadius: 8, 
    padding: 12, 
    marginTop: 5, 
    marginBottom: 5, 
    borderWidth: 1, 
    borderColor: BORDER_COLOR,
    color: TEXT_COLOR,
  },
  
  // Map
  map: { 
    width: '100%', 
    height: 200, 
    marginTop: 10, 
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  mapPlaceholder: {
    width: '100%', 
    height: 200, 
    marginTop: 10, 
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    backgroundColor: BACKGROUND_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Payment
  paymentRow: { flexDirection: "row", marginTop: 10, gap: 10 },
  payBtn: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: PRIMARY_COLOR, alignItems: "center" },
  payActive: { backgroundColor: PRIMARY_COLOR, borderWidth: 0 },
  payText: { color: PRIMARY_COLOR, fontWeight: "600" },
  payTextActive: { color: CARD_COLOR, fontWeight: "bold" },
  onlineContainer: { marginTop: 15, padding: 15, backgroundColor: BACKGROUND_COLOR, borderRadius: 8, borderWidth: 1, borderColor: BORDER_COLOR },
  onlineTextTitle: { fontWeight: '700', color: TEXT_COLOR, marginBottom: 5 },
  onlineText: { color: PRIMARY_COLOR, fontWeight: '800', fontSize: 16 },

  // Order Button
  orderButton: { marginTop: 25, backgroundColor: SUCCESS_COLOR, padding: 15, borderRadius: 10, alignItems: "center" },
  orderButtonDisabled: { backgroundColor: '#888' },
  orderText: { color: CARD_COLOR, fontWeight: "bold", fontSize: 16 },

  // My Orders List
  emptyText: { color: '#888', fontStyle: 'italic', paddingVertical: 10 },
  orderCard: { 
    backgroundColor: BACKGROUND_COLOR, 
    padding: 15, 
    marginTop: 10, 
    borderRadius: 8,
    borderLeftWidth: 5,
    borderLeftColor: PRIMARY_COLOR,
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  orderTitle: { fontWeight: '700', fontSize: 15, color: TEXT_COLOR },
  orderStatus: { fontWeight: 'bold', fontSize: 13, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 },
  statusPending: { backgroundColor: '#FFC107', color: TEXT_COLOR },
  statusProcessing: { backgroundColor: '#007bff', color: CARD_COLOR },
  statusCompleted: { backgroundColor: SUCCESS_COLOR, color: CARD_COLOR },
  statusCancelled: { backgroundColor: DANGER_COLOR, color: CARD_COLOR },
  orderDetailText: { fontSize: 14, color: '#555', marginTop: 2 },
  viewBtn: { 
    marginTop: 10, 
    backgroundColor: PRIMARY_COLOR, 
    padding: 8, 
    borderRadius: 5, 
    alignItems: "center" 
  },
  viewBtnText: { color: CARD_COLOR, fontWeight: '600', fontSize: 14 },

  // Modal
  modalOverlay: {
    flex:1,
    backgroundColor:'rgba(0,0,0,0.6)',
    justifyContent:'center',
    alignItems:'center'
  },
  modalContent: { 
    width:'90%', 
    maxWidth: 400,
    backgroundColor:CARD_COLOR, 
    padding:20, 
    borderRadius:15 
  },
  modalTitle: {
    fontWeight:'bold', 
    fontSize:18, 
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingBottom: 8,
    color: TEXT_COLOR,
  },
  modalDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  modalLabel: { fontWeight: '600', color: '#555' },
  modalValue: { fontWeight: '700', color: TEXT_COLOR, maxWidth: '70%' },
  modalValueAddress: { color: '#555', marginTop: 3, marginBottom: 10, fontStyle: 'italic' },
  modalMap: { 
    width: '100%', 
    height: 150, 
    borderRadius: 8, 
    marginTop: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },
  modalCloseBtn: { 
    marginTop:15, 
    backgroundColor:PRIMARY_COLOR, 
    padding:10, 
    borderRadius:10, 
    alignItems:'center' 
  },
  modalCloseText: { color:CARD_COLOR, fontWeight: 'bold' },
});