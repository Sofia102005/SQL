import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
// 1. Importamos la base de datos local
import { Pen, Plus, Search, Trash2, Users } from 'lucide-react-native';
import db from '../../db/database';

// Definimos la interfaz localmente
interface Program {
  codigo: string;
  nombre: string;
}

export default function ProgramasScreen() {
  const router = useRouter();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [filteredPrograms, setFilteredPrograms] = useState<Program[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentProgram, setCurrentProgram] = useState<Program | null>(null);
  const [formData, setFormData] = useState({ codigo: '', nombre: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    loadPrograms();
  }, []);

  useEffect(() => {
    filterPrograms();
  }, [searchQuery, programs]);

  // --- LÓGICA SQLITE ---

  const loadPrograms = () => {
    try {
      const result = db.getAllSync<Program>('SELECT * FROM programs ORDER BY codigo ASC');
      setPrograms(result || []);
    } catch (err) {
      setError('Error al cargar programas locales');
    }
  };

  const handleSave = () => {
    if (!validateForm()) return;

    try {
      if (editMode && currentProgram) {
        // Actualizar en SQLite
        db.runSync(
          'UPDATE programs SET nombre = ? WHERE codigo = ?',
          [formData.nombre, currentProgram.codigo]
        );
      } else {
        // Insertar en SQLite
        db.runSync(
          'INSERT INTO programs (codigo, nombre) VALUES (?, ?)',
          [formData.codigo, formData.nombre]
        );
      }
      setModalVisible(false);
      loadPrograms();
    } catch (err: any) {
      if (err.message.includes('UNIQUE')) {
        setError('El código del programa ya existe');
      } else {
        setError('Error al guardar: ' + err.message);
      }
    }
  };

  const handleDelete = (codigo: string) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro? Se eliminarán también todos los estudiantes de este programa.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            try {
              db.runSync('DELETE FROM programs WHERE codigo = ?', [codigo]);
              loadPrograms();
            } catch (err) {
              Alert.alert('Error', 'No se pudo eliminar el programa');
            }
          },
        },
      ]
    );
  };

  // --- NAVEGACIÓN Y FILTROS ---

  const filterPrograms = () => {
    if (!searchQuery.trim()) {
      setFilteredPrograms(programs);
      return;
    }
    const query = searchQuery.toLowerCase();
    const filtered = programs.filter(
      (p) => p.codigo.toLowerCase().includes(query) || p.nombre.toLowerCase().includes(query)
    );
    setFilteredPrograms(filtered);
  };

  const validateForm = () => {
    if (!formData.codigo.trim() || !formData.nombre.trim()) {
      setError('Todos los campos son obligatorios');
      return false;
    }
    return true;
  };

  const openCreateModal = () => {
    setEditMode(false);
    setFormData({ codigo: '', nombre: '' });
    setError('');
    setModalVisible(true);
  };

  const openEditModal = (program: Program) => {
    setEditMode(true);
    setCurrentProgram(program);
    setFormData({ codigo: program.codigo, nombre: program.nombre });
    setError('');
    setModalVisible(true);
  };

  const navigateToStudents = (programCode: string) => {
    router.push({
      pathname: '/estudiantes',
      params: { programCode },
    });
  };

  const renderProgramItem = ({ item }: { item: Program }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardCode}>{item.codigo}</Text>
          <Text style={styles.cardName}>{item.nombre}</Text>
        </View>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity
          onPress={() => navigateToStudents(item.codigo)}>
          <Users size={18} color="#fff" />
          <Text style={styles.actionButtonText}>Estudiantes</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => openEditModal(item)}>
          <Pen size={18} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDelete(item.codigo)}>
          <Trash2 size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Search size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar programa..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FlatList
        data={filteredPrograms}
        renderItem={renderProgramItem}
        keyExtractor={(item) => item.codigo}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={<Text style={styles.emptyText}>No hay programas registrados</Text>}
      />

      <TouchableOpacity style={styles.fab} onPress={openCreateModal}>
        <Plus size={28} color="#fff" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editMode ? 'Editar' : 'Nuevo'} Programa</Text>
            <TextInput
              placeholder="Código"
              value={formData.codigo}
              onChangeText={(t) => setFormData({ ...formData, codigo: t })}
              editable={!editMode}
            />
            <TextInput
              style={styles.input}
              placeholder="Nombre"
              value={formData.nombre}
              onChangeText={(t) => setFormData({ ...formData, nombre: t })}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => setModalVisible(false)}>
                <Text style={styles.buttonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleSave}>
                <Text style={styles.buttonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  backButton: {
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  listContainer: {
    padding: 16,
    paddingTop: 0,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    marginBottom: 12,
  },
  cardInfo: {
    flex: 1,
  },
  cardCode: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2563eb',
    marginBottom: 4,
  },
  cardName: {
    fontSize: 16,
    color: '#333',
    marginBottom: 2,
  },
  cardEmail: {
    fontSize: 14,
    color: '#666',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
    flex: 1,
  },
  editButton: {
    backgroundColor: '#059669',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#6b7280',
  },
  saveButton: {
    backgroundColor: '#2563eb',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 16,
    marginTop: 32,
  },
});
