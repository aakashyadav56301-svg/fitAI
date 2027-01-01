import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeInUp, ZoomIn } from "react-native-reanimated";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Dumbbell,
  Flame,
  Activity,
  Zap,
  ScanFace,
  Utensils,
} from "lucide-react-native";
import { router } from "expo-router";

import { useTheme } from "@/constants/themecontext";
import { AuthService, AuthError } from "@/services/authservices";
import { ProfileService } from "@/services/profileservice";
import { authDraft } from "@/utils/authdraft";
import { profileStorage } from "@/utils/profilestorage";

export default function LoginScreen() {
  const { colors, isDark } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<"email" | "password" | null>(
    null
  );
  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });

  const validateForm = () => {
    const newErrors = {
      email: "",
      password: "",
    };

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      newErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    }

    setErrors(newErrors);

    return {
      isValid: !Object.values(newErrors).some(Boolean),
      cleanEmail,
    };
  };

  const clearFieldError = (field: keyof typeof errors) => {
    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  const handleLogin = async () => {
    if (isLoading) return;

    const { isValid, cleanEmail } = validateForm();
    if (!isValid) return;

    try {
      setIsLoading(true);

      const result = await AuthService.login(cleanEmail, password);

      if (result.otpRequired) {
        authDraft.setLogin(cleanEmail, password);

        router.push({
          pathname: "/auth/login/verify",
          params: {
            email: result.email || cleanEmail,
            otpExpiresInSeconds: String(result.otpExpiresInSeconds ?? 300),
          },
        });
      } else {
        authDraft.clearLogin();
        const userEmail = result.user?.email || result.email || cleanEmail;
        await profileStorage.setActiveEmail(userEmail);

        // Use backend onboarding state. Local profile cache can be empty on a
        // new install even when this account already completed onboarding.
        let isComplete = result.onboardingCompleted;
        if (isComplete === undefined) {
          const profile = await ProfileService.getProfile();
          isComplete = profile.onboardingCompleted;
          await profileStorage.saveProfileResponse(userEmail, profile);
        }

        if (isComplete) {
          router.replace("/tabs/home");
        } else {
          router.replace({
            pathname: "/auth/complete-profile",
            params: { email: userEmail },
          });
        }
      }
    } catch (error) {
      if (error instanceof AuthError) {
        switch (error.code) {
          case "INVALID_CREDENTIALS":
            Alert.alert(
              "Invalid Credentials",
              "The email or password you entered is incorrect."
            );
            break;

          case "OTP_COOLDOWN":
            Alert.alert(
              "Please Wait",
              error.message || "Please wait before requesting another OTP."
            );
            break;

          case "OTP_LIMIT":
          case "ACCOUNT_LOCKED":
          case "RATE_LIMITED":
            Alert.alert(
              "Please Try Again Later",
              error.message || "Too many attempts. Please try again later."
            );
            break;

          case "VALIDATION_ERROR":
            Alert.alert(
              "Invalid Details",
              error.message || "Please check your login information."
            );
            break;

          default:
            Alert.alert(
              "Login Failed",
              error.message || "Unable to log in right now."
            );
        }
      } else {
        Alert.alert(
          "Network Error",
          error instanceof Error
            ? error.message
            : "Unable to connect to the server. Please try again."
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {/* Decorative top background accents */}
        <View
          pointerEvents="none"
          style={[
            styles.glowOrb,
            { backgroundColor: colors.orange + (isDark ? "18" : "12") },
          ]}
        />

        {/* Animated Brand Header */}
        <Animated.View
          entering={ZoomIn.duration(480).springify()}
          style={styles.logoContainer}
        >
          <View style={styles.logoStage}>
            <View
              style={[
                styles.floatingBadgeLeft,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Dumbbell size={16} color={colors.orange} strokeWidth={2.2} />
            </View>

            <LinearGradient
              colors={["#FF974A", "#F4511E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logo}
            >
              <Activity size={36} color="#FFFFFF" strokeWidth={2.4} />
              <View style={styles.zapBadge}>
                <Zap size={12} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            </LinearGradient>

            <View
              style={[
                styles.floatingBadgeRight,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Flame size={16} color={colors.orange} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={[styles.brandName, { color: colors.text }]}>
            FIT<Text style={{ color: colors.orange }}>TRACK</Text>
          </Text>
          <Text style={[styles.tagline, { color: colors.secondary }]}>
            TRAIN SMARTER • LIVE STRONGER
          </Text>
        </Animated.View>

        {/* Fitness Feature Pills */}
        <Animated.View
          entering={FadeInDown.delay(120).duration(420)}
          style={styles.pillRow}
        >
          {[
            { icon: Dumbbell, label: "Workouts" },
            { icon: ScanFace, label: "AI Posture" },
            { icon: Utensils, label: "Smart Diet" },
          ].map(({ icon: Icon, label }) => (
            <View
              key={label}
              style={[
                styles.featurePill,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Icon size={13} color={colors.orange} strokeWidth={2.2} />
              <Text style={[styles.featurePillText, { color: colors.text }]}>
                {label}
              </Text>
            </View>
          ))}
        </Animated.View>

        {/* Main Form Card */}
        <Animated.View
          entering={FadeInUp.delay(200).duration(460)}
          style={[
            styles.formCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.headingContainer}>
            <Text style={[styles.heading, { color: colors.text }]}>
              Welcome Back
            </Text>
            <Text style={[styles.subHeading, { color: colors.secondary }]}>
              Sign in to pick up your streak and daily goals.
            </Text>
          </View>

          {/* Email */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.label, { color: colors.text }]}>
              Email Address
            </Text>

            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: colors.background,
                  borderColor: errors.email
                    ? colors.danger
                    : focusedField === "email"
                      ? colors.orange
                      : colors.border,
                },
              ]}
            >
              <Mail
                size={19}
                color={
                  focusedField === "email" ? colors.orange : colors.secondary
                }
              />

              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="you@example.com"
                placeholderTextColor={colors.secondary}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  clearFieldError("email");
                }}
                onFocus={() => setFocusedField("email")}
                onBlur={() => setFocusedField(null)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
                returnKeyType="next"
              />
            </View>

            {!!errors.email && (
              <Text style={styles.errorText}>{errors.email}</Text>
            )}
          </View>

          {/* Password */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.label, { color: colors.text }]}>Password</Text>

            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: colors.background,
                  borderColor: errors.password
                    ? colors.danger
                    : focusedField === "password"
                      ? colors.orange
                      : colors.border,
                },
              ]}
            >
              <Lock
                size={19}
                color={
                  focusedField === "password" ? colors.orange : colors.secondary
                }
              />

              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Enter your password"
                placeholderTextColor={colors.secondary}
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  clearFieldError("password");
                }}
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(null)}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!isLoading}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />

              <TouchableOpacity
                onPress={() => setShowPassword((previous) => !previous)}
                disabled={isLoading}
                hitSlop={8}
              >
                {showPassword ? (
                  <EyeOff size={19} color={colors.secondary} />
                ) : (
                  <Eye size={19} color={colors.secondary} />
                )}
              </TouchableOpacity>
            </View>

            {!!errors.password && (
              <Text style={styles.errorText}>{errors.password}</Text>
            )}
          </View>

          {/* Login CTA */}
          <TouchableOpacity
            activeOpacity={0.86}
            onPress={handleLogin}
            disabled={isLoading}
            style={styles.buttonWrapper}
          >
            <LinearGradient
              colors={["#FF974A", "#F4511E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loginButton}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.loginButtonText}>Continue</Text>
                  <ArrowRight size={20} color="#FFFFFF" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Sign Up Link */}
        <Animated.View
          entering={FadeInUp.delay(320).duration(420)}
          style={styles.bottomArea}
        >
          <View style={styles.signupContainer}>
            <Text style={{ color: colors.secondary, fontSize: 14 }}>
              Don&apos;t have an account?{" "}
            </Text>

            <TouchableOpacity
              onPress={() => router.push("/auth/signup")}
              disabled={isLoading}
            >
              <Text style={[styles.signupText, { color: colors.orange }]}>
                Sign Up
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.footerText, { color: colors.secondary }]}>
            A 6-digit verification code will be sent to your email.
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 64 : 48,
    paddingBottom: 100,
  },
  glowOrb: {
    position: "absolute",
    top: -90,
    alignSelf: "center",
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 18,
  },
  logoStage: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginBottom: 14,
  },
  logo: {
    width: 78,
    height: 78,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#F4511E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
  },
  zapBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 8,
    backgroundColor: "#171717CC",
    alignItems: "center",
    justifyContent: "center",
  },
  floatingBadgeLeft: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-10deg" }],
  },
  floatingBadgeRight: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "10deg" }],
  },
  brandName: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 3,
  },
  tagline: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2.2,
    marginTop: 5,
  },
  pillRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 22,
    flexWrap: "wrap",
  },
  featurePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  featurePillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  formCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
  },
  headingContainer: {
    marginBottom: 22,
  },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  subHeading: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 20,
  },
  fieldContainer: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  inputContainer: {
    height: 55,
    borderRadius: 15,
    borderWidth: 1.4,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 11,
  },
  input: {
    flex: 1,
    fontSize: 14,
    height: "100%",
  },
  errorText: {
    color: "#E53935",
    fontSize: 12,
    marginTop: 6,
  },
  buttonWrapper: {
    marginTop: 8,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#F4511E",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
  },
  loginButton: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  bottomArea: {
    marginTop: 24,
    alignItems: "center",
  },
  signupContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signupText: {
    fontSize: 14,
    fontWeight: "800",
  },
  footerText: {
    textAlign: "center",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 14,
    paddingHorizontal: 12,
  },
});
