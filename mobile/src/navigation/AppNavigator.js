import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

import LoginScreen from '../screens/LoginScreen';
import ResponsavelHome from '../screens/ResponsavelHome';
import MotoristaRota from '../screens/MotoristaRota';
import ProfessorChamada from '../screens/ProfessorChamada';
import AdminBeacon from '../screens/AdminBeacon';
import { Ionicons } from '@expo/vector-icons';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  const { user, loading } = useAuth();
  if (loading) return null;

  if (!user) return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
    </Stack.Navigator>
  );

  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary, headerShown: false }}>
      {user.role === 'responsavel' && (
        <Tab.Screen name="Início" component={ResponsavelHome} options={{ tabBarIcon: ({color}) => <Ionicons name="home" color={color} size={24} /> }} />
      )}
      {user.role === 'motorista' && (
        <Tab.Screen name="Rota" component={MotoristaRota} options={{ tabBarIcon: ({color}) => <Ionicons name="bus" color={color} size={24} /> }} />
      )}
      {user.role === 'professor' && (
        <Tab.Screen name="Chamada" component={ProfessorChamada} options={{ tabBarIcon: ({color}) => <Ionicons name="clipboard" color={color} size={24} /> }} />
      )}
      {user.role === 'admin' && (
        <Tab.Screen name="Beacons" component={AdminBeacon} options={{ tabBarIcon: ({color}) => <Ionicons name="bluetooth" color={color} size={24} /> }} />
      )}
    </Tab.Navigator>
  );
}