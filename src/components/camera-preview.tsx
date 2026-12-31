import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Button, Alert, PermissionsAndroid } from 'react-native';
import { Camera, type CameraType } from 'expo-camera';
import { Platform } from 'react-native';

export const useCameraPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.check('android.permission.CAMERA');
    if (!result) return false;
    if (result === 'granted') return true;
    if (result === 'denied') {
      const result2 = await PermissionsAndroid.request('android.permission.CAMERA');
      return result2 === 'granted';
    }
    return false;
  } else {
    const result = await PermissionsAndroid.request('android.permission.Camera');
    return result === 'granted';
  }
};

export const useCamera = (type: CameraType = 'environment') => {
  const [camera, setCamera] = useState<Camera | null>(null);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    ;(async () => {
      const granted = await useCameraPermission();
      setHasPermission(granted);
      if (granted) {
        const camera = await Camera.getCamera();
        setCamera(camera);
      }
    })();
  }, []);

  const switchCamera = () => {
    if (camera) {
      Camera.switchCamera(camera);
    }
  };

  if (!hasPermission || !camera) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Camera type={type} style={styles.preview} flashMode="off" onMount={setCamera} />
    </View>
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  preview: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});

export default useCamera;