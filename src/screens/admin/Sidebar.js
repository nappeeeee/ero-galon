import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

export default function Sidebar({ onNavigate }) {
  return (
    <View style={styles.container}>
      <Text style={styles.header}>Admin Panel</Text>

      <TouchableOpacity style={styles.item} onPress={() => onNavigate("dashboard")}>
        <Text>Dashboard</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.item} onPress={() => onNavigate("users")}>
        <Text>Users</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.item} onPress={() => onNavigate("payments")}>
        <Text>Pembayaran</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.item} onPress={() => onNavigate("orders")}>
        <Text>Riwayat Pesanan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 180,
    backgroundColor: "#e9ecef",
    padding: 10,
  },
  header: {
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 20,
  },
  item: {
    paddingVertical: 12,
  },
});
