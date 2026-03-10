import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import db from '../db/database'; 
import { Plus, Search, Pen, Trash2, ArrowLeft } from 'lucide-react-native';


interface Student {
  codigo: string;
  nombre: string;
  correo: string;
  codigo_programa: string;
}

interface Program {
  codigo: string;
  nombre: string;
}

export default function EstudiantesScreen() {
  const router = useRouter();
  const { programCode } = useLocalSearchParams<{ programCode: string }>();
  
  const [program, setProgram] = useState<Program | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    correo: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (programCode) {
      loadProgram();
      loadStudents();
    }
  }, [programCode]);

  useEffect(() => {
    filterStudents();
  }, [searchQuery, students]);

  // --- NUEVAS FUNCIONES SQLITE ---

  const loadProgram = () => {
    try {
      // Obtenemos el programa actual de la tabla local
      const result = db.getFirstSync<Program>(
        'SELECT * FROM programs WHERE codigo = ?',
        [programCode]
      );
      setProgram(result);
    } catch (err) {
      setError('Error al cargar programa local');
    }
  };

  const loadStudents = () => {
    try {
      // Obtenemos estudiantes filtrados por programa
      const result = db.getAllSync<Student>(
        'SELECT * FROM students WHERE codigo_programa = ? ORDER BY codigo ASC',
        [programCode]
      );
      setStudents(result || []);
    } catch (err) {
      setError('Error al cargar estudiantes locales');
    }
  };

  const handleSave = () => {
    if (!validateForm()) return;

    try {
      if (editMode && currentStudent) {
        // Actualizar registro
        db.runSync(
          'UPDATE students SET nombre = ?, correo = ?, codigo = ? WHERE codigo = ?',
          [formData.nombre, formData.correo, formData.codigo, currentStudent.codigo]
        );
      } else {
        // Insertar nuevo registro
        db.runSync(
          'INSERT INTO students (codigo, nombre, correo, codigo_programa) VALUES (?, ?, ?, ?)',
          [formData.codigo, formData.nombre, formData.correo, programCode]
        );
      }
      setModalVisible(false);
      loadStudents(); // Recargar lista
    } catch (err: any) {
      setError('Error en la base de datos: ' + err.message);
    }
  };

  const handleDelete = (codigo: string) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro de eliminar este estudiante?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            try {
              db.runSync('DELETE FROM students WHERE codigo = ?', [codigo]);
              loadStudents();
            } catch (err) {
              Alert.alert('Error', 'No se pudo eliminar localmente');
            }
          },
        },
      ]
    );
  };

  // --- LÓGICA DE FILTRADO Y VALIDACIÓN (Igual a la original) ---

  const filterStudents = () => {
    if (!searchQuery.trim()) {
      setFilteredStudents(students);
      return;
    }
    const query = searchQuery.toLowerCase();
    const filtered = students.filter(
      (s) => s.codigo.toLowerCase().includes(query) || s.nombre.toLowerCase().includes(query)
    );
    setFilteredStudents(filtered);
  };

  const validateForm = () => {
    if (!formData.codigo.trim() || !formData.nombre.trim() || !formData.correo.trim()) {
      setError('Todos los campos son obligatorios');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.correo)) {
      setError('El correo electrónico no es válido');
      return false;
    }
    return true;
  };

  const openCreateModal = () => {
    setEditMode(false);
    setCurrentStudent(null);
    setFormData({ codigo: '', nombre: '', correo: '' });
    setError('');
    setModalVisible(true);
  };

  const openEditModal = (student: Student) => {
    setEditMode(true);
    setCurrentStudent(student);
    setFormData({ codigo: student.codigo, nombre: student.nombre, correo: student.correo });
    setError('');
    setModalVisible(true);
  };


  const renderStudentItem = ({ item }: { item: Student }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardCode}>{item.codigo}</Text>
          <Text style={styles.cardName}>{item.nombre}</Text>
          <Text style={styles.cardEmail}>{item.correo}</Text>
        </View>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={() => openEditModal(item)}>
          <Pen size={18} color="#fff" />
          <Text style={styles.actionButtonText}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDelete(item.codigo)}>
          <Trash2 size={18} color="#fff" />
          <Text style={styles.actionButtonText}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#2563eb" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Estudiantes</Text>
          {program && (
            <Text style={styles.headerSubtitle}>
              {program.codigo} - {program.nombre}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por código o nombre..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FlatList
        data={filteredStudents}
        renderItem={renderStudentItem}
        keyExtractor={(item) => item.codigo}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={<Text style={styles.emptyText}>No hay estudiantes registrados</Text>}
      />

      <TouchableOpacity style={styles.fab} onPress={openCreateModal}>
        <Plus size={28} color="#fff" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editMode ? 'Editar Estudiante' : 'Crear Estudiante'}</Text>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            
            <TextInput
              style={styles.input}
              placeholder="Código (máx. 4)"
              value={formData.codigo}
              onChangeText={(text) => setFormData({ ...formData, codigo: text })}
              maxLength={4}
            />
            <TextInput
              style={styles.input}
              placeholder="Nombre"
              value={formData.nombre}
              onChangeText={(text) => setFormData({ ...formData, nombre: text })}
            />
            <TextInput
              style={styles.input}
              placeholder="Correo"
              value={formData.correo}
              onChangeText={(text) => setFormData({ ...formData, correo: text })}
              keyboardType="email-address"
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
  },
  viewButton: {
    backgroundColor: '#2563eb',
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
  inputDisabled: {
    backgroundColor: '#f5f5f5',
    color: '#999',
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
