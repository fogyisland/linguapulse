import AVFoundation
import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate, AVSpeechSynthesizerDelegate {
  private lazy var synthesizer: AVSpeechSynthesizer = {
    let synth = AVSpeechSynthesizer()
    synth.delegate = self
    return synth
  }()
  private var pendingResult: FlutterResult?

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let channel = FlutterMethodChannel(
      name: "linguapulse/system_tts",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self = self else {
        result(false)
        return
      }
      switch call.method {
      case "speak":
        let args = call.arguments as? [String: Any]
        let text = (args?["text"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let speed = (args?["speed"] as? Double) ?? 1.0
        let rawLang = (args?["language"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let language = rawLang.isEmpty ? "en-US" : rawLang
        if text.isEmpty {
          result(false)
          return
        }
        self.speakText(text, speed: speed, language: language, result: result)
      case "stop":
        self.stopSpeaking()
        result(nil)
      default:
        result(FlutterMethodNotImplemented)
      }
    }
  }

  private func speakText(_ text: String, speed: Double, language: String, result: @escaping FlutterResult) {
    if let previous = pendingResult {
      pendingResult = nil
      previous(false)
    }
    if synthesizer.isSpeaking {
      synthesizer.stopSpeaking(at: .immediate)
    }
    let utterance = AVSpeechUtterance(string: text)
    utterance.voice = AVSpeechSynthesisVoice(language: language)
        ?? AVSpeechSynthesisVoice(language: language.hasPrefix("zh") ? "zh-CN" : "en-US")
    let clamped = max(0.5, min(2.0, speed))
    utterance.rate = Float(AVSpeechUtteranceDefaultSpeechRate) * Float(clamped)
    pendingResult = result
    synthesizer.speak(utterance)
  }

  private func stopSpeaking() {
    if let previous = pendingResult {
      pendingResult = nil
      previous(false)
    }
    if synthesizer.isSpeaking {
      synthesizer.stopSpeaking(at: .immediate)
    }
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
    DispatchQueue.main.async { [weak self] in
      guard let self = self, let res = self.pendingResult else { return }
      self.pendingResult = nil
      res(true)
    }
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
    DispatchQueue.main.async { [weak self] in
      guard let self = self, let res = self.pendingResult else { return }
      self.pendingResult = nil
      res(false)
    }
  }
}
