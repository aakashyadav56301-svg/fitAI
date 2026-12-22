
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useColorScheme } from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  darkTheme,
  lightTheme,
  ThemeColors,
  ThemePreference,
} from "../constants/theme";

const STORAGE_KEY = "@fittrack_theme";

interface ThemeContextType {
  theme: ThemePreference;
  colors: ThemeColors;
  isDark: boolean;
  isReady: boolean;
  setTheme: (value: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined
);

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();

  const [theme, setThemeState] =
    useState<ThemePreference>("system");

  const [isReady, setIsReady] = useState(false);

  // Load previously selected theme
  useEffect(() => {
    const loadSavedTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          savedTheme === "light" ||
          savedTheme === "dark" ||
          savedTheme === "system"
        ) {
          setThemeState(savedTheme);
        }
      } catch (error) {
        console.log("Theme loading error:", error);
      } finally {
        setIsReady(true);
      }
    };

    loadSavedTheme();
  }, []);

  // Update and save theme
  const setTheme = useCallback(
    async (newTheme: ThemePreference) => {
      setThemeState(newTheme);

      try {
        await AsyncStorage.setItem(STORAGE_KEY, newTheme);
      } catch (error) {
        console.log("Theme saving error:", error);
      }
    },
    []
  );

  // Resolve the actual theme
  const isDark =
    theme === "system"
      ? systemScheme === "dark"
      : theme === "dark";

  const colors = isDark ? darkTheme : lightTheme;

  const value = useMemo(
    () => ({
      theme,
      colors,
      isDark,
      isReady,
      setTheme,
    }),
    [theme, colors, isDark, isReady, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// Custom hook for accessing theme
export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
}
