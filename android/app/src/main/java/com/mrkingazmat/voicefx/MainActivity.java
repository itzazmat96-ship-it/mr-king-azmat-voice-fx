package com.mrkingazmat.voicefx;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AudioDevicePlugin.class);
        registerPlugin(VoiceForegroundPlugin.class);
        registerPlugin(RoyalTTSPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
