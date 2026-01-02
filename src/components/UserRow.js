import React from "react";
import { View, Text } from "react-native";

export default function UserRow({ item }) {
  return (
    <View
      style={{
        flexDirection: "row",
        paddingVertical: 8,
        borderBottomWidth: 0.5,
      }}
    >
      <Text style={{ flex: 1 }}>{item.name}</Text>
      <Text style={{ flex: 1 }}>{item.email}</Text>
    </View>
  );
}
