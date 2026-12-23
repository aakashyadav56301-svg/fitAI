
import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Activity, Zap } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthService } from "@/services/authservices";
import { tokenStorage } from "@/utils/tokenstorage";
import { profileStorage } from "@/utils/profilestorage";

const ONBOARDING_KEY = "@fittrack_onboarding_completed";

export default function SplashScreen() {
  useEffect(() => {
    let active = true;

    const startApp = async () => {
      let completed = false;
      let targetRoute:
        | "/tabs/home"
        | "/auth/complete-profile"
        | "/auth/login"
        | "/auth/onboarding" = "/auth/onboarding";
      let routeParams: { email?: string } | undefined;

      try {
        const value = await AsyncStorage.getItem(ONBOARDING_KEY);
        completed = value === "true";

        const session = await tokenStorage.getSession();
        if (session) {
          try {
            const me = await AuthService.getMe();
            await profileStorage.setActiveEmail(me.email);

            if (me.onboardingCompleted) {
              targetRoute = "/tabs/home";
            } else {
              targetRoute = "/auth/complete-profile";
              routeParams = { email: me.email };
            }
          } catch {
            // Session expired or unreachable — fall back to login/onboarding.
            targetRoute = completed ? "/auth/login" : "/auth/onboarding";
          }
        } else {
          targetRoute = completed ? "/auth/login" : "/auth/onboarding";
        }
      } catch (error) {
        console.log("Startup routing error:", error);
        targetRoute = completed ? "/auth/login" : "/auth/onboarding";
      }

      await new Promise((resolve) => setTimeout(resolve, 1500));

      if (!active) return;

      if (routeParams) {
        router.replace({ pathname: targetRoute, params: routeParams });
      } else {
        router.replace(targetRoute);
      }
    };

    startApp();

    return () => {
      active = false;
    };
  }, []);

  return (
    <LinearGradient
      colors={["#FF974A", "#F07820", "#D95C13"]}
      style={styles.container}
    >
      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <Activity size={55} color="#F07820" strokeWidth={2.5} />

          <View style={styles.zap}>
            <Zap size={21} color="#FFFFFF" fill="#FFFFFF" />
          </View>
        </View>

        <Text style={styles.title}>FITTRACK</Text>

        <Text style={styles.subtitle}>
          YOUR FITNESS. YOUR JOURNEY.
        </Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.loader}>
          <View style={styles.loaderFill} />
        </View>

        <Text style={styles.loading}>
          GETTING THINGS READY...
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  logoContainer: {
    alignItems: "center",
  },
  logo: {
    height: 115,
    width: 115,
    borderRadius: 35,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,
  },
  zap: {
    position: "absolute",
    bottom: 18,
    right: 17,
    backgroundColor: "#F07820",
    borderRadius: 12,
    padding: 4,
  },
  title: {
    fontSize: 34,
    color: "#FFFFFF",
    fontWeight: "900",
    letterSpacing: 4,
  },
  subtitle: {
    color: "#FFFFFFDD",
    fontSize: 10,
    letterSpacing: 3,
    marginTop: 9,
    fontWeight: "700",
  },
  bottom: {
    position: "absolute",
    bottom: 65,
    alignItems: "center",
  },
  loader: {
    height: 4,
    width: 125,
    backgroundColor: "#FFFFFF50",
    borderRadius: 10,
    overflow: "hidden",
  },
  loaderFill: {
    width: "70%",
    height: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
  },
  loading: {
    color: "#FFFFFFDD",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: 12,
  },
});
