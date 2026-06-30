import CarPlay

/// Connects the CarPlay scene and hands the interface controller to the
/// native file browser. Runs independently of the React Native runtime.
final class CarSceneDelegate: UIResponder, CPTemplateApplicationSceneDelegate {
  private var browser: CarPlayFileBrowser?

  func templateApplicationScene(
    _ templateApplicationScene: CPTemplateApplicationScene,
    didConnect interfaceController: CPInterfaceController
  ) {
    let browser = CarPlayFileBrowser(interfaceController: interfaceController)
    self.browser = browser
    interfaceController.setRootTemplate(browser.rootTemplate, animated: true, completion: nil)
  }

  func templateApplicationScene(
    _ templateApplicationScene: CPTemplateApplicationScene,
    didDisconnectInterfaceController interfaceController: CPInterfaceController
  ) {
    browser = nil
  }
}
