package com.battlecommander.mobile;

import android.Manifest;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.Collection;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;

/**
 * Android 端局域网联机桥：window.BattleLAN 的 host/stop/discover。
 * JS 入口在 scripts/prepare_www.py 中注入，只暴露这三个受限方法。
 */
@CapacitorPlugin(name = "BattleLAN", permissions = {
    @Permission(alias = "localNetwork", strings = { Manifest.permission.ACCESS_LOCAL_NETWORK })
})
public class BattleLanPlugin extends Plugin {
    private static final String LOCAL_NETWORK_ALIAS = "localNetwork";
    private final Object lock = new Object();
    private LanServer server = null;
    private final ExecutorService worker = Executors.newCachedThreadPool(new ThreadFactory() {
        @Override public Thread newThread(Runnable r) {
            Thread t = new Thread(r, "BattleLAN-plugin");
            t.setDaemon(true);
            return t;
        }
    });

    private static JSObject error(String code) {
        JSObject o = new JSObject();
        o.put("ok", false);
        o.put("error", code);
        return o;
    }

    private static JSObject toJS(Map<String, Object> map) {
        JSObject o = new JSObject();
        for (Map.Entry<String, Object> e : map.entrySet()) {
            Object v = e.getValue();
            if (v instanceof Collection) {
                try { o.put(e.getKey(), new JSArray((Collection<?>) v)); } catch (Exception ex) { o.put(e.getKey(), v.toString()); }
            } else {
                o.put(e.getKey(), v);
            }
        }
        return o;
    }

    @PluginMethod
    public void host(final PluginCall call) {
        if (!hasLocalNetworkPermission()) {
            requestPermissionForAlias(LOCAL_NETWORK_ALIAS, call, "localPermissionCallback");
            return;
        }
        executeHost(call);
    }

    private void executeHost(final PluginCall call) {
        worker.execute(new Runnable() {
            @Override public void run() {
                synchronized (lock) {
                    if (server != null) {
                        call.resolve(toJS(server.info()));
                        return;
                    }
                    LanServer created = new LanServer(LanServer.DEFAULT_DISCOVERY_PORT);
                    try {
                        Map<String, Object> info = created.start();
                        server = created;
                        call.resolve(toJS(info));
                    } catch (Exception e) {
                        try { created.stop(); } catch (Exception ignored) {}
                        String code = e.getMessage() != null && e.getMessage().contains("discovery_port_unavailable")
                                ? "discovery_port_unavailable" : "lan_start_failed";
                        call.resolve(error(code));
                    }
                }
            }
        });
    }

    @PluginMethod
    public void stop(final PluginCall call) {
        worker.execute(new Runnable() {
            @Override public void run() {
                synchronized (lock) {
                    if (server != null) {
                        try { server.stop(); } catch (Exception ignored) {}
                        server = null;
                    }
                }
                JSObject o = new JSObject();
                o.put("ok", true);
                call.resolve(o);
            }
        });
    }

    @PluginMethod
    public void discover(final PluginCall call) {
        if (!hasLocalNetworkPermission()) {
            requestPermissionForAlias(LOCAL_NETWORK_ALIAS, call, "localPermissionCallback");
            return;
        }
        executeDiscover(call);
    }

    private void executeDiscover(final PluginCall call) {
        final String room = call.getString("room", "");
        final String address = call.getString("address", "");
        worker.execute(new Runnable() {
            @Override public void run() {
                try {
                    Map<String, Object> result = LanServer.discover(room, address, 2600);
                    call.resolve(toJS(result));
                } catch (Exception e) {
                    JSObject o = new JSObject();
                    o.put("ok", false);
                    o.put("reason", "network_error");
                    call.resolve(o);
                }
            }
        });
    }

    private boolean hasLocalNetworkPermission() {
        // Android 17 (API 37) enforces local-network protection for targetSdk 37+.
        // Older Android versions do not define/require ACCESS_LOCAL_NETWORK.
        if (Build.VERSION.SDK_INT < 37) return true;
        return getPermissionState(LOCAL_NETWORK_ALIAS) == PermissionState.GRANTED;
    }

    @PermissionCallback
    private void localPermissionCallback(final PluginCall call) {
        if (!hasLocalNetworkPermission()) {
            boolean denied = "discover".equals(call.getMethodName());
            JSObject o = new JSObject();
            o.put("ok", false);
            if (denied) o.put("reason", "permission_denied");
            else o.put("error", "local_network_permission_denied");
            call.resolve(o);
            return;
        }
        if ("host".equals(call.getMethodName())) executeHost(call);
        else if ("discover".equals(call.getMethodName())) executeDiscover(call);
        else call.resolve(error("permission_denied"));
    }

    @Override
    protected void handleOnDestroy() {
        synchronized (lock) {
            if (server != null) {
                try { server.forfeitHostAndWait(1200); } catch (Exception ignored) {}
                try { server.stop(); } catch (Exception ignored) {}
                server = null;
            }
        }
        worker.shutdownNow();
        super.handleOnDestroy();
    }
}
