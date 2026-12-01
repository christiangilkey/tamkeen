import AVFoundation
import Capacitor
import Foundation
import Speech

/// The iPhone's own voice for flashcards that have no recording (Settings → Card voices, "This device's
/// voice"; web/js/devicevoice.js): the twin of SpeechPlugin.java (same name, same calls), with the
/// iPhone's AVSpeechSynthesizer. Nothing is recorded or kept.
///   speak({text, lang, rate, volume})  resolves once it has been said (rejects "NO_VOICE");
///                              volume 0..1 is Settings' Sound volume (web/js/appvolume.js)
///   stop()                     stops whatever is being said
///   hasVoice({lang})           {available, engine}: can the iPhone say this language?
///   openSettings()             {opened: false}: an app can't open Spoken Content (the page says where it is)
///   recognize({lang, prompt})  rejects "NO_RECOGNIZER": Vocab's "Ask by voice" (web/js/components/voiceask.js) is
///                              typed on the iPhone, where the keyboard's own dictation hears it with no key
///   liveStart({lang})          words as the learner speaks (Library → Conversation, web/js/livehear.js): Apple's
///                              SFSpeechRecognizer with partial results. Sends "liveWords" {text} as the words grow,
///                              then "liveEnd" {text, error} once (error "", "NO_MATCH", "NO_PERMISSION", "LANGUAGE",
///                              "NETWORK" or "FAILED"); the page ends it after a pause (liveStop). The twin of
///                              SpeechPlugin.java's liveStart. Rejects "NO_PERMISSION" or "LANGUAGE".
///   liveStop()                 ends the listening; what was heard comes in "liveEnd"
///   liveCancel()               ends it and drops what was heard
@objc(SpeechPlugin)
public class SpeechPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SpeechPlugin"
    public let jsName = "TamkeenSpeech"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hasVoice", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recognize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveCancel", returnType: CAPPluginReturnPromise)
    ]

    private let synth = AVSpeechSynthesizer()
    private let ears = SpeechEars()

    override public func load() {
        synth.delegate = ears
    }

    /// The iPhone's voice for a language tag: the exact one, else any voice of the same language.
    private static func voice(_ tag: String) -> AVSpeechSynthesisVoice? {
        let wanted = tag.replacingOccurrences(of: "_", with: "-")
        if let exact = AVSpeechSynthesisVoice(language: wanted) { return exact }
        let base = String(wanted.split(separator: "-").first ?? "").lowercased()
        let bases: Set<String> = base == "fil" || base == "tl" ? ["fil", "tl"] : [base]
        return AVSpeechSynthesisVoice.speechVoices().first { v in
            bases.contains(String(v.language.split(separator: "-").first ?? "").lowercased())
        }
    }

    @objc func hasVoice(_ call: CAPPluginCall) {
        let tag = call.getString("lang") ?? "en-US"
        call.resolve(["available": Self.voice(tag) != nil, "engine": true])
    }

    @objc func speak(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        let tag = call.getString("lang") ?? "en-US"
        let rate = call.getFloat("rate") ?? 1.0
        let volume = max(0, min(1, call.getFloat("volume") ?? 1.0))
        DispatchQueue.main.async {
            guard let voice = Self.voice(tag) else {
                call.reject("This iPhone has no voice for this language.", "NO_VOICE")
                return
            }
            // Played as media, like the app's other sound (heard with the silent switch on, too).
            try? AVAudioSession.sharedInstance().setCategory(.playback)
            try? AVAudioSession.sharedInstance().setActive(true)
            self.ears.finish()  // the page's earlier call: over now
            if self.synth.isSpeaking { self.synth.stopSpeaking(at: .immediate) }
            let utterance = AVSpeechUtterance(string: text)
            utterance.voice = voice
            utterance.rate = AVSpeechUtteranceDefaultSpeechRate * max(0.5, min(1.5, rate))
            utterance.volume = volume
            self.ears.waiting = call
            self.ears.utterance = utterance
            self.synth.speak(utterance)
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.synth.stopSpeaking(at: .immediate)
            self.ears.finish()
            call.resolve()
        }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        call.resolve(["opened": false])
    }

    @objc func recognize(_ call: CAPPluginCall) {
        call.reject("The iPhone app doesn't hear questions itself: type it, or use the keyboard's microphone.", "NO_RECOGNIZER")
    }

    // ----- words as the learner speaks (liveStart / liveStop / liveCancel) -----

    private let audio = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var recognizer: SFSpeechRecognizer?
    private var liveText = ""
    private var liveEnded = true

    @objc func liveStart(_ call: CAPPluginCall) {
        let tag = (call.getString("lang") ?? "en-US").replacingOccurrences(of: "_", with: "-")
        SFSpeechRecognizer.requestAuthorization { status in
            DispatchQueue.main.async {
                guard status == .authorized else {
                    call.reject("Tamkeen needs permission to recognise speech.", "NO_PERMISSION")
                    return
                }
                AVAudioSession.sharedInstance().requestRecordPermission { granted in
                    DispatchQueue.main.async {
                        guard granted else {
                            call.reject("Tamkeen needs permission to use the microphone to hear you.", "NO_PERMISSION")
                            return
                        }
                        self.beginLive(call, tag)
                    }
                }
            }
        }
    }

    private func beginLive(_ call: CAPPluginCall, _ tag: String) {
        stopAudio()
        guard let rec = SFSpeechRecognizer(locale: Locale(identifier: tag)), rec.isAvailable else {
            call.reject("This iPhone can't recognise this language.", "LANGUAGE")
            return
        }
        recognizer = rec
        let session = AVAudioSession.sharedInstance()
        do {
            try session.setCategory(.playAndRecord, mode: .measurement, options: [.defaultToSpeaker, .allowBluetooth])
            try session.setActive(true, options: .notifyOthersOnDeactivation)
        } catch {
            call.reject("The microphone couldn't be opened.", "FAILED")
            return
        }
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        request = req
        liveText = ""
        liveEnded = false
        let input = audio.inputNode
        let format = input.outputFormat(forBus: 0)
        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in req.append(buffer) }
        task = rec.recognitionTask(with: req) { [weak self] result, error in
            DispatchQueue.main.async {
                guard let self = self else { return }
                if let result = result {
                    let text = result.bestTranscription.formattedString
                    if !text.isEmpty {
                        self.liveText = text
                        self.notifyListeners("liveWords", data: ["text": text])
                    }
                    if result.isFinal { self.endLive(self.liveText, "") }
                }
                if let error = error as NSError? {
                    // (1110: no speech heard; 203/216: ended or cancelled; the domain's network failures)
                    let code: String
                    if [1110, 203, 216, 301].contains(error.code) { code = "NO_MATCH" }
                    else if error.domain == NSURLErrorDomain || [1101, 1107].contains(error.code) { code = "NETWORK" }
                    else { code = "FAILED" }
                    self.endLive(self.liveText, code)
                }
            }
        }
        audio.prepare()
        do { try audio.start() } catch {
            endLive("", "FAILED")
            call.reject("The microphone couldn't be opened.", "FAILED")
            return
        }
        call.resolve()
    }

    private func stopAudio() {
        if audio.isRunning { audio.stop() }
        audio.inputNode.removeTap(onBus: 0)
        request?.endAudio()
    }

    private func endLive(_ text: String, _ error: String) {
        if liveEnded { return }
        liveEnded = true
        stopAudio()
        task = nil
        request = nil
        recognizer = nil
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        notifyListeners("liveEnd", data: ["text": text, "error": text.isEmpty ? error : ""])
    }

    @objc func liveStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            // The words heard so far are the answer: the final result may never come once the audio has ended.
            self.task?.finish()
            self.endLive(self.liveText, "")
            call.resolve()
        }
    }

    @objc func liveCancel(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.liveEnded = true
            self.task?.cancel()
            self.stopAudio()
            self.task = nil
            self.request = nil
            try? AVAudioSession.sharedInstance().setCategory(.playback)
            call.resolve()
        }
    }
}

/// Hears when the iPhone has finished speaking, and answers the page's waiting call then.
final class SpeechEars: NSObject, AVSpeechSynthesizerDelegate {
    var waiting: CAPPluginCall?
    var utterance: AVSpeechUtterance?

    func finish() {
        let call = waiting
        waiting = nil
        utterance = nil
        call?.resolve()
    }

    /// Only the utterance the waiting call is for ends it (a stopped earlier one says so late).
    private func ended(_ u: AVSpeechUtterance) {
        if u === utterance { finish() }
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) { ended(utterance) }
    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) { ended(utterance) }
}
