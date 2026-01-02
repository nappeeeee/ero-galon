import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  Platform 
} from "react-native";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";

// Icon Placeholder (digunakan untuk visual)
const BankIcon = () => <Text style={{ fontSize: 24, marginRight: 8, color: '#007AFF' }}>🏦</Text>;

export default function PaymentSettings() {
  const [rekening, setRekening] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Load rekening dari Firestore
  useEffect(() => {
    const fetchPayment = async () => {
      try {
        const docRef = doc(db, "settings", "payment");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setRekening(docSnap.data().onlinePayment || "");
        }
      } catch (error) {
        console.error("Error fetching payment settings:", error);
        Alert.alert("Error", "Gagal memuat pengaturan pembayaran.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchPayment();
  }, []);

  const handleSave = async () => {
    try {
      if (!rekening.trim()) {
        Alert.alert("Peringatan", "Nomor rekening tidak boleh kosong.");
        return;
      }
      
      const docRef = doc(db, "settings", "payment");
      await setDoc(docRef, { onlinePayment: rekening.trim() }, { merge: true });
      Alert.alert("Berhasil", "Nomor rekening berhasil disimpan");
    } catch (error) {
      console.error("Error saving payment settings:", error);
      Alert.alert("Error", "Gagal menyimpan nomor rekening");
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Memuat Pengaturan...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Card Pengaturan */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <BankIcon />
          <Text style={styles.title}>Pengaturan Pembayaran Online</Text>
        </View>
        
        <Text style={styles.label}>Nomor Rekening Bank (Transfer)</Text>
        <TextInput
          value={rekening}
          onChangeText={setRekening}
          style={styles.input}
          placeholder="Contoh: 123456789 (BCA A.N. PT Air Sehat)"
          keyboardType="numeric"
        />

        <Text style={styles.description}>
          Nomor rekening ini akan ditampilkan kepada pembeli sebagai tujuan transfer pembayaran online.
        </Text>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveText}>Simpan Pengaturan</Text>
        </TouchableOpacity>
      </View>
    </View>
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
const SUCCESS_COLOR = "#34C759";

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    // Padding 16 sudah diberikan di AdminDashboard saat memanggil komponen ini
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#888',
  },
  card: {
    backgroundColor: CARD_COLOR,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    ...Platform.select({
        ios: {
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 4,
        },
        android: {
            elevation: 5,
        },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingBottom: 10,
  },
  title: { 
    fontSize: 20, 
    fontWeight: "700", 
    color: TEXT_COLOR 
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: TEXT_COLOR,
    marginBottom: 8,
    marginTop: 10,
  },
  input: { 
    height: 50,
    backgroundColor: BACKGROUND_COLOR,
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 16,
    color: TEXT_COLOR,
    marginBottom: 15,
    borderWidth: 1, 
    borderColor: BORDER_COLOR,
  },
  description: {
    fontSize: 13,
    color: '#888',
    marginBottom: 25,
    paddingHorizontal: 5,
  },
  saveBtn: { 
    backgroundColor: SUCCESS_COLOR, // Menggunakan warna hijau untuk 'Simpan'
    paddingVertical: 14, 
    borderRadius: 8, 
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: SUCCESS_COLOR,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  saveText: { 
    color: CARD_COLOR, 
    fontWeight: "700",
    fontSize: 16, 
  },
});