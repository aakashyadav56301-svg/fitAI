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
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ArrowRight,
} from "lucide-react-native";
import { router } from "expo-router";

import { useTheme } from "@/constants/themecontext";
import { AuthService, AuthError } from "@/services/authservices";
import { authDraft } from "@/utils/authdraft";
import { profileStorage } from "@/utils/profilestorage";

export default function LoginScreen() {
  const { colors } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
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
        await profileStorage.setActiveEmail(cleanEmail);
        const isComplete = await profileStorage.isProfileComplete(cleanEmail);

        if (isComplete) {
          router.replace("/tabs/home");
        } else {
          router.replace({
            pathname: "/auth/complete-profile",
            params: { email: cleanEmail },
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
        <View style={styles.logoContainer}>
          <LinearGradient
            colors={["#FF8A3D", "#F4511E"]}
            style={styles.logo}
          >
            <LogIn size={31} color="#FFFFFF" />
          </LinearGradient>

          <Text style={[styles.brandName, { color: colors.text }]}>
            FitTrack
          </Text>
        </View>

        <View style={styles.headingContainer}>
          <Text style={[styles.heading, { color: colors.text }]}>
            Welcome Back
          </Text>

          <Text style={[styles.subHeading, { color: colors.secondary }]}>
            Log in to continue your fitness journey.
          </Text>
        </View>

        <View style={styles.fieldContainer}>
          <Text style={[styles.label, { color: colors.text }]}>
            Email Address
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.input,
                borderColor: errors.email ? colors.danger : colors.border,
              },
            ]}
          >
            <Mail size={20} color={colors.secondary} />

            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Enter your email"
              placeholderTextColor={colors.secondary}
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearFieldError("email");
              }}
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

        <View style={styles.fieldContainer}>
          <Text style={[styles.label, { color: colors.text }]}>
            Password
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.input,
                borderColor: errors.password ? colors.danger : colors.border,
              },
            ]}
          >
            <Lock size={20} color={colors.secondary} />

            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Enter your password"
              placeholderTextColor={colors.secondary}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearFieldError("password");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!isLoading}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              onPress={() => setShowPassword((previous) => !previous)}
              disabled={isLoading}
            >
              {showPassword ? (
                <EyeOff size={20} color={colors.secondary} />
              ) : (
                <Eye size={20} color={colors.secondary} />
              )}
            </TouchableOpacity>
          </View>

          {!!errors.password && (
            <Text style={styles.errorText}>{errors.password}</Text>
          )}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleLogin}
          disabled={isLoading}
          style={styles.buttonWrapper}
        >
          <LinearGradient
            colors={["#FF8A3D", "#F4511E"]}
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

        <View style={styles.signupContainer}>
          <Text style={{ color: colors.secondary }}>
            Don&apos;t have an account?{" "}
          </Text>

          <TouchableOpacity
            onPress={() => router.push("/auth/signup")}
            disabled={isLoading}
          >
            <Text style={styles.signupText}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.footerText, { color: colors.secondary }]}>
          A 6-digit verification code will be sent to your email.
        </Text>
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
    paddingHorizontal: 25,
    paddingTop: Platform.OS === "ios" ? 60 : 45,
    paddingBottom: 100,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 28,
  },
  logo: {
    width: 65,
    height: 65,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 21,
    fontWeight: "800",
    marginTop: 10,
  },
  headingContainer: {
    marginBottom: 30,
  },
  heading: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  subHeading: {
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },
  fieldContainer: {
    marginBottom: 21,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 9,
  },
  inputContainer: {
    height: 57,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    gap: 12,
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
    marginTop: 13,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#F4511E",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.22,
    shadowRadius: 8,
  },
  loginButton: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  signupContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 27,
  },
  signupText: {
    color: "#F46A2A",
    fontSize: 14,
    fontWeight: "800",
  },
  footerText: {
    textAlign: "center",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 28,
    paddingHorizontal: 8,
  },
});
