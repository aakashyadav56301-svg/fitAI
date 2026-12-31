import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { takePicture } from '@react-native-camera/google-vision';
import { consume } from '@react-three/drei';
import { pose, files } from '@mediapipe/tasks-vision';

export const usePoseLandmarks = (image: string) => {
  const [landmarks, setLandmarks] = React.useState<
    | {
        x: number;
        y: number;
        z: number;
      }[]
    | null>;
  const [isProcessing, setIsProcessing] = React.useState(false);

  React.useEffect(() => {
    ;(async () => {
      setIsProcessing(true);
      try {
        // Initialize the pose landmarker
        const result = await pose.PoseLandmarker.createFromOptions(
          {
            baseOptions: {
              modelPath: 'pose_landmarker_lite.task',
              runningMode: 'IMAGE',
            },
          });
        const image = await files.readFile(image, 'image');
        const detectionResult = pose.PoseLandmarker.detectForVideo(
          result,
          undefined,
          undefined,
        );
        setLandmarks(
          detectionResult.landmarks?.map((landmark) => ({
            x: landmark.x,
            y: landmark.y,
            z: landmark.z,
          })) ?? null,
        );
      } catch (e) {
        console.error(e);
      } finally {
        setIsProcessing(false);
      }
    })();
  }, [image]);

  return { landmarks, isProcessing };
};