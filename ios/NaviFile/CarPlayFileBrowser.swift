import CarPlay
import Foundation

/**
 * Browses the app sandbox on the car screen (iOS restricts file access to
 * the sandbox: Documents, Caches, tmp, and bundled resources).
 *
 * Mirrors the Android Auto FileBrowserScreen: one root CPListTemplate whose
 * sections are updated in place while an internal directory stack tracks
 * depth. This sidesteps CarPlay's template-depth ceiling entirely — a deep
 * folder tree never grows the navigation stack. A leading "Back" bar button
 * pops the internal stack.
 *
 * Entries mirror the JS explorer's shape ({name, path, isDirectory, size,
 * mtime}) so every surface presents the same model of the file system.
 */
final class CarPlayFileBrowser {
  private weak var interfaceController: CPInterfaceController?
  private var directoryStack: [URL] = []
  let rootTemplate: CPListTemplate

  private struct Root {
    let label: String
    let url: URL
  }

  private let roots: [Root]

  init(interfaceController: CPInterfaceController) {
    self.interfaceController = interfaceController
    self.rootTemplate = CPListTemplate(title: "NaviFile", sections: [])

    let fm = FileManager.default
    var roots: [Root] = []
    if let documents = fm.urls(for: .documentDirectory, in: .userDomainMask).first {
      roots.append(Root(label: "Documents", url: documents))
    }
    if let caches = fm.urls(for: .cachesDirectory, in: .userDomainMask).first {
      roots.append(Root(label: "Caches", url: caches))
    }
    if let bundle = Bundle.main.resourceURL {
      roots.append(Root(label: "App bundle", url: bundle))
    }
    self.roots = roots

    refresh()
  }

  // MARK: - Rendering

  private func refresh() {
    if let directory = directoryStack.last {
      rootTemplate.updateSections([directorySection(for: directory)])
      rootTemplate.leadingNavigationBarButtons = [backButton()]
    } else {
      rootTemplate.updateSections([rootsSection()])
      rootTemplate.leadingNavigationBarButtons = []
    }
  }

  private func rootsSection() -> CPListSection {
    let items = roots.map { root -> CPListItem in
      let item = CPListItem(text: root.label, detailText: root.url.path)
      item.accessoryType = .disclosureIndicator
      item.handler = { [weak self] _, completion in
        self?.open(root.url)
        completion()
      }
      return item
    }
    return CPListSection(items: items, header: "Local files", sectionIndexTitle: nil)
  }

  private func directorySection(for directory: URL) -> CPListSection {
    let entries = list(directory)

    guard !entries.isEmpty else {
      let empty = CPListItem(text: "This folder is empty", detailText: nil)
      return CPListSection(items: [empty], header: directory.lastPathComponent, sectionIndexTitle: nil)
    }

    let limit = CPListTemplate.maximumItemCount
    let truncated = entries.count > limit
    let visible = truncated ? Array(entries.prefix(limit - 1)) : entries

    var items = visible.map(listItem(for:))
    if truncated {
      items.append(
        CPListItem(
          text: "Showing \(visible.count) of \(entries.count) items",
          detailText: "Use the phone app for the full list"
        )
      )
    }
    return CPListSection(items: items, header: directory.lastPathComponent, sectionIndexTitle: nil)
  }

  private func listItem(for entry: Entry) -> CPListItem {
    let item = CPListItem(text: entry.name, detailText: entry.detailText)
    if entry.isDirectory {
      item.accessoryType = .disclosureIndicator
      item.handler = { [weak self] _, completion in
        self?.open(entry.url)
        completion()
      }
    } else {
      item.handler = { [weak self] _, completion in
        self?.presentDetail(for: entry)
        completion()
      }
    }
    return item
  }

  private func backButton() -> CPBarButton {
    CPBarButton(title: "Back") { [weak self] _ in
      guard let self else { return }
      if !self.directoryStack.isEmpty {
        self.directoryStack.removeLast()
      }
      self.refresh()
    }
  }

  // MARK: - Actions

  private func open(_ directory: URL) {
    directoryStack.append(directory)
    refresh()
  }

  /// Parked-safe metadata view; media playback and TTS land in a later
  /// iteration.
  private func presentDetail(for entry: Entry) {
    let alert = CPAlertTemplate(
      titleVariants: ["\(entry.name)\n\(entry.detailText)"],
      actions: [
        CPAlertAction(title: "Close", style: .cancel) { [weak self] _ in
          self?.interfaceController?.dismissTemplate(animated: true, completion: nil)
        },
      ]
    )
    interfaceController?.presentTemplate(alert, animated: true, completion: nil)
  }

  // MARK: - File system

  private struct Entry {
    let name: String
    let url: URL
    let isDirectory: Bool
    let detailText: String
  }

  private func list(_ directory: URL) -> [Entry] {
    let fm = FileManager.default
    let keys: [URLResourceKey] = [.isDirectoryKey, .fileSizeKey, .contentModificationDateKey]
    guard let children = try? fm.contentsOfDirectory(
      at: directory,
      includingPropertiesForKeys: keys,
      options: [.skipsHiddenFiles]
    ) else {
      return []
    }

    let dateFormatter = DateFormatter()
    dateFormatter.dateStyle = .medium

    return children
      .map { url -> Entry in
        let values = try? url.resourceValues(forKeys: Set(keys))
        let isDirectory = values?.isDirectory ?? false
        let detail: String
        if isDirectory {
          detail = "Folder"
        } else {
          let size = ByteCountFormatter.string(
            fromByteCount: Int64(values?.fileSize ?? 0),
            countStyle: .file
          )
          let modified = values?.contentModificationDate.map(dateFormatter.string(from:)) ?? ""
          detail = modified.isEmpty ? size : "\(size) · \(modified)"
        }
        return Entry(name: url.lastPathComponent, url: url, isDirectory: isDirectory, detailText: detail)
      }
      .sorted { lhs, rhs in
        if lhs.isDirectory != rhs.isDirectory {
          return lhs.isDirectory
        }
        return lhs.name.localizedCaseInsensitiveCompare(rhs.name) == .orderedAscending
      }
  }
}
