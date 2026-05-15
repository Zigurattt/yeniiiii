import { Feather } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { useAuth } from "@/src/auth";
import { colors, spacing, typography } from "@/src/theme";

export default function TabsLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!user) return <Redirect href="/welcome" />;

  const isLawyer = user.role === "lawyer";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarLabelStyle: { ...typography.caption, marginTop: 0 },
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: Platform.OS === "ios" ? 86 : 68,
          paddingTop: 8,
          paddingBottom: Platform.OS === "ios" ? 28 : 12,
        },
        tabBarItemStyle: { paddingVertical: 4 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Anasayfa",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused}>
              <Feather name="home" size={size - 2} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: isLawyer ? "Müvekkiller" : "Avukat Ara",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused}>
              <Feather name={isLawyer ? "users" : "search"} size={size - 2} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: "Randevular",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused}>
              <Feather name="calendar" size={size - 2} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Mesajlar",
          href: isLawyer ? null : undefined,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused}>
              <Feather name="message-circle" size={size - 2} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="panel"
        options={{
          title: "Panelim",
          href: isLawyer ? undefined : null,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused}>
              <Feather name="grid" size={size - 2} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused}>
              <Feather name="user" size={size - 2} color={color} />
            </TabIcon>
          ),
        }}
      />
    </Tabs>
  );
}

const TabIcon: React.FC<{ focused: boolean; children: React.ReactNode }> = ({
  focused,
  children,
}) => (
  <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>{children}</View>
);

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
    width: 36,
    height: 28,
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: "rgba(122,31,43,0.08)",
  },
});

// silence unused
spacing;
