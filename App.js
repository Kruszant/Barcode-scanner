import React, { useState, useRef } from 'react';
import { 
  Text, 
  View, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Alert,
  Clipboard 
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [history, setHistory] = useState([]);
  
  // Ref do blokowania wielokrotnych skanów w ułamku sekundy
  const isProcessing = useRef(false);

  if (!permission) return <View style={styles.center}><Text>Inicjalizacja...</Text></View>;
  
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.infoText}>Aplikacja wymaga dostępu do kamery</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Udziel uprawnień</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleBarcodeScanned = ({ type, data }) => {
    // Jeśli właśnie przetwarzamy kod, zignoruj ten odczyt
    if (isProcessing.current) return;

    // Blokujemy kolejne skany
    isProcessing.current = true;
    setScanned(true);
    
    const newEntry = {
      id: Date.now().toString(),
      type,
      data,
      time: new Date().toLocaleTimeString(),
    };
    
    setHistory((prev) => [newEntry, ...prev]);
    Alert.alert("Zeskanowano!", `Dane: ${data}`);

    // Po 1 sekundzie zdejmujemy blokadę (opcjonalnie, jeśli chcesz skanować bez klikania przycisku)
    // W obecnym układzie blokada zostanie zdjęta całkowicie dopiero po kliknięciu "Skanuj kolejny"
  };

  const resumeScanning = () => {
    setScanned(false);
    // Krótkie opóźnienie przed ponownym włączeniem kamery, aby uniknąć "powidoku" starego kodu
    setTimeout(() => {
      isProcessing.current = false;
    }, 500); 
  };

  const copyToClipboard = (text) => {
    Clipboard.setString(text);
    Alert.alert("Skopiowano!", `Numer ${text} trafił do schowka.`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.cameraContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr", "ean13", "ean8", "code128"],
          }}
        />
        {scanned && (
          <View style={styles.overlay}>
            <TouchableOpacity 
              style={[styles.button, { backgroundColor: '#4CAF50' }]} 
              onPress={resumeScanning}
            >
              <Text style={styles.buttonText}>Skanuj kolejny</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.historyContainer}>
        <Text style={styles.historyTitle}>Ostatnio zeskanowane (kliknij, aby skopiować):</Text>
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.historyItem} 
              onPress={() => copyToClipboard(item.data)}
            >
              <View>
                <Text style={styles.itemData}>{item.data}</Text>
                <Text style={styles.itemType}>{item.type} • {item.time}</Text>
              </View>
              <Text style={styles.copyLabel}>Kopiuj</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Brak wpisów w historii</Text>
          }
        />
        {history.length > 0 && (
          <TouchableOpacity onPress={() => setHistory([])}>
            <Text style={styles.clearText}>Wyczyść historię</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  cameraContainer: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  historyContainer: { flex: 1, padding: 15 },
  historyTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  historyItem: { 
    backgroundColor: '#fff', 
    padding: 15, 
    borderRadius: 8, 
    marginBottom: 10, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    elevation: 2 
  },
  itemData: { fontSize: 16, fontWeight: '500', color: '#2196F3' },
  itemType: { fontSize: 11, color: '#666', marginTop: 4 },
  copyLabel: { fontSize: 12, color: '#999', fontWeight: 'bold' },
  button: { backgroundColor: '#2196F3', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 25 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  infoText: { marginBottom: 20, fontSize: 16, textAlign: 'center' },
  emptyText: { textAlign: 'center', marginTop: 30, color: '#999' },
  clearText: { color: '#FF5252', textAlign: 'center', marginTop: 10, fontWeight: 'bold' }
});