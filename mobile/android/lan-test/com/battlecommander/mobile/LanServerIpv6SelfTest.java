package com.battlecommander.mobile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Android Java LAN server IPv6 direct/JVM protocol test. */
public class LanServerIpv6SelfTest {
    static int passed = 0, failed = 0;
    static void check(String name, boolean ok, Object extra) {
        System.out.println((ok ? "PASS " : "FAIL ") + name + (extra == null ? "" : "  " + String.valueOf(extra).replace("\n", " ")));
        if (ok) passed++; else failed++;
    }
    static void check(String name, boolean ok) { check(name, ok, null); }
    static String[] http(String url, String method, String body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(5000); c.setReadTimeout(12000); c.setInstanceFollowRedirects(false);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json");
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes(StandardCharsets.UTF_8)); os.close();
        }
        int status = c.getResponseCode();
        InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (in != null) {
            byte[] buf = new byte[4096]; int n;
            while ((n = in.read(buf)) >= 0) out.write(buf, 0, n);
            in.close();
        }
        c.disconnect();
        return new String[]{String.valueOf(status), out.toString("UTF-8")};
    }

    public static void main(String[] args) throws Exception {
        List<String> v6 = LanServer.getIpv6Addresses();
        boolean allGlobal = v6.size() > 0;
        for (String s : v6) allGlobal = allGlobal && LanServer.isGlobalIPv6Address(InetAddress.getByName(s));
        check("公网 IPv6 枚举（全局单播）", allGlobal, v6);
        check("IPv6 过滤", LanServer.isGlobalIPv6Address(InetAddress.getByName("2409:8a1b:443:dad4::1001"))
                && !LanServer.isGlobalIPv6Address(InetAddress.getByName("fe80::1"))
                && !LanServer.isGlobalIPv6Address(InetAddress.getByName("fdfd::1"))
                && !LanServer.isGlobalIPv6Address(InetAddress.getByName("2001:0:14c9::1"))
                && !LanServer.isGlobalIPv6Address(InetAddress.getByName("2001:db8::1")));
        check("本地/公网来源识别（含 100.64/10 Tailscale）", LanServer.isLocalPeerAddress(InetAddress.getByName("::1"))
                && LanServer.isLocalPeerAddress(InetAddress.getByName("192.168.1.9"))
                && LanServer.isLocalPeerAddress(InetAddress.getByName("100.64.1.2"))
                && LanServer.isLocalPeerAddress(InetAddress.getByName("100.127.0.1"))
                && !LanServer.isLocalPeerAddress(InetAddress.getByName("100.128.0.1"))
                && !LanServer.isLocalPeerAddress(InetAddress.getByName(v6.get(0))));

        LanServer server = new LanServer(LanServer.DEFAULT_DISCOVERY_PORT);
        Map<String, Object> info = server.start();
        int port = ((Integer) info.get("port")).intValue();
        List<?> urls = (List<?>) info.get("ipv6Urls");
        boolean goodUrls = Boolean.TRUE.equals(info.get("ipv6Listening")) && urls.size() == v6.size() && urls.size() > 0;
        for (Object o : urls) goodUrls = goodUrls && Pattern.matches("^http://\\[[0-9a-f:]+\\]:" + port + "/t/[0-9a-f]{32}$", String.valueOf(o));
        check("双栈监听并返回 IPv6 invite URL", goodUrls, urls);

        String invite = String.valueOf(urls.get(0));
        String[] h = http(invite + "/api/health", "GET", null);
        check("公网 IPv6 邀请地址 health 200", h[0].equals("200") && h[1].contains("battlecommander-lan-v1"), h[1]);
        URL inviteUrl = new URL(invite);
        String base = inviteUrl.getProtocol() + "://" + inviteUrl.getHost() + ":" + port;
        String[] bare = http(base + "/api/create", "POST", "{\"peer\":\"bare-ipv6\"}");
        check("公网 IPv6 无邀请口令被拒绝", bare[0].equals("403") && bare[1].contains("remote_invite_required"), bare);
        String[] created = http(invite + "/api/create", "POST", "{\"peer\":\"host-v6\"}");
        Matcher mr = Pattern.compile("\"room\":\"(\\d{4})\"").matcher(created[1]);
        check("公网 IPv6 完整邀请地址可创建房间", created[0].equals("200") && mr.find(), created[1]);
        String room = mr.group(1);
        String local = String.valueOf(info.get("localUrl"));
        String[] joined = http(local + "/api/join", "POST", "{\"room\":\"" + room + "\",\"peer\":\"guest-v4\"}");
        check("IPv4 客机可加入 IPv6 端创建的同房间", joined[0].equals("200") && joined[1].contains("\"ok\":true"), joined[1]);
        String[] sent = http(invite + "/api/send", "POST", "{\"room\":\"" + room + "\",\"peer\":\"host-v6\",\"msg\":{\"type\":\"hello-v6\"}}");
        String[] got = http(local + "/api/poll?room=" + room + "&peer=guest-v4&since=0&timeout=2", "GET", null);
        check("IPv6 邀请路径发送→IPv4 长轮询收到（共享房间）", sent[0].equals("200") && got[0].equals("200") && got[1].contains("hello-v6"), got[1]);
        http(local + "/api/leave", "POST", "{\"room\":\"" + room + "\",\"peer\":\"guest-v4\"}");
        http(invite + "/api/leave", "POST", "{\"room\":\"" + room + "\",\"peer\":\"host-v6\"}");

        String parsed = LanServer.parseManualAddress(invite);
        check("手动地址保留 IPv6 /t/ 路径", invite.equals(parsed), parsed);
        check("接受 IPv6 方括号手动地址", LanServer.parseManualAddress("[2409:8a1b:443:dad4::1]:54321") != null);
        check("拒绝 userinfo 与任意路径", LanServer.parseManualAddress("http://u:p@127.0.0.1:1234") == null
                && LanServer.parseManualAddress("http://127.0.0.1:1234/evil") == null);
        server.stop();
        check("停止后 IPv6 监听状态清除", !server.isRunning() && Boolean.FALSE.equals(server.info().get("ipv6Listening")));
        System.out.println(failed == 0 ? "ANDROID JAVA IPV6 PASSED " + passed + " checks"
                : "ANDROID JAVA IPV6 FAILED " + failed + "/" + (passed + failed));
        System.exit(failed == 0 ? 0 : 1);
    }
}
