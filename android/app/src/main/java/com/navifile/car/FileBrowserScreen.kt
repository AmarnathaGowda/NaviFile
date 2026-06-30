package com.navifile.car

import android.os.Environment
import android.text.format.Formatter
import androidx.activity.OnBackPressedCallback
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.constraints.ConstraintManager
import androidx.car.app.model.Action
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.MessageTemplate
import androidx.car.app.model.Row
import androidx.car.app.model.Template
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val FALLBACK_LIST_LIMIT = 6

/**
 * Browses the local file system on the car screen.
 *
 * Folder navigation mutates an internal directory stack and re-renders this
 * single Screen instead of pushing one Screen per folder: Android Auto hosts
 * cap the template stack at 5 levels, which a real directory tree would
 * exceed almost immediately. The host's back affordance is intercepted to
 * pop the internal stack first.
 *
 * Entries mirror the JS explorer's shape ({name, path, isDirectory, size,
 * mtime}) so both surfaces present the same model of the file system.
 */
class FileBrowserScreen(carContext: CarContext) : Screen(carContext) {

  /** Empty stack = the quick-roots view (mirrors getRoots() in fileSystem.js). */
  private val directoryStack = ArrayDeque<File>()

  private val dateFormat = SimpleDateFormat("MMM d, yyyy", Locale.getDefault())

  init {
    carContext.onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          if (directoryStack.isNotEmpty()) {
            directoryStack.removeLast()
            invalidate()
          } else {
            carContext.finishCarApp()
          }
        }
      },
    )
  }

  override fun onGetTemplate(): Template {
    val currentDirectory = directoryStack.lastOrNull()
      ?: return rootsTemplate()

    if (!hasAllFilesAccess() && !isAppPrivate(currentDirectory)) {
      return permissionTemplate()
    }

    val children = currentDirectory.listFiles()
      ?: return permissionTemplate()

    val sorted = children.sortedWith(
      compareByDescending<File> { it.isDirectory }.thenBy { it.name.lowercase(Locale.getDefault()) },
    )

    val limit = contentLimit()
    val truncated = sorted.size > limit
    val visible = if (truncated) sorted.take(limit - 1) else sorted

    val listBuilder = ItemList.Builder().setNoItemsMessage("This folder is empty")
    visible.forEach { listBuilder.addItem(entryRow(it)) }
    if (truncated) {
      listBuilder.addItem(
        Row.Builder()
          .setTitle("Showing ${visible.size} of ${sorted.size} items")
          .addText("Use the phone app for the full list")
          .build(),
      )
    }

    return ListTemplate.Builder()
      .setSingleList(listBuilder.build())
      .setTitle(currentDirectory.name.ifEmpty { "Storage" })
      .setHeaderAction(Action.BACK)
      .build()
  }

  private fun rootsTemplate(): Template {
    val listBuilder = ItemList.Builder()
    roots().forEach { (label, dir) ->
      listBuilder.addItem(
        Row.Builder()
          .setTitle(label)
          .addText(dir.path)
          .setBrowsable(true)
          .setOnClickListener { open(dir) }
          .build(),
      )
    }
    return ListTemplate.Builder()
      .setSingleList(listBuilder.build())
      .setTitle("NaviFile")
      .setHeaderAction(Action.APP_ICON)
      .build()
  }

  private fun permissionTemplate(): Template =
    MessageTemplate.Builder(
      "NaviFile needs \"All files access\" to browse this folder.\n" +
        "Open NaviFile on your phone and grant it from the file explorer.",
    )
      .setTitle("Storage access needed")
      .setHeaderAction(Action.BACK)
      .build()

  private fun entryRow(file: File): Row {
    val builder = Row.Builder().setTitle(file.name)
    if (file.isDirectory) {
      builder
        .addText("Folder")
        .setBrowsable(true)
        .setOnClickListener { open(file) }
    } else {
      val size = Formatter.formatShortFileSize(carContext, file.length())
      val modified = dateFormat.format(Date(file.lastModified()))
      builder
        .addText("$size · $modified")
        .setOnClickListener {
          screenManager.push(FileDetailScreen(carContext, file))
        }
    }
    return builder.build()
  }

  private fun open(directory: File) {
    directoryStack.addLast(directory)
    invalidate()
  }

  /** Same starting points as the phone explorer's quick-root chips. */
  private fun roots(): List<Pair<String, File>> {
    @Suppress("DEPRECATION")
    val external = Environment.getExternalStorageDirectory()
    return listOf(
      "Storage" to external,
      "Download" to File(external, "Download"),
      "Music" to File(external, "Music"),
      "Movies" to File(external, "Movies"),
      "DCIM" to File(external, "DCIM"),
      "App data" to carContext.filesDir,
    )
  }

  private fun hasAllFilesAccess(): Boolean = Environment.isExternalStorageManager()

  private fun isAppPrivate(directory: File): Boolean =
    directory.path.startsWith(carContext.filesDir.parentFile?.path ?: "")

  private fun contentLimit(): Int = try {
    carContext
      .getCarService(ConstraintManager::class.java)
      .getContentLimit(ConstraintManager.CONTENT_LIMIT_TYPE_LIST)
  } catch (e: Exception) {
    FALLBACK_LIST_LIMIT
  }
}
