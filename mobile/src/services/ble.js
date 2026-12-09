import { BleManager } from 'react-native-ble-plx';
import { PermissionsAndroid, Platform } from 'react-native';

export const bleManager = new BleManager();

export async function pedirPermissoesBLE() {
  if (Platform.OS === 'android') {
    await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    ]);
  }
}

export function escanearBeacons({ onBeacon, onErro }) {
  bleManager.startDeviceScan(null, { allowDuplicates: true }, (error, device) => {
    if (error) { onErro && onErro(error); return; }
    if (!device || !device.manufacturerData) return;

    const decoded = decodeIBeacon(device.manufacturerData);
    if (!decoded) return;

    onBeacon && onBeacon({
      uuid: decoded.uuid,
      major: decoded.major,
      minor: decoded.minor,
      rssi: device.rssi,
      id: device.id,
    });
  });

  return () => bleManager.stopDeviceScan();
}

function decodeIBeacon(base64) {
  try {
    const bin = atob(base64);
    if (bin.length < 25 || bin.charCodeAt(0) !== 0x4c) return null;
    const hex = [...bin.slice(4, 20)].map(c => c.charCodeAt(0).toString(16).padStart(2, '0'));
    const uuid = `${hex.slice(0,4).join('')}-${hex.slice(4,6).join('')}-${hex.slice(6,8).join('')}-${hex.slice(8,10).join('')}-${hex.slice(10,16).join('')}`.toUpperCase();
    const major = (bin.charCodeAt(20) << 8) | bin.charCodeAt(21);
    const minor = (bin.charCodeAt(22) << 8) | bin.charCodeAt(23);
    return { uuid, major, minor };
  } catch { return null; }
}

export function rssiParaProximidade(rssi) {
  if (rssi > -55) return 'imediato';
  if (rssi > -70) return 'proximo';
  if (rssi > -85) return 'distante';
  return 'longe';
}