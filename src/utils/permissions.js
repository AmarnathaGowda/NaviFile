import { Linking, PermissionsAndroid, Platform } from 'react-native';

/**
 * Storage permission strategy:
 *   iOS          — the app sandbox is always readable; nothing to request.
 *   Android ≤12  — runtime READ_EXTERNAL_STORAGE prompt.
 *   Android 13+  — runtime READ_MEDIA_* prompts (covers media collections).
 *   Android 11+  — full directory traversal additionally needs the
 *                  "All files access" special permission, which can only be
 *                  granted on a system settings screen (no runtime dialog).
 */

export async function requestStoragePermissions() {
  if (Platform.OS !== 'android') {
    return true;
  }

  if (Platform.Version >= 33) {
    const results = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
      PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
    ]);
    return Object.values(results).some(
      status => status === PermissionsAndroid.RESULTS.GRANTED,
    );
  }

  const status = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
  );
  return status === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Opens the system "All files access" settings screen (MANAGE_EXTERNAL_STORAGE).
 * Falls back to the app's own settings page on devices without that screen.
 */
export async function openAllFilesAccessSettings() {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    await Linking.sendIntent('android.settings.MANAGE_ALL_FILES_ACCESS_PERMISSION');
  } catch (e) {
    await Linking.openSettings();
  }
}

export function isPermissionError(error) {
  const message = String(error?.message || error || '');
  return (
    error?.code === 'EACCES' ||
    error?.code === 'EPERM' ||
    /permission denied|eacces|eperm/i.test(message)
  );
}
