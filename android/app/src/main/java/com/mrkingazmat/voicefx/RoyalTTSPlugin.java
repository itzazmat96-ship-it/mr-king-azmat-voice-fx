package com.mrkingazmat.voicefx;

import android.speech.tts.TextToSpeech;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@CapacitorPlugin(name = "RoyalTTS")
public class RoyalTTSPlugin extends Plugin {
    private TextToSpeech tts;
    private boolean ready = false;
    private boolean initFinished = false;

    private static class PendingSpeech {
        PluginCall call;
        String text;
        String language;

        PendingSpeech(PluginCall call, String text, String language) {
            this.call = call;
            this.text = text;
            this.language = language;
        }
    }

    private final List<PendingSpeech> pending = new ArrayList<>();

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), result -> {
            initFinished = true;
            ready = result == TextToSpeech.SUCCESS;

            List<PendingSpeech> waiting = new ArrayList<>(pending);
            pending.clear();

            for (PendingSpeech item : waiting) {
                if (ready) {
                    speakNow(item.call, item.text, item.language);
                } else {
                    item.call.reject("Android Text to Speech initialization failed");
                }
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        String language = call.getString("language", "hi");

        if (text.trim().isEmpty()) {
            call.reject("Speech text is empty");
            return;
        }

        if (!initFinished) {
            pending.add(new PendingSpeech(call, text, language));
            return;
        }

        if (!ready || tts == null) {
            call.reject("Text to Speech engine is not ready");
            return;
        }

        speakNow(call, text, language);
    }

    private void speakNow(PluginCall call, String text, String language) {
        Locale locale = language.equalsIgnoreCase("bn")
            ? new Locale("bn", "IN")
            : new Locale("hi", "IN");

        int languageResult = tts.setLanguage(locale);

        if (languageResult == TextToSpeech.LANG_MISSING_DATA ||
            languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            call.reject("Selected voice language is not installed or supported");
            return;
        }

        tts.setSpeechRate(0.9f);
        tts.setPitch(0.9f);

        int result = tts.speak(
            text,
            TextToSpeech.QUEUE_ADD,
            null,
            "royal_" + System.currentTimeMillis()
        );

        if (result == TextToSpeech.ERROR) {
            call.reject("Could not start speech");
        } else {
            call.resolve();
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) {
            tts.stop();
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        for (PendingSpeech item : pending) {
            item.call.reject("Voice engine closed");
        }
        pending.clear();

        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }

        super.handleOnDestroy();
    }
}
