package com.battlecommander.mobile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Pure-JVM test for the Android LAN server (no Android device/emulator needed). */
public class LanServerSelfTest {
    static int passed = 0, failed = 0;
    static int port;

    static void check(String name, boolean cond, String extra) {
        System.out.println((cond ? "PASS " : "FAIL ") + name + (extra == null || extra.isEmpty() ? "" : "  " + extra));
        if (cond) passed++; else failed++;
    }
    static void check(String name, boolean cond) { check(name, cond, ""); }

    static String[] http(String method, String path, String body, String origin) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + path).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(5000);
        c.setReadTimeout(10000);
        c.setInstanceFollowRedirects(false);
        if (origin != null) c.setRequestProperty("Origin", origin);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json");
            byte[] b = body.getBytes(StandardCharsets.UTF_8);
            OutputStream os = c.getOutputStream();
            os.write(b); os.close();
        }
        int status = c.getResponseCode();
        InputStream is = status >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (is != null) {
            byte[] b = new byte[4096]; int n;
            while ((n = is.read(b)) >= 0) out.write(b, 0, n);
            is.close();
        }
        c.disconnect();
        return new String[]{String.valueOf(status), out.toString("UTF-8")};
    }

    static String body(String[] r) { return r[1]; }

    public static void main(String[] args) throws Exception {
        LanServer server = new LanServer(LanServer.DEFAULT_DISCOVERY_PORT);
        Map<String, Object> info = server.start();
        port = (Integer) info.get("port");
        check("start info", info.get("ok").equals(Boolean.TRUE) && port > 0 && ((Integer) info.get("discoveryPort")) == 47831, String.valueOf(info));
        check("LAN address list", !((java.util.List<?>) info.get("addresses")).isEmpty(), String.valueOf(info.get("primaryAddress")));

        String[] health = http("GET", "/api/health", null, "http://localhost");
        check("health 200 and CORS", health[0].equals("200") && body(health).contains("battlecommander-lan-v1"));
        String preflight = null;
        {
            HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + "/api/join").openConnection();
            c.setRequestMethod("OPTIONS");
            c.setRequestProperty("Origin", "null");
            c.setRequestProperty("Access-Control-Request-Method", "POST");
            c.setRequestProperty("Access-Control-Request-Headers", "content-type");
            c.setRequestProperty("Access-Control-Request-Private-Network", "true");
            int st = c.getResponseCode();
            String acao = c.getHeaderField("Access-Control-Allow-Origin");
            String acapn = c.getHeaderField("Access-Control-Allow-Private-Network");
            preflight = st + " " + acao + " " + acapn;
            check("CORS + Private-Network preflight", st == 204 && "*".equals(acao) && "true".equals(acapn), preflight);
            c.disconnect();
        }

        String[] b = http("POST", "/api/create", "{\"peer\":\"bad peer\"}", "http://localhost");
        check("bad peer rejected", b[0].equals("400") && body(b).contains("bad_request"));
        String[] created = http("POST", "/api/create", "{\"peer\":\"host-peer\"}", "http://localhost");
        Matcher mr = Pattern.compile("\"room\":\"(\\d{4})\"").matcher(body(created));
        Matcher mm = Pattern.compile("\"matchId\":\"([0-9a-f]{12})\"").matcher(body(created));
        check("create returns room+matchId", created[0].equals("200") && mr.find() && mm.find(), body(created));
        String room = mr.group(1), match = mm.group(1);

        Map<String, Object> auto = LanServer.discover(room, "", 1800);
        check("UDP discovery finds room", Boolean.TRUE.equals(auto.get("ok")) && Boolean.FALSE.equals(auto.get("manual")) && String.valueOf(auto.get("base")).startsWith("http://127.0.0.1:"), String.valueOf(auto));
        Map<String, Object> badAddr = LanServer.discover(room, "not an address", 100);
        check("invalid manual address rejected", Boolean.FALSE.equals(badAddr.get("ok")) && "bad_address".equals(badAddr.get("reason")), String.valueOf(badAddr));
        Map<String, Object> manual = LanServer.discover(room, "192.168.1.9:12345", 100);
        check("manual address normalized", Boolean.TRUE.equals(manual.get("ok")) && "http://192.168.1.9:12345".equals(manual.get("base")), String.valueOf(manual));

        String[] wrong = http("POST", "/api/join", "{\"room\":\"0000\",\"peer\":\"g\"}", "http://localhost");
        check("missing room returns 404", wrong[0].equals("404") && body(wrong).contains("room_not_found"));
        final String hostPollPath = "/api/poll?room=" + room + "&peer=host-peer&since=0&timeout=3";
        final CountDownLatch gotHello = new CountDownLatch(1);
        final AtomicReference<String[]> hostPollResult = new AtomicReference<>();
        Thread hp = new Thread(new Runnable() { public void run() {
            try { hostPollResult.set(http("GET", hostPollPath, null, "http://localhost")); } catch (Exception e) { hostPollResult.set(new String[]{"ERR", e.toString()}); }
            gotHello.countDown();
        }});
        hp.start();
        Thread.sleep(100);
        String[] join = http("POST", "/api/join", "{\"room\":\"" + room + "\",\"peer\":\"guest-peer\"}", "http://localhost");
        check("guest joins by room number", join[0].equals("200") && body(join).contains(match), body(join));
        String[] full = http("POST", "/api/join", "{\"room\":\"" + room + "\",\"peer\":\"third-peer\"}", "http://localhost");
        check("third peer rejected", full[0].equals("409") && body(full).contains("room_full"));
        String[] send = http("POST", "/api/send", "{\"room\":\"" + room + "\",\"peer\":\"guest-peer\",\"msg\":{\"type\":\"hello\",\"n\":1,\"nested\":[1,2,3],\"s\":\"a\\\"b\"}}", "http://localhost");
        gotHello.await();
        String hpBody = hostPollResult.get() == null ? "" : hostPollResult.get()[1];
        check("guest message relayed to host", send[0].equals("200") && hpBody.contains("\"type\":\"hello\"") && hpBody.contains("\"nested\":[1,2,3]") && hpBody.contains("\"next\":1"), hpBody);

        String[] guestPoll = null;
        final AtomicReference<String[]> gpResult = new AtomicReference<>();
        Thread gp = new Thread(new Runnable() { public void run() {
            try { gpResult.set(http("GET", "/api/poll?room=" + room + "&peer=guest-peer&since=0&timeout=3", null, "http://localhost")); } catch (Exception e) { gpResult.set(new String[]{"ERR", e.toString()}); }
        }});
        gp.start(); Thread.sleep(100);
        http("POST", "/api/send", "{\"room\":\"" + room + "\",\"peer\":\"host-peer\",\"msg\":{\"type\":\"size\",\"cols\":26,\"rows\":36}}", "http://localhost");
        gp.join();
        guestPoll = gpResult.get();
        check("host message relayed to guest", guestPoll != null && guestPoll[0].equals("200") && guestPoll[1].contains("\"type\":\"size\"") && guestPoll[1].contains("\"cols\":26"), guestPoll == null ? "" : guestPoll[1]);

        final AtomicReference<String[]> surrenderResult = new AtomicReference<>();
        Thread sp = new Thread(new Runnable() { public void run() {
            try { surrenderResult.set(http("GET", "/api/poll?room=" + room + "&peer=guest-peer&since=1&timeout=3", null, "http://localhost")); } catch (Exception e) { surrenderResult.set(new String[]{"ERR", e.toString()}); }
        }});
        sp.start(); Thread.sleep(100);
        String[] leave = http("POST", "/api/leave", "{\"room\":\"" + room + "\",\"peer\":\"host-peer\",\"forfeit\":true,\"reason\":\"page_closed\",\"rounds\":7}", "http://localhost");
        sp.join();
        check("forfeit delivers surrender", leave[0].equals("200") && surrenderResult.get() != null && surrenderResult.get()[1].contains("\"type\":\"surrender\"") && surrenderResult.get()[1].contains("\"rounds\":7"), surrenderResult.get() == null ? "" : surrenderResult.get()[1]);
        http("POST", "/api/leave", "{\"room\":\"" + room + "\",\"peer\":\"guest-peer\"}", "http://localhost");
        String[] after = http("GET", "/api/health", null, null);
        check("room cleaned after both leave", after[0].equals("200") && body(after).contains("\"rooms\":0"), body(after));
        Map<String, Object> gone = LanServer.discover(room, "", 700);
        check("empty room no longer discovered", Boolean.FALSE.equals(gone.get("ok")) && "not_found".equals(gone.get("reason")), String.valueOf(gone));

        server.stop();
        check("server stopped", !server.isRunning());
        System.out.println(failed == 0 ? "ANDROID JAVA LAN SERVER PASSED " + passed + " checks" : "ANDROID JAVA LAN SERVER FAILED " + failed + "/" + (passed + failed));
        System.exit(failed == 0 ? 0 : 1);
    }
}
