  import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { db, initDB } from "../db/database";

type Programa = { codigo: string; nombre: string };

export default function ProgramasScreen() {
  const router = useRouter();
  const [listaProgramas, setListaProgramas] = useState<Programa[]>([]);
  const [campoCodigo, setCampoCodigo] = useState("");
  const [campoNombre, setCampoNombre] = useState("");
  const [filtroBusqueda, setFiltroBusqueda] = useState("");
  const [isModoEdicion, setIsModoEdicion] = useState(false);
  const [isModalRegistroVisible, setIsModalRegistroVisible] = useState(false);
  const [isModalAlertaVisible, setIsModalAlertaVisible] = useState(false);
  const [idReferenciaEliminar, setIdReferenciaEliminar] = useState<string | null>(null);

  useEffect(() => {
    initDB();
    obtenerRegistros();
  }, []);

  const obtenerRegistros = (termino = "") => {
    let result = termino
      ? db.getAllSync<Programa>(
          "SELECT * FROM programas WHERE codigo LIKE ? OR nombre LIKE ?",
          [`%${termino}%`, `%${termino}%`],
        )
      : db.getAllSync<Programa>("SELECT * FROM programas");
    setListaProgramas(result);
  };

  const procesarFormulario = () => {
    if (!campoCodigo.trim() || !campoNombre.trim())
      return Alert.alert("Aviso", "Todos los campos son requeridos");
    try {
      if (isModoEdicion)
        db.runSync("UPDATE programas SET nombre = ? WHERE codigo = ?", [
          campoNombre.trim(),
          campoCodigo.trim(),
        ]);
      else
        db.runSync("INSERT INTO programas (codigo, nombre) VALUES (?, ?)", [
          campoCodigo.trim(),
          campoNombre.trim(),
        ]);
      finalizarOperacion();
      obtenerRegistros();
    } catch (e) {
      Alert.alert("Error de Sistema", "El identificador ya existe o no es válido");
    }
  };

  const activarEdicion = (item: Programa) => {
    setCampoCodigo(item.codigo);
    setCampoNombre(item.nombre);
    setIsModoEdicion(true);
    setIsModalRegistroVisible(true);
  };

  const finalizarOperacion = () => {
    setIsModalRegistroVisible(false);
    setCampoCodigo("");
    setCampoNombre("");
    setIsModoEdicion(false);
  };

  const prepararEliminacion = (id: string) => {
    setIdReferenciaEliminar(id);
    setIsModalAlertaVisible(true);
  };

  const confirmarBaja = () => {
    if (idReferenciaEliminar) {
        db.runSync('DELETE FROM programas WHERE codigo = ?', [idReferenciaEliminar]);
        obtenerRegistros();
    }
    setIsModalAlertaVisible(false);
    setIdReferenciaEliminar(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerCentrado}>
          <Text style={styles.titleCentrado}>Panel de Programas</Text>
        </View>

        <TouchableOpacity
          style={styles.botonCrearPrincipal}
          onPress={() => {
            setIsModoEdicion(false);
            setIsModalRegistroVisible(true);
          }}
        >
          <Text style={styles.textoBotonBlanco}>Añadir Nuevo Registro</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.searchInput}
          placeholder="Filtrar por nombre o ID..."
          value={filtroBusqueda}
          onChangeText={(t) => {
            setFiltroBusqueda(t);
            obtenerRegistros(t);
          }}
        />

        <FlatList
          data={listaProgramas}
          keyExtractor={(item) => item.codigo}
          renderItem={({ item }) => (
            <View style={styles.filaTabla}>
              <View style={styles.columnaInfo}>
                <Text style={styles.textoPrincipal}>{item.nombre}</Text>
                <Text style={styles.textoSecundario}>ID: {item.codigo}</Text>
              </View>

              <View style={styles.columnaAccionVer}>
                <TouchableOpacity
                  style={styles.botonVer}
                  onPress={() =>
                    router.push({
                      pathname: "/students",
                      params: {
                        filtroPrograma: item.codigo,
                        nombrePrograma: item.nombre,
                      },
                    })
                  }
                >
                  <Text style={styles.textoBotonRojoSm}>Listado Estudiantes</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.columnaBotones}>
                <TouchableOpacity
                  style={styles.btnIconoEditar}
                  onPress={() => activarEdicion(item)}
                >
                  <Text style={styles.textoBtnIcono}>✏️ Modificar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnIconoBorrar}
                  onPress={() => prepararEliminacion(item.codigo)}
                >
                  <Text style={styles.textoBtnIcono}>🗑️ Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />

        <Modal visible={isModalRegistroVisible} animationType="fade" transparent={true}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {isModoEdicion ? "Actualizar Información" : "Registro de Programa"}
              </Text>
              <TextInput
                style={[styles.input, isModoEdicion && { backgroundColor: "#eee" }]}
                placeholder="Código ID"
                value={campoCodigo}
                onChangeText={setCampoCodigo}
                editable={!isModoEdicion}
              />
              <TextInput
                style={styles.input}
                placeholder="Nombre Oficial"
                value={campoNombre}
                onChangeText={setCampoNombre}
              />
              <TouchableOpacity
                style={styles.botonGuardar}
                onPress={procesarFormulario}
              >
                <Text style={styles.textoBotonBlanco}>Confirmar Cambios</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.botonCerrar}
                onPress={finalizarOperacion}
              >
                <Text style={styles.textoBotonBlanco}>Descartar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={isModalAlertaVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalConfirmBox}>
              <Text style={styles.confirmTitle}>Confirmar Acción</Text>
              <Text style={styles.confirmSubtitle}>
                Esta operación eliminará permanentemente los datos vinculados.
              </Text>
              <View style={styles.filaBotonesConfirmar}>
                <TouchableOpacity 
                  style={styles.btnConfirmarEliminar} 
                  onPress={confirmarBaja}
                >
                  <Text style={styles.textoBotonBlanco}>Proceder con la Baja</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.btnConfirmarCancelar} 
                  onPress={() => setIsModalAlertaVisible(false)}
                >
                  <Text style={styles.textoBotonGris}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#e9e7e7",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  container: { flex: 1, padding: 25 },
  headerCentrado: {
    alignItems: "center",
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 10,
  },
  titleCentrado: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#222",
    textAlign: "center",
  },
  botonCrearPrincipal: {
    backgroundColor: "#c49b14",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 15,
  },
  textoBotonBlanco: { 
    color: "#FFF", 
    fontWeight: "bold",
    fontSize: 17,
  },
  textoBotonRojoSm: { color: "#C4142B", fontWeight: "bold", fontSize: 13 },
  searchInput: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#DDD",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  filaTabla: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    padding: 17,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    justifyContent: "space-between",
  },
  columnaInfo: { flex: 1.5 }, 
  columnaAccionVer: { flex: 2, alignItems: "center" },
  columnaBotones: { flex: 1, justifyContent: "flex-end", gap: 5 },
  textoPrincipal: { fontSize: 15, fontWeight: '600', color: '#333' },
  textoSecundario: { fontSize: 12, color: '#777', marginTop: 3 },
  botonVer: {
    backgroundColor: "#f0fffe",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#7dc8eb",
  },
  btnIconoEditar: { backgroundColor: "#E3F2FD", padding: 8, borderRadius: 6 },
  btnIconoBorrar: { backgroundColor: "#FFEBEE", padding: 8, borderRadius: 6 },
  textoBtnIcono: { fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "85%",
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: "#272727",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  botonGuardar: {
    backgroundColor: "#1ac414",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  botonCerrar: {
    backgroundColor: "#C4142B",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  modalConfirmBox: {
    width: '80%',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    elevation: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 10,
    textAlign: 'center',
  },
  confirmSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  filaBotonesConfirmar: {
    width: '100%',
    gap: 10,
  },
  btnConfirmarEliminar: {
    backgroundColor: '#C4142B',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
  },
  btnConfirmarCancelar: {
    backgroundColor: '#F5F5F5',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
  },
  textoBotonGris: {
    color: '#666',
    fontWeight: 'bold',
    fontSize: 15,
  },
});