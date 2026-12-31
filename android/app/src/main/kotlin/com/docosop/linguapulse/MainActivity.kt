package com.docosop.linguapulse

import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.util.Locale

/// Hosts the shared Flutter UI and exposes the platform system TTS engine
/// through the `linguapulse/system_tts` channel so dictation playback gets a
/// real offline voice on Android even when the cloud Edge-TTS proxy is not
/// configured (zero-cloud-cost default).
class MainActivity : FlutterActivity() {

    /// One playback request queued while the engine initializes.
    private class SpeakRequest(
        val text: String,
        val speed: Double,
        val language: String,
        val result: MethodChannel.Result,
    )

    private var tts: TextToSpeech? = null
    private var isTtsReady = false
    private var isInitFailed = false
    private var pendingInitRequest: SpeakRequest? = null
    private var pendingUtteranceResult: MethodChannel.Result? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            TTS_CHANNEL,
        ).setMethodCallHandler { call, result ->
            when (call.method) {
                "speak" -> handleSpeak(
                    call.argument<String>("text").orEmpty(),
                    call.argument<Double>("speed") ?: 1.0,
                    call.argument<String>("language") ?: "en-US",
                    result,
                )
                "stop" -> {
                    stopTts()
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }
    }

    private fun handleSpeak(
        text: String,
        speed: Double,
        language: String,
        result: MethodChannel.Result,
    ) {
        if (text.isBlank()) {
            result.error("empty_text", "TTS input text is empty", null)
            return
        }
        val engine = tts
        if (engine == null || isInitFailed) {
            // No engine yet, or the previous engine failed to initialize:
            // (re)create one for this request, answering any superseded queued
            // request so no MethodChannel.Result is ever left unanswered.
            pendingInitRequest?.result?.success(false)
            pendingInitRequest = SpeakRequest(text, speed, language, result)
            if (isInitFailed) {
                isInitFailed = false
                isTtsReady = false
                runCatching { engine?.shutdown() }
            }
            tts = TextToSpeech(applicationContext) { status -> onTtsInit(status) }
            return
        }
        if (!isTtsReady) {
            // Engine is initializing; only the newest request stays pending.
            pendingInitRequest?.result?.success(false)
            pendingInitRequest = SpeakRequest(text, speed, language, result)
            return
        }
        startUtterance(engine, SpeakRequest(text, speed, language, result))
    }

    private fun onTtsInit(status: Int) {
        val request = pendingInitRequest
        pendingInitRequest = null
        val engine = tts
        if (status != TextToSpeech.SUCCESS || engine == null) {
            // Engine unusable (e.g. no engine service, or vendor engines whose
            // privacy/CTA agreement was never accepted): release it and fail
            // fast so the Dart side falls back instead of hanging. The next
            // speak request will recreate the engine.
            isInitFailed = true
            isTtsReady = false
            runCatching { engine?.shutdown() }
            tts = null
            request?.result?.error(
                "tts_init_failed",
                "System TTS init failed status=$status",
                null,
            )
            return
        }
        val languageResult = engine.setLanguage(Locale.US)
        if (languageResult == TextToSpeech.LANG_MISSING_DATA ||
            languageResult == TextToSpeech.LANG_NOT_SUPPORTED
        ) {
            isInitFailed = true
            runCatching { engine.shutdown() }
            tts = null
            request?.result?.error(
                "no_voice",
                "System TTS has no English voice data",
                null,
            )
            return
        }
        isTtsReady = true
        if (request != null) {
            startUtterance(engine, request)
        }
    }

    private fun startUtterance(engine: TextToSpeech, request: SpeakRequest) {
        // A new utterance supersedes the previous one; answer the old result
        // with `false` so the Dart side falls back instead of hanging.
        pendingUtteranceResult?.success(false)
        pendingUtteranceResult = request.result
        val targetLocale = if (request.language.startsWith("zh", ignoreCase = true)) {
            Locale.SIMPLIFIED_CHINESE
        } else {
            Locale.US
        }
        engine.language = targetLocale
        engine.setSpeechRate(request.speed.toFloat().coerceIn(0.5f, 2.0f))
        val utteranceId = "linguapulse-${System.currentTimeMillis()}"
        val params = Bundle().apply {
            putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
        }
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) = Unit

            override fun onDone(utteranceId: String?) {
                finishUtterance(true)
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                finishUtterance(false)
            }

            override fun onError(utteranceId: String?, errorCode: Int) {
                finishUtterance(false)
            }

            override fun onStop(utteranceId: String?, interrupted: Boolean) {
                finishUtterance(false)
            }
        })
        engine.speak(request.text, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
    }

    private fun finishUtterance(success: Boolean) {
        runOnUiThread {
            pendingUtteranceResult?.success(success)
            pendingUtteranceResult = null
        }
    }

    private fun stopTts() {
        pendingInitRequest?.result?.success(false)
        pendingInitRequest = null
        pendingUtteranceResult?.success(false)
        pendingUtteranceResult = null
        if (isTtsReady) {
            runCatching { tts?.stop() }
        }
    }

    override fun onDestroy() {
        tts?.let { engine ->
            engine.stop()
            engine.shutdown()
        }
        tts = null
        super.onDestroy()
    }

    private companion object {
        const val TTS_CHANNEL = "linguapulse/system_tts"
    }
}
