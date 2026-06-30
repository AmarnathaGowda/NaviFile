package com.navifile.car

import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.Session
import androidx.car.app.validation.HostValidator

/**
 * Entry point for Android Auto. The host (the car's head unit, or the
 * Desktop Head Unit emulator) binds to this service to drive the projected
 * UI. Runs in the app's process but independently of the React Native
 * runtime — file access happens natively in [FileBrowserScreen].
 */
class NaviFileCarAppService : CarAppService() {

  override fun createHostValidator(): HostValidator {
    // Debug builds accept any host so the DHU can connect; release builds
    // only trust the known Android Auto hosts shipped with the library.
    return if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) {
      HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
    } else {
      HostValidator.Builder(applicationContext)
        .addAllowedHosts(androidx.car.app.R.array.hosts_allowlist_sample)
        .build()
    }
  }

  override fun onCreateSession(): Session = NaviFileSession()
}
