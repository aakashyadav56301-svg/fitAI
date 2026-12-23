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
  ArrowLeft,
  ArrowRight,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Dumbbell,
  HeartPulse,
  Trophy,
  Flame,
  Zap,
} from "lucide-react-native";
import { router } from "expo-router";

import { useTheme } from "@/constants/themecontext";
import { AuthService, AuthError } from "@/services/authservices";
import { authDraft } from "@/utils/authdraft";
import { profileStorage } from "@/utils/profilestorage";

export default function SignupScreen() {
  const { colors, isDark } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<
    "name" | "email" | "password" | "confirmPassword" | null
  >(null);

  const [errors, setErrors] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const validateForm = () => {
    const newErrors = {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    };

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      newErrors.name = "Full name is required.";
    } else if (cleanName.length < 2) {
      newErrors.name = "Please enter at least 2 characters.";
    }

    if (!cleanEmail) {
      newErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    } else if (password.length < 8 || password.length > 72) {
      newErrors.password = "Password must be between 8 and 72 characters.";
    } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      newErrors.password =
        "Password must contain at least one letter and one number.";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);

    return {
      isValid: !Object.values(newErrors).some(Boolean),
      cleanName,
      cleanEmail,
    };
  };

  const handleSignup = async () => {
    if (isLoading) return;

    const { isValid, cleanName, cleanEmail } = validateForm();
    if (!isValid) return;

    try {
      setIsLoading(true);

      // Calls POST /auth/signup -> { session, user, onboardingCompleted: false }
      const result = await AuthService.signup(
        cleanEmail,
        password,
        confirmPassword
      );

      authDraft.clearSignup();
      await profileStorage.saveBasicInfo(
        result.user.email || cleanEmail,
        cleanName
      );

      if (result.onboardingCompleted) {
        router.replace("/tabs/home");
      } else {
        router.replace({
          pathname: "/auth/complete-profile",
          params: {
            name: cleanName,
            email: result.user.email || cleanEmail,
          },
        });
      }
    } catch (error) {
      console.log("Signup API error:", error);

      if (error instanceof AuthError) {
        switch (error.code) {
          case "EMAIL_EXISTS":
            Alert.alert(
              "Already Registered",
              "An account with this email already exists.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Login",
                  onPress: () => router.replace("/auth/login"),
                },
              ]
            );
            break;

          case "VALIDATION_ERROR":
            Alert.alert(
              "Invalid Details",
              error.message || "Please check your signup information."
            );
            break;

          case "OTP_LIMIT":
          case "ACCOUNT_LOCKED":
          case "RATE_LIMITED":
            Alert.alert(
              "Please Try Again Later",
              error.message || "Too many requests. Please try again later."
            );
            break;

          case "OTP_COOLDOWN":
            Alert.alert(
              "Please Wait",
              error.message || "Please wait before trying again."
            );
            break;

          default:
            Alert.alert(
              "Signup Failed",
              error.message || "Unable to create your account."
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

  const clearFieldError = (field: keyof typeof errors) => {
    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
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
        <View
          pointerEvents="none"
          style={[
            styles.glowOrb,
            { backgroundColor: colors.orange + (isDark ? "18" : "12") },
          ]}
        />

        {/* Back Button */}
        <Animated.View entering={FadeInDown.duration(360)}>
          <TouchableOpacity
            style={[
              styles.backButton,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => router.back()}
            activeOpacity={0.75}
            disabled={isLoading}
          >
            <ArrowLeft size={20} color={colors.text} />
          </TouchableOpacity>
        </Animated.View>

        {/* Hero Brand Header */}
        <Animated.View
          entering={ZoomIn.delay(60).duration(460).springify()}
          style={styles.logoContainer}
        >
          <View style={styles.logoStage}>
            <View
              style={[
                styles.floatingBadgeLeft,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <HeartPulse size={16} color={colors.orange} strokeWidth={2.2} />
            </View>

            <LinearGradient
              colors={["#FF974A", "#F4511E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logo}
            >
              <Dumbbell size={32} color="#FFFFFF" strokeWidth={2.3} />
              <View style={styles.zapBadge}>
                <Zap size={12} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            </LinearGradient>

            <View
              style={[
                styles.floatingBadgeRight,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Trophy size={16} color={colors.orange} strokeWidth={2.2} />
            </View>
          </View>

          <Text style={[styles.brandName, { color: colors.text }]}>
            FIT<Text style={{ color: colors.orange }}>TRACK</Text>
          </Text>
          <Text style={[styles.tagline, { color: colors.secondary }]}>
            BUILD HABITS • TRACK PROGRESS
          </Text>
        </Animated.View>

        {/* Fitness Benefit Strip */}
        <Animated.View
          entering={FadeInDown.delay(140).duration(400)}
          style={styles.pillRow}
        >
          {[
            { icon: Flame, label: "Calorie Goals" },
            { icon: Dumbbell, label: "Custom Plans" },
            { icon: Trophy, label: "Daily Streaks" },
          ].map(({ icon: Icon, label }) => (
            <View
              key={label}
              style={[
                styles.featurePill,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Icon size={13} color={colors.orange} strokeWidth={2.2} />
              <Text style={[styles.featurePillText, { color: colors.text }]}>
                {label}
              </Text>
            </View>
          ))}
        </Animated.View>

        {/* Form Card */}
        <Animated.View
          entering={FadeInUp.delay(210).duration(460)}
          style={[
            styles.formCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.headingContainer}>
            <Text style={[styles.heading, { color: colors.text }]}>
              Create Account
            </Text>
            <Text style={[styles.subHeading, { color: colors.secondary }]}>
              Start your personalized fitness journey today.
            </Text>
          </View>

          {/* FULL NAME */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>

            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: colors.background,
                  borderColor: errors.name
                    ? colors.danger
                    : focusedField === "name"
                      ? colors.orange
                      : colors.border,
                },
              ]}
            >
              <User
                size={19}
                color={
                  focusedField === "name" ? colors.orange : colors.secondary
                }
              />

              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Enter your full name"
                placeholderTextColor={colors.secondary}
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  clearFieldError("name");
                }}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="words"
                autoCorrect={false}
                editable={!isLoading}
                returnKeyType="next"
              />
            </View>

            {!!errors.name && (
              <Text style={styles.errorText}>{errors.name}</Text>
            )}
          </View>

          {/* EMAIL */}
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

          {/* PASSWORD */}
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
                placeholder="Create a password"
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
                returnKeyType="next"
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

            <Text style={[styles.helperText, { color: colors.secondary }]}>
              Use 8–72 characters with at least one letter and one number.
            </Text>
          </View>

          {/* CONFIRM PASSWORD */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.label, { color: colors.text }]}>
              Confirm Password
            </Text>

            <View
              style={[
                styles.inputContainer,
                {
                  backgroundColor: colors.background,
                  borderColor: errors.confirmPassword
                    ? colors.danger
                    : focusedField === "confirmPassword"
                      ? colors.orange
                      : colors.border,
                },
              ]}
            >
              <ShieldCheck
                size={19}
                color={
                  focusedField === "confirmPassword"
                    ? colors.orange
                    : colors.secondary
                }
              />

              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Re-enter your password"
                placeholderTextColor={colors.secondary}
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  clearFieldError("confirmPassword");
                }}
                onFocus={() => setFocusedField("confirmPassword")}
                onBlur={() => setFocusedField(null)}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                editable={!isLoading}
                returnKeyType="done"
                onSubmitEditing={handleSignup}
              />

              <TouchableOpacity
                onPress={() => setShowConfirmPassword((previous) => !previous)}
                disabled={isLoading}
                hitSlop={8}
              >
                {showConfirmPassword ? (
                  <EyeOff size={19} color={colors.secondary} />
                ) : (
                  <Eye size={19} color={colors.secondary} />
                )}
              </TouchableOpacity>
            </View>

            {!!errors.confirmPassword && (
              <Text style={styles.errorText}>{errors.confirmPassword}</Text>
            )}
          </View>

          {/* CREATE ACCOUNT CTA */}
          <TouchableOpacity
            activeOpacity={0.86}
            onPress={handleSignup}
            disabled={isLoading}
            style={styles.buttonWrapper}
          >
            <LinearGradient
              colors={["#FF974A", "#F4511E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.signupButton}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.signupButtonText}>Create Account</Text>
                  <ArrowRight size={20} color="#FFFFFF" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Footer Links */}
        <Animated.View
          entering={FadeInUp.delay(320).duration(420)}
          style={styles.bottomArea}
        >
          <View style={styles.loginContainer}>
            <Text style={{ color: colors.secondary, fontSize: 14 }}>
              Already have an account?{" "}
            </Text>

            <TouchableOpacity
              onPress={() => router.replace("/auth/login")}
              disabled={isLoading}
            >
              <Text style={[styles.loginText, { color: colors.orange }]}>
                Login
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.footerText, { color: colors.secondary }]}>
            By creating an account, you agree to our Terms of Service and
            Privacy Policy.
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
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 56 : 40,
    paddingBottom: 100,
  },
  glowOrb: {
    position: "absolute",
    top: -100,
    alignSelf: "center",
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  logoStage: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginBottom: 12,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 24,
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
    bottom: 9,
    right: 9,
    width: 21,
    height: 21,
    borderRadius: 8,
    backgroundColor: "#171717CC",
    alignItems: "center",
    justifyContent: "center",
  },
  floatingBadgeLeft: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-10deg" }],
  },
  floatingBadgeRight: {
    width: 38,
    height: 38,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "10deg" }],
  },
  brandName: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 3,
  },
  tagline: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2.2,
    marginTop: 4,
  },
  pillRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 20,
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
    marginBottom: 20,
  },
  heading: {
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  subHeading: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 20,
  },
  fieldContainer: {
    marginBottom: 17,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  inputContainer: {
    height: 54,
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
  helperText: {
    fontSize: 11,
    marginTop: 6,
    lineHeight: 16,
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
  signupButton: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  signupButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  bottomArea: {
    marginTop: 22,
    alignItems: "center",
  },
  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  loginText: {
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
