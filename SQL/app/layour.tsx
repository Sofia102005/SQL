import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
// Importamos la función que creamos en la carpeta db
import { initDB } from '../db/database'; 

export default function RootLayout() {
  // Mantenemos tu hook original
  useFrameworkReady();

  useEffect(() => {
    try {
      // Inicializamos SQLite al arrancar la app
      initDB();
      console.log("✅ Base de datos SQLite inicializada");
    } catch (error) {
      console.error("❌ Error al inicializar la base de datos:", error);
    }
  }, []);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Pantalla principal con Tabs */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        
        {/* Pantalla de estudiantes */}
        <Stack.Screen
          name="estudiantes"
          options={{
            headerShown: false,
            presentation: 'card',
          }}
        />
        
        {/* Pantalla de error 404 */}
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}