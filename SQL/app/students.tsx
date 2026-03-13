import { Link, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../db/database";

type Estudiante = {
  codigo: string;
  nombre: string;
  email: string;
  programa_cod: string;
};

export default function EstudiantesScreen() {
  const { filtroPrograma, nombrePrograma } = useLocalSearchParams();
  const [listadoAlumnos, setListadoAlumnos] = useState<Estudiante[]>([]);
  const [inputBusqueda, setInputBusqueda] = useState("");
  const [isModalFormVisible, setIsModalFormVisible] = useState(false);
  const [valCodigo, setValCodigo] = useState("");
  const [valNombre, setValNombre] = useState("");
  const [valEmail, setValEmail] = useState("");
  const [valProgCod, setValProgCod] = useState(filtroPrograma?.toString() || "");
  const [isEditActive, setIsEditActive] = useState(false);
  const [isModalBajaVisible, setIsModalBajaVisible] = useState(false);
  const [idSeleccionadoBaja, setIdSeleccionadoBaja] = useState<string | null>(null);

  useEffect(() => {
    actualizarVistaAlumnos();
  }, [filtroPrograma]);

  const actualizarVistaAlumnos = (termino = "") => {
    let query = "SELECT * FROM estudiantes";
    let params: any[] = [];

    if (filtroPrograma) {
      query += " WHERE programa_cod = ?";
      params.push(filtroPrograma.toString());
      if (termino) {
        query += " AND (nombre LIKE ? OR codigo LIKE ?)";
        params.push(`%${termino}%`, `%${termino}%`);
      }
    } else if (termino) {
      query += " WHERE nombre LIKE ? OR codigo LIKE ?";
      params.push(`%${termino}%`, `%${termino}%`);
    }

    const result = db.getAllSync<Estudiante>(query, params);
    setListadoAlumnos(result);
  };

  const procesarGuardado = () => {
    if (!valCodigo || !valNombre || !valEmail || !valProgCod)
      return Alert.alert("Aviso", "Por favor complete la ficha técnica");
    try {
      if (isEditActive) {
        db.runSync("UPDATE estudiantes SET nombre=?, email=? WHERE codigo=?", [
          valNombre,
          valEmail,
          valCodigo,
        ]);
      } else {
        db.runSync(
          "INSERT INTO estudiantes (codigo, nombre, email, programa_cod) VALUES (?,?,?,?)",
          [valCodigo, valNombre, valEmail, valProgCod],
        );
      }
      setIsModalFormVisible(false);
      actualizarVistaAlumnos();
    } catch (e) {
      Alert.alert("Error Operativo", "Conflicto con el identificador o programa inexistente");
    }
  };

  const gestionarBaja = (id: string) => {
    setIdSeleccionadoBaja(id);
    setIsModalBajaVisible(true);
  };

  const confirmarBajaAlumno = () => {
    if (idSeleccionadoBaja) {
      db.runSync("DELETE FROM estudiantes WHERE codigo = ?", [idSeleccionadoBaja]);
      actualizarVistaAlumnos();
    }
    setIsModalBajaVisible(false);
    setIdSeleccionadoBaja(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerCentrado}>
          <Text style={styles.titleCentrado}>
            {filtroPrograma
              ? `Inscritos en ${nombrePrograma}`
              : "Base de Datos Estudiantes"}
          </Text>
        </View>

        <View style={styles.filaBotonesSuperiores}>
          <Link href="/" asChild>
            <TouchableOpacity style={styles.botonAccionClaro}>
              <Text style={styles.textoBotonRojoSm}>Panel Principal</Text>
            </TouchableOpacity>
          </Link>
          <TouchableOpacity
            style={styles.botonCrear}
            onPress={() => {
              setIsEditActive(false);
              setValCodigo("");
              setValNombre("");
              setValEmail("");
              setIsModalFormVisible(true);
            }}
          >
            <Text style={styles.textoBotonBlanco}>Registrar Nuevo Alumno</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Búsqueda por nombre o credencial..."
          value={inputBusqueda}
          onChangeText={(t) => {
            setInputBusqueda(t);
            actualizarVistaAlumnos(t);
          }}
        />

        <FlatList
          data={listadoAlumnos}
          keyExtractor={(item) => item.codigo}
          renderItem={({ item }) => (
            <View style={styles.filaTabla}>
              <View style={styles.columnaInfo}>
                <Text style={styles.textoPrincipal}>{item.nombre}</Text>
                <Text style={styles.textoSecundario}>
                  ID: {item.codigo} | Área: {item.programa_cod}
                </Text>
              </View>

              <View style={styles.columnaEmail}>
                <Text style={styles.textoEmail}>{item.email}</Text>
              </View>

              <View style={styles.columnaBotones}>
                <TouchableOpacity
                  style={styles.btnIconoEditar}
                  onPress={() => {
                    setValCodigo(item.codigo);
                    setValNombre(item.nombre);
                    setValEmail(item.email);
                    setValProgCod(item.programa_cod);
                    setIsEditActive(true);
                    setIsModalFormVisible(true);
                  }}
                >
                  <Text style={styles.textoBtnIcono}>✏️ Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnIconoBorrar}
                  onPress={() => gestionarBaja(item.codigo)}
                >
                  <Text style={styles.textoBtnIcono}>🗑️ Baja</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />

        <Modal visible={isModalFormVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {isEditActive ? "Actualizar Perfil" : "Ficha Estudiantil"}
              </Text>
              <TextInput
                style={[styles.input, isEditActive && { backgroundColor: "#f0f0f0" }]}
                placeholder="Código de Alumno"
                value={valCodigo}
                onChangeText={setValCodigo}
                editable={!isEditActive}
              />
              <TextInput
                style={styles.input}
                placeholder="Nombre Completo"
                value={valNombre}
                onChangeText={setValNombre}
              />
              <TextInput
                style={styles.input}
                placeholder="Correo Institucional"
                value={valEmail}
                onChangeText={setValEmail}
                keyboardType="email-address"
              />
              <TextInput
                style={[styles.input, !!filtroPrograma && { backgroundColor: "#f0f0f0" }]}
                placeholder="Código Programa"
                value={valProgCod}
                onChangeText={setValProgCod}
                editable={!filtroPrograma}
              />

              <TouchableOpacity style={styles.botonGuardar} onPress={procesarGuardado}>
                <Text style={styles.textoBotonBlanco}>Guardar Información</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.botonCerrar} onPress={() => setIsModalFormVisible(false)}>
                <Text style={styles.textoBotonBlanco}>Cancelar Acción</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <Modal visible={isModalBajaVisible} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalConfirmBox}>
              <Text style={styles.confirmTitle}>Solicitud de Eliminación</Text>
              <Text style={styles.confirmSubtitle}>
                El expediente del estudiante será removido permanentemente.
              </Text>
              <View style={styles.filaBotonesConfirmar}>
                <TouchableOpacity
                  style={styles.btnConfirmarEliminar}
                  onPress={confirmarBajaAlumno}
                >
                  <Text style={styles.textoBotonBlanco}>Confirmar Baja</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnConfirmarCancelar}
                  onPress={() => setIsModalBajaVisible(false)}
                >
                  <Text style={styles.textoBotonGris}>Regresar</Text>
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
  container: { flex: 1, padding: 16 },
  headerCentrado: {
    alignItems: "center",
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 10,
  },
  titleCentrado: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
    textAlign: "center",
  },
  filaBotonesSuperiores: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
    alignItems: "center",
  },
  botonAccionClaro: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#C4142B",
    backgroundColor: "#FFF",
  },
  botonCrear: {
    backgroundColor: "#c49b14",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    elevation: 2,
  },
  textoBotonBlanco: { color: "#FFF", fontWeight: "bold" },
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
  columnaInfo: { flex: 2 },
  columnaEmail: { flex: 2, paddingHorizontal: 10 },
  columnaBotones: { flex: 1.5, justifyContent: "flex-end", gap: 10 },
  textoPrincipal: { fontSize: 15, fontWeight: "600", color: "#333" },
  textoSecundario: { fontSize: 12, color: "#777", marginTop: 3 },
  textoEmail: { fontSize: 12, color: "#555" },
  btnIconoEditar: { backgroundColor: "#E3F2FD", padding: 10, borderRadius: 6 },
  btnIconoBorrar: { backgroundColor: "#FFEBEE", padding: 10, borderRadius: 6 },
  textoBtnIcono: { fontSize: 16 },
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