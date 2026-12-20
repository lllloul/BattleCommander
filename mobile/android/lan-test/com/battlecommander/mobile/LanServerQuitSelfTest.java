package com.battlecommander.mobile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Android LAN server host-quit auto surrender JVM test. */
public class LanServerQuitSelfTest {
    static int passed = 0, failed = 0;
    static void check(String name, boolean ok, Object extra) {
        System.out.println((ok ? "PASS " : "FAIL ") + name + (extra == null ? "" : "  " + String.valueOf(extra).replace("\n", " ")));
        if (ok) passed++; else failed++;
    }
    static void check(String name, boolean ok) { check(name, ok, null); }
    static String[] http(String url, String method, String body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestMethod(method); c.setConnectTimeout(5000); c.setReadTimeout(10000); c.setInstanceFollowRedirects(false);
        if (body != null) {
            c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json");
            OutputStream os = c.getOutputStream(); os.write(body.getBytes(StandardCharsets.UTF_8)); os.close();
        }
        int status = c.getResponseCode();
        InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (in != null) { byte[] b = new byte[4096]; int n; while ((n = in.read(b)) >= 0) out.write(b, 0, n); in.close(); }
        c.disconnect();
        return new String[]{String.valueOf(status), out.toString("UTF-8")};
    }
    public static void main(String[] args) throws Exception {
        LanServer server = new LanServer(LanServer.DEFAULT_DISCOVERY_PORT);
        Map<String, Object> info = server.start();
        String base = String.valueOf(info.get("localUrl"));
        String[] created = http(base + "/api/create", "POST", "{\"peer\":\"host-peer\"}");
        Matcher mr = Pattern.compile("\"room\":\"(\\d{4})\"").matcher(created[1]); mr.find();
        final String room = mr.group(1);
        String[] joined = http(base + "/api/join", "POST", "{\"room\":\"" + room + "\",\"peer\":\"guest-peer\"}");
        check("客机加入房主房间", joined[0].equals("200") && joined[1].contains("\"ok\":true"), joined[1]);
        final AtomicReference<String[]> got = new AtomicReference<>();
        Thread poll = new Thread(new Runnable() { public void run() {
            try { got.set(http(base + "/api/poll?room=" + room + "&peer=guest-peer&since=0&timeout=4", "GET", null)); }
            catch (Exception e) { got.set(new String[]{"ERR", e.toString()}); }
        }});
        poll.start(); Thread.sleep(100);
        int count = server.forfeitHostAndWait(1000);
        poll.join();
        check("forfeitHostAndWait 返回客机数", count == 1, count);
        check("客机长轮询收到房主 app_closed 自动投降", got.get() != null && got.get()[0].equals("200")
                && got.get()[1].contains("\"type\":\"surrender\"") && got.get()[1].contains("\"reason\":\"app_closed\""), got.get() == null ? "" : got.get()[1]);
        check("幂等：已离开的房主不重复发送", server.forfeitHostAndWait(100) == 0);
        server.stop();
        System.out.println(failed == 0 ? "ANDROID JAVA QUIT SURRENDER PASSED " + passed + " checks"
                : "ANDROID JAVA QUIT SURRENDER FAILED " + failed + "/" + (passed + failed));
        System.exit(failed == 0 ? 0 : 1);
    }
}
