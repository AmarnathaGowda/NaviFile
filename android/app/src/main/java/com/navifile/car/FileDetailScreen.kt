package com.navifile.car

import android.text.format.Formatter
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.MessageTemplate
import androidx.car.app.model.Template
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Parked-safe detail view for a single file. Media playback and TTS land
 * in a later iteration; this screen keeps the projection driver-safe by
 * showing metadata only.
 */
class FileDetailScreen(
  carContext: CarContext,
  private val file: File,
) : Screen(carContext) {

  override fun onGetTemplate(): Template {
    val size = Formatter.formatShortFileSize(carContext, file.length())
    val modified = SimpleDateFormat("MMM d, yyyy", Locale.getDefault())
      .format(Date(file.lastModified()))

    return MessageTemplate.Builder("$size · $modified\n${file.path}")
      .setTitle(file.name)
      .setHeaderAction(Action.BACK)
      .addAction(
        Action.Builder()
          .setTitle("Close")
          .setOnClickListener { screenManager.pop() }
          .build(),
      )
      .build()
  }
}
