import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  Alert, 
  TouchableOpacity, 
  StyleSheet,
  SafeAreaView, // Digunakan untuk memastikan formulir modal terlihat bagus
  Platform // Digunakan untuk penyesuaian shadow
} from "react-native";
import { createUser } from "../../services/userService";

// Icon Placeholder (digunakan untuk tombol tutup)
const CloseIcon = () => <Text style={{ fontSize: 20, color: "#999" }}>✖</Text>;

export default function CreateUserForm({ onClose }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("pembeli");

  const handleCreate = async () => {
    if (!email || !password || !name) {
      Alert.alert("Error", "Semua field wajib diisi");
      return;
    }

    try {
      await createUser({ email, password, name, role });
      Alert.alert("Sukses", `Akun ${role} berhasil dibuat`);
      onClose(); // tutup modal
    } catch (err) {
      // Pastikan err.message ada, jika tidak gunakan pesan default
      Alert.alert("Gagal", err.message || "Gagal membuat akun. Coba lagi.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* HEADER MODAL */}
        <View style={styles.header}>
          <Text style={styles.title}>Tambah Akun Baru</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <CloseIcon />
          </TouchableOpacity>
        </View>

        {/* INPUT FORM */}
        <View style={styles.formContent}>
          <TextInput
            placeholder="Nama Lengkap"
            placeholderTextColor="#A0A0A0"
            value={name}
            onChangeText={setName}
            style={styles.input}
          />

          <TextInput
            placeholder="Email"
            placeholderTextColor="#A0A0A0"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />

          <TextInput
            placeholder="Password (min 6 karakter)"
            placeholderTextColor="#A0A0A0"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
          />

          {/* ROLE SELECTION */}
          <Text style={styles.roleLabel}>Pilih Role:</Text>
          <View style={styles.roleContainer}>
            <TouchableOpacity 
              style={[styles.roleOption, role === "pembeli" && styles.roleOptionActive]}
              onPress={() => setRole("pembeli")}
            >
              <Text style={[
                styles.roleText, 
                role === "pembeli" && styles.roleTextActive
              ]}>Pembeli</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.roleOption, role === "kurir" && styles.roleOptionActive]}
              onPress={() => setRole("kurir")}
            >
              <Text style={[
                styles.roleText, 
                role === "kurir" && styles.roleTextActive
              ]}>Kurir</Text>
            </TouchableOpacity>
          </View>
          
          {/* ACTION BUTTON */}
          <TouchableOpacity style={styles.createBtn} onPress={handleCreate}>
              <Text style={styles.createBtnText}>
                BUAT AKUN {role.toUpperCase()}
              </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

/* =========================
    STYLES
========================= */
const PRIMARY_COLOR = "#007AFF"; 
const CARD_COLOR = "#FFFFFF";
const TEXT_COLOR = "#1C1C1E";
const BACKGROUND_COLOR = "#F7F7F7";
const BORDER_COLOR = "#E5E5E5";

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Backdrop transparan saat modal penuh
    justifyContent: 'center', // Agar modal di tengah
    alignItems: 'center', // Agar modal di tengah
  },
  container: {
    width: '90%', // Lebar modal 90%
    maxWidth: 400, // Batasi lebar maksimum untuk tampilan tablet/desktop
    backgroundColor: CARD_COLOR,
    borderRadius: 15, // Sudut yang lebih melengkung
    overflow: 'hidden', // Pastikan konten tidak keluar dari border radius
    
    // Shadow untuk menonjolkan modal
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    backgroundColor: BACKGROUND_COLOR, // Header memiliki warna background sedikit berbeda
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: TEXT_COLOR,
  },
  closeBtn: {
    padding: 5,
  },
  formContent: {
    padding: 20,
  },
  input: {
    height: 50,
    backgroundColor: BACKGROUND_COLOR,
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 16,
    color: TEXT_COLOR,
    marginBottom: 15, // Jarak antar input
    borderWidth: 1,
    borderColor: BORDER_COLOR,
  },

  // Role Selection Styles
  roleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: TEXT_COLOR,
    marginBottom: 8,
  },
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    backgroundColor: BACKGROUND_COLOR,
    borderRadius: 10,
    padding: 5,
  },
  roleOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginHorizontal: 2,
  },
  roleOptionActive: {
    backgroundColor: PRIMARY_COLOR,
  },
  roleText: {
    color: TEXT_COLOR,
    fontWeight: '500',
    fontSize: 15,
  },
  roleTextActive: {
    color: CARD_COLOR,
    fontWeight: '700',
  },

  // Button Styles
  createBtn: {
    backgroundColor: PRIMARY_COLOR,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  createBtnText: {
    color: CARD_COLOR,
    fontWeight: '700',
    fontSize: 16,
  },
});