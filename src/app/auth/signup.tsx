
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
  ArrowLeft,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  ShieldCheck,
} from "lucide-react-native";

import { router } from "expo-router";

import { useTheme } from "@/constants/themecontext";
import {
  AuthService,
  AuthError,
} from "@/services/authservices";
import { authDraft } from "@/utils/authdraft";
import { profileStorage } from "@/utils/profilestorage";

export default function SignupScreen() {
  const { colors } = useTheme();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

  const [errors, setErrors] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // -----------------------------------------
  // FORM VALIDATION
  // -----------------------------------------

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
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      newErrors.password = "Password is required.";
    } else if (
      password.length < 8 ||
      password.length > 72
    ) {
      newErrors.password =
        "Password must be between 8 and 72 characters.";
    } else if (
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      newErrors.password =
        "Password must contain at least one letter and one number.";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword =
        "Please confirm your password.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword =
        "Passwords do not match.";
    }

    setErrors(newErrors);

    return {
      isValid: !Object.values(newErrors).some(Boolean),
      cleanName,
      cleanEmail,
    };
  };

  // -----------------------------------------
  // SIGNUP API
  // -----------------------------------------

  const handleSignup = async () => {
    if (isLoading) return;

    const { isValid, cleanName, cleanEmail } = validateForm();

    if (!isValid) return;

    try {
      setIsLoading(true);

      // Call backend signup API
      await AuthService.signup(
        cleanEmail,
        password,
        confirmPassword
      );

      // Save basic details and go straight to profile completion (no OTP on signup)
      authDraft.clearSignup();
      await profileStorage.saveBasicInfo(cleanEmail, cleanName);
      await profileStorage.setActiveEmail(cleanEmail);

      router.replace({
        pathname: "/auth/complete-profile",
        params: {
          name: cleanName,
          email: cleanEmail,
        },
      });
    } catch (error) {
      console.log("Signup API error:", error);

      if (error instanceof AuthError) {
        switch (error.code) {
          case "EMAIL_EXISTS":
            Alert.alert(
              "Already Registered",
              "An account with this email already exists.",
              [
                {
                  text: "Cancel",
                  style: "cancel",
                },
                {
                  text: "Login",
                  onPress: () =>
                    router.replace("/auth/login"),
                },
              ]
            );
            break;

          case "VALIDATION_ERROR":
            Alert.alert(
              "Invalid Details",
              error.message ||
                "Please check your signup information."
            );
            break;

          case "OTP_LIMIT":
          case "ACCOUNT_LOCKED":
          case "RATE_LIMITED":
            Alert.alert(
              "Please Try Again Later",
              error.message ||
                "Too many requests. Please try again later."
            );
            break;

          case "OTP_COOLDOWN":
            Alert.alert(
              "Please Wait",
              error.message ||
                "Please wait before requesting another OTP."
            );
            break;

          default:
            Alert.alert(
              "Signup Failed",
              error.message ||
                "Unable to create your account."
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

  // -----------------------------------------
  // INPUT ERROR CLEARING
  // -----------------------------------------

  const clearFieldError = (
    field: keyof typeof errors
  ) => {
    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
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
        {/* Back Button */}
        <TouchableOpacity
          style={[
            styles.backButton,
            { backgroundColor: colors.card },
          ]}
          onPress={() => router.back()}
          activeOpacity={0.7}
          disabled={isLoading}
        >
          <ArrowLeft size={21} color={colors.text} />
        </TouchableOpacity>

        {/* Logo */}
        <View style={styles.logoContainer}>
          <LinearGradient
            colors={["#FF8A3D", "#F4511E"]}
            style={styles.logo}
          >
            <UserPlus size={31} color="#FFFFFF" />
          </LinearGradient>

          <Text
            style={[
              styles.brandName,
              { color: colors.text },
            ]}
          >
            FitTrack
          </Text>
        </View>

        {/* Heading */}
        <View style={styles.headingContainer}>
          <Text
            style={[
              styles.heading,
              { color: colors.text },
            ]}
          >
            Create Account
          </Text>

          <Text
            style={[
              styles.subHeading,
              { color: colors.secondary },
            ]}
          >
            Start your fitness journey with FitTrack.
          </Text>
        </View>

        {/* FULL NAME */}
        <View style={styles.fieldContainer}>
          <Text
            style={[
              styles.label,
              { color: colors.text },
            ]}
          >
            Full Name
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.input,
                borderColor: errors.name
                  ? colors.danger
                  : colors.border,
              },
            ]}
          >
            <User size={20} color={colors.secondary} />

            <TextInput
              style={[
                styles.input,
                { color: colors.text },
              ]}
              placeholder="Enter your full name"
              placeholderTextColor={colors.secondary}
              value={name}
              onChangeText={(value) => {
                setName(value);
                clearFieldError("name");
              }}
              autoCapitalize="words"
              autoCorrect={false}
              editable={!isLoading}
              returnKeyType="next"
            />
          </View>

          {!!errors.name && (
            <Text style={styles.errorText}>
              {errors.name}
            </Text>
          )}
        </View>

        {/* EMAIL */}
        <View style={styles.fieldContainer}>
          <Text
            style={[
              styles.label,
              { color: colors.text },
            ]}
          >
            Email Address
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.input,
                borderColor: errors.email
                  ? colors.danger
                  : colors.border,
              },
            ]}
          >
            <Mail size={20} color={colors.secondary} />

            <TextInput
              style={[
                styles.input,
                { color: colors.text },
              ]}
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
            <Text style={styles.errorText}>
              {errors.email}
            </Text>
          )}
        </View>

        {/* PASSWORD */}
        <View style={styles.fieldContainer}>
          <Text
            style={[
              styles.label,
              { color: colors.text },
            ]}
          >
            Password
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.input,
                borderColor: errors.password
                  ? colors.danger
                  : colors.border,
              },
            ]}
          >
            <Lock size={20} color={colors.secondary} />

            <TextInput
              style={[
                styles.input,
                { color: colors.text },
              ]}
              placeholder="Create a password"
              placeholderTextColor={colors.secondary}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearFieldError("password");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!isLoading}
              returnKeyType="next"
            />

            <TouchableOpacity
              onPress={() =>
                setShowPassword((previous) => !previous)
              }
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
            <Text style={styles.errorText}>
              {errors.password}
            </Text>
          )}

          <Text
            style={[
              styles.helperText,
              { color: colors.secondary },
            ]}
          >
            Use 8–72 characters with at least one letter and one number.
          </Text>
        </View>

        {/* CONFIRM PASSWORD */}
        <View style={styles.fieldContainer}>
          <Text
            style={[
              styles.label,
              { color: colors.text },
            ]}
          >
            Confirm Password
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.input,
                borderColor: errors.confirmPassword
                  ? colors.danger
                  : colors.border,
              },
            ]}
          >
            <ShieldCheck
              size={20}
              color={colors.secondary}
            />

            <TextInput
              style={[
                styles.input,
                { color: colors.text },
              ]}
              placeholder="Re-enter your password"
              placeholderTextColor={colors.secondary}
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                clearFieldError("confirmPassword");
              }}
              secureTextEntry={!showConfirmPassword}
              autoCapitalize="none"
              editable={!isLoading}
              returnKeyType="done"
              onSubmitEditing={handleSignup}
            />

            <TouchableOpacity
              onPress={() =>
                setShowConfirmPassword((previous) => !previous)
              }
              disabled={isLoading}
            >
              {showConfirmPassword ? (
                <EyeOff size={20} color={colors.secondary} />
              ) : (
                <Eye size={20} color={colors.secondary} />
              )}
            </TouchableOpacity>
          </View>

          {!!errors.confirmPassword && (
            <Text style={styles.errorText}>
              {errors.confirmPassword}
            </Text>
          )}
        </View>

        {/* CREATE ACCOUNT BUTTON */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSignup}
          disabled={isLoading}
          style={styles.buttonWrapper}
        >
          <LinearGradient
            colors={["#FF8A3D", "#F4511E"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.signupButton}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.signupButtonText}>
                  Create Account
                </Text>
                <ArrowLeft
                  size={20}
                  color="#FFFFFF"
                  style={{
                    transform: [{ rotate: "180deg" }],
                  }}
                />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* LOGIN LINK */}
        <View style={styles.loginContainer}>
          <Text style={{ color: colors.secondary }}>
            Already have an account?{" "}
          </Text>

          <TouchableOpacity
            onPress={() => router.replace("/auth/login")}
            disabled={isLoading}
          >
            <Text style={styles.loginText}>
              Login
            </Text>
          </TouchableOpacity>
        </View>

        {/* FOOTER */}
        <Text
          style={[
            styles.footerText,
            { color: colors.secondary },
          ]}
        >
          By creating an account, you agree to our Terms of
          Service and Privacy Policy.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// -----------------------------------------
// STYLES
// -----------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: Platform.OS === "ios" ? 60 : 45,
    paddingBottom: 100,
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  logoContainer: {
    alignItems: "center",
    marginTop: 22,
    marginBottom: 25,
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

  helperText: {
    fontSize: 11,
    marginTop: 7,
    lineHeight: 16,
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

  signupButton: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },

  signupButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 27,
  },

  loginText: {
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
