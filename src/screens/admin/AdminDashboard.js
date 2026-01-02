import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  Modal,
  Alert,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  Platform,
  StatusBar,
} from "react-native";
import CreateUserForm from "./CreateUserForm";
import PaymentSettings from "./PaymentSettings";
import Sidebar from "./Sidebar";
import {
  listenUsersByRole,
  deleteUserData,
  listenOrdersByStatus,
} from "../../services/userService";
import { signOut } from "firebase/auth";
import { auth } from "../../config/firebase";

// Icons Modern (Placeholder)
const UserIcon = () => <Text style={styles.iconEmoji}>👥</Text>;
const CourierIcon = () => <Text style={styles.iconEmoji}>🚚</Text>;
const OrderIcon = () => <Text style={styles.iconEmoji}>✅</Text>;
const LogoutIcon = () => <Text style={{ fontSize: 16, marginRight: 6 }}>🚪</Text>;
const AddIcon = () => <Text style={{ color: "white", fontSize: 22, fontWeight: '600' }}>+</Text>;
const SearchIcon = () => <Text style={{ color: "#A0A0A0", fontSize: 16 }}>🔍</Text>;

const PAGE_SIZE = 10;

export default function AdminDashboard() {
  const [buyers, setBuyers] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [buyerPage, setBuyerPage] = useState(1);
  const [courierPage, setCourierPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const [currentScreen, setCurrentScreen] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const unsubBuyer = listenUsersByRole("pembeli", setBuyers);
    const unsubCourier = listenUsersByRole("kurir", setCouriers);
    const unsubOrders = listenOrdersByStatus("selesai", setOrders); 

    return () => {
      unsubBuyer();
      unsubCourier();
      unsubOrders();
    };
  }, []);

  const handleDelete = (uid) => {
    Alert.alert(
      "Hapus Akun",
      "Yakin ingin menghapus akun ini secara permanen?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => await deleteUserData(uid),
        },
      ]
    );
  };

  const filterData = (data) =>
    data.filter((u) => {
      const name = u.name ? u.name.toLowerCase() : "";
      const email = u.email ? u.email.toLowerCase() : "";
      const s = search.toLowerCase();
      return name.includes(s) || email.includes(s);
    });

  const filterOrders = (data) =>
    data.filter((o) => {
      const buyerName = o.buyerName ? o.buyerName.toLowerCase() : "";
      const s = search.toLowerCase();
      return buyerName.includes(s);
    });

  const paginate = (data, page) =>
    data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const filteredBuyers = useMemo(() => filterData(buyers), [buyers, search]);
  const filteredCouriers = useMemo(() => filterData(couriers), [couriers, search]);
  const filteredOrders = useMemo(() => filterOrders(orders), [orders, search]);

  const pagedBuyers = paginate(filteredBuyers, buyerPage);
  const pagedCouriers = paginate(filteredCouriers, courierPage);
  const pagedOrders = paginate(filteredOrders, orderPage);

  const buyerTotalPages = Math.ceil(filteredBuyers.length / PAGE_SIZE);
  const courierTotalPages = Math.ceil(filteredCouriers.length / PAGE_SIZE);
  const orderTotalPages = Math.ceil(filteredOrders.length / PAGE_SIZE);

  const orderSummary = useMemo(() => {
    const summary = {};
    filteredOrders.forEach((order) => {
      const name = order.buyerName || "Tanpa Nama";
      const jumlah = Number(order.jumlahGalon) || 0;
      summary[name] = (summary[name] || 0) + jumlah;
    });
    return Object.entries(summary).map(([buyerName, totalGalon]) => ({
      buyerName,
      totalGalon,
    }));
  }, [filteredOrders]);

  const renderUserItem = ({ item, index, page }) => (
    <View style={styles.dataRow}>
      <Text style={styles.numberCell}>{(page - 1) * PAGE_SIZE + index + 1}</Text>
      <View style={styles.infoCell}>
        <Text style={styles.nameText}>{item.name}</Text>
        <Text style={styles.emailText}>{item.email}</Text>
      </View>
      <TouchableOpacity
        style={styles.deleteIconButton}
        onPress={() => handleDelete(item.id)}
      >
        <Text style={styles.deleteIconText}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  const renderOrderItem = ({ item, index }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderNumber}>#{ (orderPage - 1) * PAGE_SIZE + index + 1 }</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.nameText}>{item.buyerName}</Text>
      <Text style={styles.detailText}>📦 {item.jumlahGalon} Galon</Text>
      <Text style={styles.detailText}>📍 {item.alamat}</Text>
    </View>
  );

  const renderPagination = (page, totalPages, setPage) => (
    <View style={styles.paginationContainer}>
      <TouchableOpacity
        disabled={page === 1}
        onPress={() => setPage(page - 1)}
        style={[styles.pagBtn, page === 1 && styles.pagBtnDisabled]}
      >
        <Text style={styles.pagBtnText}>←</Text>
      </TouchableOpacity>
      <Text style={styles.pageIndicator}>{page} of {totalPages || 1}</Text>
      <TouchableOpacity
        disabled={page === totalPages || totalPages === 0}
        onPress={() => setPage(page + 1)}
        style={[styles.pagBtn, (page === totalPages || totalPages === 0) && styles.pagBtnDisabled]}
      >
        <Text style={styles.pagBtnText}>→</Text>
      </TouchableOpacity>
    </View>
  );

  const renderMainContent = () => {
    switch (currentScreen) {
      case "dashboard":
        return (
          <ScrollView showsVerticalScrollIndicator={false} style={{ padding: 20 }}>
            <Text style={styles.greetingTitle}>Halo, Admin 👋</Text>
            <Text style={styles.greetingSub}>Berikut ringkasan operasional hari ini.</Text>
            
            <View style={styles.statsGrid}>
              <View style={[styles.statCard, { borderLeftColor: '#4F46E5' }]}>
                <UserIcon />
                <Text style={styles.statVal}>{buyers.length}</Text>
                <Text style={styles.statLab}>Pembeli</Text>
              </View>
              <View style={[styles.statCard, { borderLeftColor: '#06B6D4' }]}>
                <CourierIcon />
                <Text style={styles.statVal}>{couriers.length}</Text>
                <Text style={styles.statLab}>Kurir</Text>
              </View>
              <View style={[styles.statCard, { borderLeftColor: '#10B981' }]}>
                <OrderIcon />
                <Text style={styles.statVal}>{orders.length}</Text>
                <Text style={styles.statLab}>Selesai</Text>
              </View>
            </View>

            <View style={styles.modernSummaryCard}>
               <Text style={styles.cardHeaderTitle}>Top Konsumen</Text>
               {orderSummary.slice(0, 5).map((item, index) => (
                 <View key={index} style={styles.summaryListRow}>
                    <Text style={styles.summaryListLabel}>{item.buyerName}</Text>
                    <Text style={styles.summaryListValue}>{item.totalGalon} Galon</Text>
                 </View>
               ))}
               {orderSummary.length === 0 && <Text style={styles.emptyText}>Belum ada aktivitas</Text>}
            </View>
          </ScrollView>
        );

      case "users":
        return (
          <View style={{ flex: 1, padding: 20 }}>
            <View style={styles.actionHeader}>
              <View style={styles.searchBar}>
                <SearchIcon />
                <TextInput
                  placeholder="Cari akun..."
                  placeholderTextColor="#999"
                  value={search}
                  onChangeText={(t) => { setSearch(t); setBuyerPage(1); }}
                  style={styles.searchBarInput}
                />
              </View>
              <TouchableOpacity style={styles.fabAdd} onPress={() => setShowModal(true)}>
                <AddIcon />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.sectionTitle}>Daftar Pembeli</Text>
              <View style={styles.listWrapper}>
                <FlatList
                  data={pagedBuyers}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item, index }) => renderUserItem({ item, index, page: buyerPage })}
                  scrollEnabled={false}
                  ListEmptyComponent={<Text style={styles.emptyText}>Kosong</Text>}
                />
                {renderPagination(buyerPage, buyerTotalPages, setBuyerPage)}
              </View>

              <Text style={styles.sectionTitle}>Daftar Kurir</Text>
              <View style={styles.listWrapper}>
                <FlatList
                  data={pagedCouriers}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item, index }) => renderUserItem({ item, index, page: courierPage })}
                  scrollEnabled={false}
                  ListEmptyComponent={<Text style={styles.emptyText}>Kosong</Text>}
                />
                {renderPagination(courierPage, courierTotalPages, setCourierPage)}
              </View>
            </ScrollView>

            <Modal visible={showModal} animationType="slide">
              <CreateUserForm onClose={() => setShowModal(false)} />
            </Modal>
          </View>
        );

      case "payments":
        return <View style={{ flex: 1, padding: 20 }}><PaymentSettings /></View>;

      case "orders":
        return (
          <View style={{ flex: 1, padding: 20 }}>
            <View style={styles.searchBar}>
              <SearchIcon />
              <TextInput
                placeholder="Cari pesanan..."
                value={search}
                onChangeText={(t) => { setSearch(t); setOrderPage(1); }}
                style={styles.searchBarInput}
              />
            </View>
            
            <FlatList
              data={pagedOrders}
              keyExtractor={(item) => item.id}
              renderItem={renderOrderItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 15 }}
              ListHeaderComponent={<Text style={styles.sectionTitle}>Riwayat Pesanan</Text>}
              ListFooterComponent={() => (
                <View style={{ marginBottom: 40 }}>
                  {renderPagination(orderPage, orderTotalPages, setOrderPage)}
                </View>
              )}
            />
          </View>
        );

      default:
        return <Text>Error</Text>;
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.layout}>
        {isSidebarOpen && (
          <View style={styles.sidebarOverlay}>
             <Sidebar onNavigate={(s) => { setCurrentScreen(s); setIsSidebarOpen(false); }} onClose={() => setIsSidebarOpen(false)} />
          </View>
        )}

        <View style={styles.main}>
          <View style={styles.topNav}>
            <TouchableOpacity style={styles.menuBtn} onPress={() => setIsSidebarOpen(true)}>
              <Text style={styles.menuBtnText}>≡</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logOutBtn} onPress={() => signOut(auth)}>
              <LogoutIcon /><Text style={styles.logOutBtnText}>Keluar</Text>
            </TouchableOpacity>
          </View>
          {renderMainContent()}
        </View>
      </View>
    </SafeAreaView>
  );
}

const SIDEBAR_WIDTH = 280;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  layout: { flex: 1, flexDirection: "row", backgroundColor: "#F8FAFC" },
  main: { flex: 1 },
  
  sidebarOverlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    zIndex: 100,
    backgroundColor: '#FFF',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 2, height: 0 }, shadowOpacity: 0.1, shadowRadius: 10 },
      android: { elevation: 10 }
    })
  },

  topNav: {
    height: 65,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  menuBtnText: { fontSize: 24, color: "#475569", lineHeight: 28 },
  logOutBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#FFF1F0', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 8 
  },
  logOutBtnText: { color: "#F5222D", fontWeight: "600", fontSize: 14 },

  // Dashboard Styles
  greetingTitle: { fontSize: 26, fontWeight: "800", color: "#1E293B" },
  greetingSub: { fontSize: 15, color: "#64748B", marginTop: 4, marginBottom: 25 },
  
  statsGrid: { flexDirection: "row", justifyContent: "space-between", marginBottom: 25 },
  statCard: {
    flex: 1,
    backgroundColor: "#FFF",
    marginHorizontal: 4,
    padding: 15,
    borderRadius: 16,
    borderLeftWidth: 5,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8 },
      android: { elevation: 3 }
    })
  },
  statVal: { fontSize: 24, fontWeight: "800", color: "#1E293B", marginVertical: 4 },
  statLab: { fontSize: 12, fontWeight: "600", color: "#94A3B8", uppercase: true },
  iconEmoji: { fontSize: 20, marginBottom: 5 },

  modernSummaryCard: {
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 20,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 15 },
      android: { elevation: 4 }
    })
  },
  cardHeaderTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B", marginBottom: 15 },
  summaryListRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    paddingVertical: 12, 
    borderBottomWidth: 1, 
    borderBottomColor: '#F1F5F9' 
  },
  summaryListLabel: { fontSize: 15, color: '#475569', fontWeight: '500' },
  summaryListValue: { fontSize: 15, color: '#4F46E5', fontWeight: '700' },

  // Search & Action
  actionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 15,
    borderRadius: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchBarInput: { flex: 1, marginLeft: 10, fontSize: 15, color: '#1E293B' },
  fabAdd: { 
    width: 48, 
    height: 48, 
    backgroundColor: '#4F46E5', 
    borderRadius: 12, 
    marginLeft: 12, 
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: "#4F46E5",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5
  },

  // List Styles
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#1E293B", marginVertical: 15 },
  listWrapper: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  dataRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 16, 
    borderBottomWidth: 1, 
    borderBottomColor: '#F1F5F9' 
  },
  numberCell: { width: 25, color: '#94A3B8', fontWeight: '600', fontSize: 13 },
  infoCell: { flex: 1, paddingHorizontal: 10 },
  nameText: { fontSize: 15, fontWeight: '600', color: '#1E293B' },
  emailText: { fontSize: 13, color: '#64748B', marginTop: 2 },
  deleteIconButton: { padding: 8, backgroundColor: '#FFF1F0', borderRadius: 8 },
  deleteIconText: { fontSize: 16 },

  // Order Cards
  orderCard: { 
    backgroundColor: '#FFF', 
    borderRadius: 16, 
    padding: 16, 
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  orderNumber: { color: '#4F46E5', fontWeight: '700', fontSize: 13 },
  statusBadge: { backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusBadgeText: { color: '#10B981', fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  detailText: { fontSize: 14, color: '#64748B', marginTop: 4 },

  // Pagination
  paginationContainer: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    paddingVertical: 15 
  },
  pagBtn: { width: 36, height: 36, backgroundColor: '#F1F5F9', borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginHorizontal: 10 },
  pagBtnDisabled: { opacity: 0.3 },
  pagBtnText: { fontSize: 18, fontWeight: '700', color: '#4F46E5' },
  pageIndicator: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  
  emptyText: { textAlign: 'center', color: '#94A3B8', padding: 20, fontSize: 14 },
});