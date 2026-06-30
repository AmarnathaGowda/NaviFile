package com.navifile.car

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.support.v4.media.MediaBrowserCompat.MediaItem
import android.support.v4.media.MediaDescriptionCompat
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.media.MediaBrowserServiceCompat
import androidx.media.session.MediaButtonReceiver
import java.io.File
import java.util.Locale

/**
 * Android Auto MEDIA browser for NaviFile's local audio.
 *
 * Why this exists alongside the POI [NaviFileCarAppService]: Android Auto
 * detects POI template apps but does not list them in the car launcher. The
 * media category IS reliably listed (it's how Spotify/VLC/etc. appear), and
 * it matches NaviFile's purpose — browsing and playing local audio in the
 * car. AA binds this service directly; the React Native runtime never starts,
 * so projection is independent of the phone UI.
 *
 * Browse tree mirrors the phone explorer's quick roots; tapping an audio file
 * plays it through a MediaSession-backed MediaPlayer with folder-sibling
 * next/previous.
 */
class NaviFileMediaService : MediaBrowserServiceCompat() {

  private lateinit var session: MediaSessionCompat
  private var player: MediaPlayer? = null
  private var folderQueue: List<File> = emptyList()
  private var queueIndex: Int = -1

  companion object {
    private const val ROOT_ID = "__ROOT__"
    private const val FOLDER_PREFIX = "folder:"
    private const val AUDIO_PREFIX = "audio:"
    private const val CHANNEL_ID = "navifile_playback"
    private const val NOTIF_ID = 0x4E41 // 'NA'
    private val AUDIO_EXT =
      setOf("mp3", "m4a", "aac", "wav", "flac", "ogg", "oga", "opus", "mka", "wma")
  }

  // MARK: - Lifecycle

  override fun onCreate() {
    super.onCreate()
    session = MediaSessionCompat(this, "NaviFileMediaService").apply {
      setCallback(callback)
      setPlaybackState(stateBuilder(PlaybackStateCompat.STATE_NONE, 0))
    }
    sessionToken = session.sessionToken
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    MediaButtonReceiver.handleIntent(session, intent)
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    player?.release()
    player = null
    session.release()
    super.onDestroy()
  }

  // MARK: - Browsing

  override fun onGetRoot(
    clientPackageName: String,
    clientUid: Int,
    rootHints: Bundle?,
  ): BrowserRoot = BrowserRoot(ROOT_ID, null)

  override fun onLoadChildren(parentId: String, result: Result<MutableList<MediaItem>>) {
    // File IO off the main thread to avoid ANRs on large directories.
    result.detach()
    Thread {
      result.sendResult(buildChildren(parentId))
    }.start()
  }

  private fun buildChildren(parentId: String): MutableList<MediaItem> {
    val items = ArrayList<MediaItem>()
    when {
      parentId == ROOT_ID ->
        roots().forEach { (label, dir) ->
          items.add(browsable("$FOLDER_PREFIX${dir.absolutePath}", label, dir.absolutePath))
        }

      parentId.startsWith(FOLDER_PREFIX) -> {
        val dir = File(parentId.removePrefix(FOLDER_PREFIX))
        val children = dir.listFiles() ?: return items
        children
          .sortedWith(
            compareByDescending<File> { it.isDirectory }
              .thenBy { it.name.lowercase(Locale.getDefault()) },
          )
          .forEach { file ->
            when {
              file.isDirectory ->
                items.add(browsable("$FOLDER_PREFIX${file.absolutePath}", file.name, file.absolutePath))
              isAudio(file) ->
                items.add(playable("$AUDIO_PREFIX${file.absolutePath}", file.nameWithoutExtension))
            }
          }
      }
    }
    return items
  }

  /** Same quick roots as the phone explorer, audio-first ordering. */
  private fun roots(): List<Pair<String, File>> {
    @Suppress("DEPRECATION")
    val external = Environment.getExternalStorageDirectory()
    return listOf(
      "Music" to File(external, "Music"),
      "Download" to File(external, "Download"),
      "Podcasts" to File(external, "Podcasts"),
      "Audiobooks" to File(external, "Audiobooks"),
      "Storage" to external,
      "App data" to filesDir,
    )
  }

  private fun browsable(mediaId: String, title: String, subtitle: String): MediaItem {
    val desc = MediaDescriptionCompat.Builder()
      .setMediaId(mediaId)
      .setTitle(title)
      .setSubtitle(subtitle)
      .build()
    return MediaItem(desc, MediaItem.FLAG_BROWSABLE)
  }

  private fun playable(mediaId: String, title: String): MediaItem {
    val desc = MediaDescriptionCompat.Builder()
      .setMediaId(mediaId)
      .setTitle(title)
      .build()
    return MediaItem(desc, MediaItem.FLAG_PLAYABLE)
  }

  private fun isAudio(file: File): Boolean =
    file.isFile && file.extension.lowercase(Locale.getDefault()) in AUDIO_EXT

  // MARK: - Playback

  private val callback = object : MediaSessionCompat.Callback() {
    override fun onPlayFromMediaId(mediaId: String, extras: Bundle?) {
      if (!mediaId.startsWith(AUDIO_PREFIX)) return
      val file = File(mediaId.removePrefix(AUDIO_PREFIX))
      // Build the sibling queue so next/previous walk the folder's audio.
      folderQueue = (file.parentFile?.listFiles() ?: emptyArray())
        .filter { isAudio(it) }
        .sortedBy { it.name.lowercase(Locale.getDefault()) }
      queueIndex = folderQueue.indexOfFirst { it.absolutePath == file.absolutePath }
      play(file)
    }

    override fun onPlay() {
      player?.let {
        it.start()
        session.isActive = true
        setState(PlaybackStateCompat.STATE_PLAYING, it.currentPosition.toLong())
        goForeground()
      }
    }

    override fun onPause() {
      player?.let {
        it.pause()
        setState(PlaybackStateCompat.STATE_PAUSED, it.currentPosition.toLong())
        stopForeground(STOP_FOREGROUND_DETACH)
      }
    }

    override fun onSeekTo(pos: Long) {
      player?.seekTo(pos.toInt())
      setState(currentPlaybackState(), pos)
    }

    override fun onSkipToNext() = skip(+1)
    override fun onSkipToPrevious() = skip(-1)
    override fun onStop() = stopPlayback()
  }

  private fun play(file: File) {
    player?.release()
    player = MediaPlayer().apply {
      setAudioAttributes(
        AudioAttributes.Builder()
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .build(),
      )
      setOnPreparedListener {
        start()
        session.isActive = true
        setMetadata(file, duration.toLong())
        setState(PlaybackStateCompat.STATE_PLAYING, 0)
        goForeground()
      }
      setOnCompletionListener { skip(+1) }
      setOnErrorListener { _, _, _ ->
        setState(PlaybackStateCompat.STATE_ERROR, 0)
        true
      }
      setDataSource(file.absolutePath)
      prepareAsync()
    }
    setState(PlaybackStateCompat.STATE_CONNECTING, 0)
  }

  private fun skip(delta: Int) {
    val next = queueIndex + delta
    if (folderQueue.isEmpty() || next !in folderQueue.indices) {
      stopPlayback()
      return
    }
    queueIndex = next
    play(folderQueue[next])
  }

  private fun stopPlayback() {
    player?.release()
    player = null
    session.isActive = false
    setState(PlaybackStateCompat.STATE_STOPPED, 0)
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun currentPlaybackState(): Int =
    if (player?.isPlaying == true) PlaybackStateCompat.STATE_PLAYING
    else PlaybackStateCompat.STATE_PAUSED

  // MARK: - Session state / metadata / notification

  private fun stateBuilder(state: Int, position: Long): PlaybackStateCompat {
    val actions = PlaybackStateCompat.ACTION_PLAY or
      PlaybackStateCompat.ACTION_PAUSE or
      PlaybackStateCompat.ACTION_PLAY_PAUSE or
      PlaybackStateCompat.ACTION_PLAY_FROM_MEDIA_ID or
      PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
      PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
      PlaybackStateCompat.ACTION_SEEK_TO or
      PlaybackStateCompat.ACTION_STOP
    return PlaybackStateCompat.Builder()
      .setActions(actions)
      .setState(state, position, 1f)
      .build()
  }

  private fun setState(state: Int, position: Long) =
    session.setPlaybackState(stateBuilder(state, position))

  private fun setMetadata(file: File, duration: Long) {
    session.setMetadata(
      MediaMetadataCompat.Builder()
        .putString(MediaMetadataCompat.METADATA_KEY_TITLE, file.nameWithoutExtension)
        .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, file.parentFile?.name ?: "NaviFile")
        .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, duration)
        .build(),
    )
  }

  private fun goForeground() {
    val notification = buildNotification()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(NOTIF_ID, notification)
    }
  }

  private fun buildNotification(): Notification {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val mgr = getSystemService(NotificationManager::class.java)
      if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
        mgr.createNotificationChannel(
          NotificationChannel(CHANNEL_ID, "Playback", NotificationManager.IMPORTANCE_LOW),
        )
      }
    }
    val title = session.controller.metadata
      ?.getString(MediaMetadataCompat.METADATA_KEY_TITLE) ?: "NaviFile"
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle(title)
      .setContentText(session.controller.metadata?.getString(MediaMetadataCompat.METADATA_KEY_ARTIST))
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setStyle(
        androidx.media.app.NotificationCompat.MediaStyle().setMediaSession(session.sessionToken),
      )
      .setContentIntent(session.controller.sessionActivity)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .build()
  }
}
