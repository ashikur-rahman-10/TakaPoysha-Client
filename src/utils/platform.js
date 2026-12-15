import { Capacitor } from "@capacitor/core";

// true inside the Android app (Capacitor), false in a normal browser
export const isNative = () => Capacitor.isNativePlatform();
