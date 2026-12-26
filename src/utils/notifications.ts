import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@fittrack_notifications";
export type AppNotification = { id: string; title: string; message: string; time: number; read: boolean };

export const getNotifications = async (): Promise<AppNotification[]> =>
  JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]");

export const saveNotifications = (list: AppNotification[]) =>
  AsyncStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));

let queue: Promise<unknown> = Promise.resolve();
export const addNotification = (title: string, message = "") => {
  queue = queue
    .then(async () => {
      const item = { id: `${Date.now()}-${Math.random()}`, title, message, time: Date.now(), read: false };
      await saveNotifications([item, ...(await getNotifications())]);
    })
    .catch(() => {});
};