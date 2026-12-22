
export type ThemePreference = "light" | "dark" | "system";

export interface ThemeColors {
  background: string;
  card: string;
  cardLight: string;
  orange: string;
  orangeLight: string;
  text: string;
  secondary: string;
  border: string;
  green: string;
  input: string;
  tabBar: string;
  muted: string;
  danger: string;
}

export const Fonts = {
  sans: "SpaceMono",
  serif: "serif",
  rounded: "normal",
  mono: "SpaceMono",
};

export const lightTheme: ThemeColors = {
  background: "#F4F4F0",
  card: "#FFFFFF",
  cardLight: "#ECECE8",
  orange: "#F07820",
  orangeLight: "#FF974A",
  text: "#171717",
  secondary: "#777777",
  border: "#E3E3DF",
  green: "#209B70",
  input: "#FFFFFF",
  tabBar: "#FFFFFF",
  muted: "#E9E9E5",
  danger: "#DC4545",
};

export const darkTheme: ThemeColors = {
  background: "#101112",
  card: "#1C1D20",
  cardLight: "#242528",
  orange: "#FF7A18",
  orangeLight: "#FF9B45",
  text: "#FFFFFF",
  secondary: "#A5A5A5",
  border: "#343438",
  green: "#36C98F",
  input: "#242528",
  tabBar: "#18191B",
  muted: "#303034",
  danger: "#FF6262",
};
