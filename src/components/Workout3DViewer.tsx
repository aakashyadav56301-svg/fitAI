import React from 'react';
import { StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';

interface ExerciseData {
  id: string;
  name: string;
  kind: 'strength' | 'cardio' | 'mobility';
  equipment: string[];
  sets?: number;
  reps?: string;
  durationMinutes?: number;
  holdSeconds?: number;
}

interface Workout3DViewerProps {
  exercise?: ExerciseData;
  isVisible: boolean;
  onClose?: () => void;
}

export const Workout3DViewer: React.FC<Workout3DViewerProps> = ({ isVisible }) => {
  if (!isVisible) return null;

  return (
    <View style={styles.container}>
      <LottieView
        source={require('../../assets/models/Character Run Cycle.json')}
        autoPlay
        loop
        resizeMode="contain"
        style={styles.animation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  animation: {
    width: '100%',
    height: '100%',
  },
});
