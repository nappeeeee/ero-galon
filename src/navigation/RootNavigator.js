import React, { useContext } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthContext } from "../context/AuthContext";

import LoginScreen from "../screens/auth/LoginScreen";
import AdminDashboard from "../screens/admin/AdminDashboard";
import BuyerHome from "../screens/buyer/OrderScreen";
import CourierHome from "../screens/courier/CourierHome";
import NoRoleScreen from "../screens/common/NoRoleScreen";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { user, role, loading } = useContext(AuthContext);

  if (loading) return null; // Tunggu sampai context auth selesai load

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : role === "admin" ? (
          <Stack.Screen name="Admin" component={AdminDashboard} />
        ) : role === "pembeli" ? (
          <Stack.Screen name="Buyer" component={BuyerHome} />
        ) : role === "kurir" ? (
          <Stack.Screen name="Courier" component={CourierHome} />
        ) : (
          <Stack.Screen name="NoRole" component={NoRoleScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
