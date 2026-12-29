package com.mrkingazmat.voicefx;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AudioDevice")
public class AudioDevicePlugin extends Plugin {

    @PluginMethod
    public void getDevices(PluginCall call) {
        AudioManager audioManager =
            (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);

        JSObject result = new JSObject();
        JSObject devices = new JSObject();

        boolean wired = false;
        boolean bluetooth = false;
        boolean usb = false;
        boolean speaker = false;

        AudioDeviceInfo[] outputs =
            audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS);

        for (AudioDeviceInfo device : outputs) {
            int type = device.getType();

            if (type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
                type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES) {
                wired = true;
            }

            if (type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ||
                type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP ||
                type == AudioDeviceInfo.TYPE_BLE_HEADSET ||
                type == AudioDeviceInfo.TYPE_BLE_SPEAKER) {
                bluetooth = true;
            }

            if (type == AudioDeviceInfo.TYPE_USB_DEVICE ||
                type == AudioDeviceInfo.TYPE_USB_HEADSET ||
                type == AudioDeviceInfo.TYPE_USB_ACCESSORY) {
                usb = true;
            }

            if (type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) {
                speaker = true;
            }
        }

        devices.put("wired", wired);
        devices.put("bluetooth", bluetooth);
        devices.put("usb", usb);
        devices.put("speakerAvailable", speaker);

        result.put("devices", devices);
        call.resolve(result);
    }
}
