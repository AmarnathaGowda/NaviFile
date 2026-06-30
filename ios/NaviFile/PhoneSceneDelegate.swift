import UIKit
import React

/// Hosts the React Native UI in the phone window scene and forwards
/// navifile:// deep links into the JS Linking module.
final class PhoneSceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let appDelegate = UIApplication.shared.delegate as? AppDelegate,
          let factory = appDelegate.reactNativeFactory
    else { return }

    let window = UIWindow(windowScene: windowScene)
    factory.startReactNative(
      withModuleName: "NaviFile",
      in: window,
      launchOptions: appDelegate.launchOptions
    )
    self.window = window

    // A deep link launched the app: replay it once React Native is up and
    // the JS Linking listener has subscribed.
    if let url = connectionOptions.urlContexts.first?.url {
      DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
        RCTLinkingManager.application(UIApplication.shared, open: url, options: [:])
      }
    }
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    for context in URLContexts {
      RCTLinkingManager.application(UIApplication.shared, open: context.url, options: [:])
    }
  }
}
