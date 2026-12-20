package com.battlecommander.mobile;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;

/**
 * 空战指挥官 · Android 局域网房间中继。
 *
 * 纯 Java 实现（不依赖 Android API），和 desktop/lan-server.js 的 HTTP / UDP 协议一致。
 * 只做两件事：把同房间两端的 JSON 消息转发给对方；用 UDP 广播按 4 位房间号发现房主。
 */
public class LanServer {
    public static final String PROTOCOL = "battlecommander-lan-v1";
    public static final int DEFAULT_DISCOVERY_PORT = 47831;
    private static final int MAX_BODY = 512 * 1024;

    private final int discoveryPort;
    private final ConcurrentHashMap<String, Room> rooms = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final ExecutorService clients = Executors.newCachedThreadPool(new ThreadFactory() {
        @Override public Thread newThread(Runnable r) {
            Thread t = new Thread(r, "BattleLAN-client");
            t.setDaemon(true);
            return t;
        }
    });
    private volatile boolean running = false;
    private volatile int port = 0;
    private volatile boolean ipv6Listening = false;
    private volatile String ipv6Error = null;
    private ServerSocket serverSocket = null;
    private DatagramSocket udpSocket = null;
    private Thread acceptThread = null;
    private Thread udpThread = null;
    private long startedAt = 0;
    private final String remoteToken;

    public LanServer(int discoveryPort) {
        this.discoveryPort = discoveryPort > 0 && discoveryPort < 65536 ? discoveryPort : DEFAULT_DISCOVERY_PORT;
        this.remoteToken = randomHex(16);
    }

    public synchronized Map<String, Object> start() throws IOException {
        if (running) return info();
        ServerSocket six = null;
        boolean v6ok = false;
        String v6err = null;
        try {
            // 先尝试 IPv6 通配地址。Android/Linux 上默认是 dual-stack，可同时接 IPv4。
            six = new ServerSocket();
            six.setReuseAddress(true);
            six.bind(new InetSocketAddress(InetAddress.getByName("::"), 0));
            this.serverSocket = six;
            this.port = six.getLocalPort();
            this.running = true;
            this.startedAt = System.currentTimeMillis();
            startAcceptThread();
            if (canConnectIPv4(this.port)) {
                v6ok = true;
            } else {
                // 万一系统默认是 IPv6-only，回退到 IPv4-only 服务，保证局域网功能不坏。
                v6err = "ipv6_socket_not_dualstack";
                this.running = false;
                try { six.close(); } catch (Exception ignored) {}
                try { acceptThread.join(500); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
                this.acceptThread = null;
                this.serverSocket = null;
            }
        } catch (Exception e) {
            v6err = e.getClass().getSimpleName();
            this.running = false;
            if (six != null) { try { six.close(); } catch (Exception ignored) {} }
            this.serverSocket = null;
        }
        if (!v6ok) {
            ServerSocket four = new ServerSocket();
            four.setReuseAddress(true);
            four.bind(new InetSocketAddress(0));
            this.serverSocket = four;
            this.port = four.getLocalPort();
            this.running = true;
            this.startedAt = System.currentTimeMillis();
            startAcceptThread();
        }
        this.ipv6Listening = v6ok;
        this.ipv6Error = v6err;
        ServerSocket ss = this.serverSocket;

        DatagramSocket ds;
        try {
            ds = new DatagramSocket(null);
            ds.setReuseAddress(true);
            ds.bind(new InetSocketAddress(discoveryPort));
        } catch (Exception e) {
            running = false;
            try { ss.close(); } catch (Exception ignored) {}
            throw new IOException("discovery_port_unavailable", e);
        }
        this.udpSocket = ds;
        udpThread = new Thread(new Runnable() {
            @Override public void run() { udpLoop(); }
        }, "BattleLAN-discovery");
        udpThread.setDaemon(true);
        udpThread.start();
        return info();
    }

    private void startAcceptThread() {
        acceptThread = new Thread(new Runnable() {
            @Override public void run() { acceptLoop(); }
        }, "BattleLAN-accept");
        acceptThread.setDaemon(true);
        acceptThread.start();
    }

    private static boolean canConnectIPv4(int p) {
        Socket probe = new Socket();
        try {
            probe.connect(new InetSocketAddress("127.0.0.1", p), 800);
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            try { probe.close(); } catch (Exception ignored) {}
        }
    }

    public synchronized void stop() {
        if (!running && serverSocket == null && udpSocket == null) return;
        running = false;
        for (Room room : rooms.values()) room.close();
        rooms.clear();
        try { if (serverSocket != null) serverSocket.close(); } catch (Exception ignored) {}
        try { if (udpSocket != null) udpSocket.close(); } catch (Exception ignored) {}
        serverSocket = null;
        udpSocket = null;
        ipv6Listening = false;
        acceptThread = null;
        clients.shutdownNow();
    }

    /**
     * 房主关闭软件：在停止本地中继前，给每个房间的客机放一条“房主关闭软件，视为投降”，
     * 等客机的长轮询取走（最多 timeoutMs）后再让停止流程继续。
     */
    public int forfeitHostAndWait(long timeoutMs) {
        List<Object[]> pending = new ArrayList<>();
        for (Room room : rooms.values()) {
            List<String> targets = new ArrayList<>();
            synchronized (room) {
                if (room.closed || !room.inboxes.containsKey(room.hostPeer)) continue;
                for (String peer : room.inboxes.keySet()) {
                    if (!peer.equals(room.hostPeer)) targets.add(peer);
                }
                if (targets.isEmpty()) continue;
                room.leave(room.hostPeer, "{\"type\":\"surrender\",\"reason\":\"app_closed\",\"rounds\":1}");
            }
            for (String peer : targets) pending.add(new Object[]{room, peer});
        }
        if (pending.isEmpty()) return 0;
        long wait = Math.max(100, Math.min(5000, timeoutMs <= 0 ? 1500 : timeoutMs));
        long deadline = System.nanoTime() + wait * 1000000L;
        try {
            while (System.nanoTime() < deadline) {
                boolean waiting = false;
                for (Object[] item : pending) {
                    Room room = (Room) item[0];
                    String peer = (String) item[1];
                    synchronized (room) {
                        Inbox box = room.inboxes.get(peer);
                        if (box != null && !box.queue.isEmpty()) { waiting = true; break; }
                    }
                }
                if (!waiting) break;
                Thread.sleep(20);
            }
            Thread.sleep(80);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
        return pending.size();
    }

    public boolean isRunning() { return running; }

    public Map<String, Object> info() {
        List<String> addresses = getLanAddresses();
        List<String> ipv6Addresses = ipv6Listening ? getIpv6Addresses() : Collections.<String>emptyList();
        List<String> ipv6Urls = new ArrayList<>();
        for (String address : ipv6Addresses) {
            ipv6Urls.add("http://[" + address + "]:" + port + "/t/" + remoteToken);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("ok", true);
        out.put("port", port);
        out.put("discoveryPort", discoveryPort);
        out.put("addresses", addresses);
        out.put("primaryAddress", addresses.isEmpty() ? "127.0.0.1" : addresses.get(0));
        out.put("localUrl", "http://127.0.0.1:" + port);
        out.put("ipv6Listening", ipv6Listening);
        out.put("ipv6Addresses", ipv6Addresses);
        out.put("ipv6Urls", ipv6Urls);
        out.put("ipv6Error", ipv6Error);
        return out;
    }

    /** 房间：同一把锁保护 inboxes + wait/notify 实现长轮询。 */
    private static final class Room {
        final String id;
        final String hostPeer;
        final String matchId;
        final Map<String, Inbox> inboxes = new HashMap<>();
        boolean closed = false;

        Room(String id, String hostPeer, String matchId) {
            this.id = id;
            this.hostPeer = hostPeer;
            this.matchId = matchId;
            inboxes.put(hostPeer, new Inbox());
        }

        synchronized String addPeer(String peer) {
            if (closed) return "closed";
            if (inboxes.containsKey(peer)) return "ok";
            if (inboxes.size() >= 2) return "full";
            inboxes.put(peer, new Inbox());
            return "ok";
        }

        synchronized String send(String sender, String rawMsg) {
            if (closed) return "closed";
            if (!inboxes.containsKey(sender)) return "not_in_room";
            for (Map.Entry<String, Inbox> e : inboxes.entrySet()) {
                if (e.getKey().equals(sender)) continue;
                Inbox box = e.getValue();
                box.queue.addLast(new Queued(++box.seq, rawMsg));
            }
            notifyAll();
            return "ok";
        }

        synchronized String leave(String peer, String surrenderMsg) {
            if (!inboxes.containsKey(peer)) return "not_in_room";
            if (surrenderMsg != null) {
                for (Map.Entry<String, Inbox> e : inboxes.entrySet()) {
                    if (e.getKey().equals(peer)) continue;
                    Inbox box = e.getValue();
                    box.queue.addLast(new Queued(++box.seq, surrenderMsg));
                }
            }
            inboxes.remove(peer);
            notifyAll();
            return "ok";
        }

        synchronized PollResult poll(String peer, int since, int timeoutSeconds) {
            Inbox box = inboxes.get(peer);
            if (box == null || closed) return null;
            long deadline = System.nanoTime() + Math.max(0, timeoutSeconds) * 1000000000L;
            while (true) {
                while (!box.queue.isEmpty() && box.queue.peekFirst().seq <= since) box.queue.removeFirst();
                if (!box.queue.isEmpty()) {
                    List<String> msgs = new ArrayList<>();
                    int next = since;
                    while (!box.queue.isEmpty()) {
                        Queued q = box.queue.removeFirst();
                        next = q.seq;
                        msgs.add(q.msg);
                    }
                    return new PollResult(msgs, next);
                }
                if (closed || inboxes.get(peer) != box) return null;
                long remain = deadline - System.nanoTime();
                if (remain <= 0) return new PollResult(new ArrayList<String>(), since);
                try {
                    long ms = remain / 1000000L;
                    int ns = (int) (remain % 1000000L);
                    wait(Math.max(1, ms), Math.max(0, ns));
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    return new PollResult(new ArrayList<String>(), since);
                }
            }
        }

        synchronized void close() {
            closed = true;
            inboxes.clear();
            notifyAll();
        }
    }

    private static final class Inbox {
        final ArrayDeque<Queued> queue = new ArrayDeque<>();
        int seq = 0;
    }

    private static final class Queued {
        final int seq;
        final String msg;
        Queued(int seq, String msg) { this.seq = seq; this.msg = msg; }
    }

    private static final class PollResult {
        final List<String> msgs;
        final int next;
        PollResult(List<String> msgs, int next) { this.msgs = msgs; this.next = next; }
    }

    private String createRoom(String peer) {
        for (int i = 0; i < 500; i++) {
            String id = String.format(Locale.US, "%04d", 1000 + random.nextInt(9000));
            String mid = randomHex(6);
            Room room = new Room(id, peer, mid);
            if (rooms.putIfAbsent(id, room) == null) {
                return id + "\n" + mid;
            }
        }
        for (int n = 1000; n <= 9999; n++) {
            String id = String.format(Locale.US, "%04d", n);
            Room room = new Room(id, peer, randomHex(6));
            if (rooms.putIfAbsent(id, room) == null) return id + "\n" + room.matchId;
        }
        return null;
    }

    private String randomHex(int bytes) {
        byte[] b = new byte[bytes];
        random.nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format(Locale.US, "%02x", x & 255));
        return sb.toString();
    }

    private void acceptLoop() {
        while (running) {
            try {
                final Socket s = serverSocket.accept();
                clients.execute(new Runnable() {
                    @Override public void run() { handleClient(s); }
                });
            } catch (IOException e) {
                if (!running) break;
                try { Thread.sleep(50); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
            } catch (Exception e) {
                if (!running) break;
            }
        }
    }

    private void handleClient(Socket sock) {
        try {
            sock.setSoTimeout(30000);
            BufferedInputStream in = new BufferedInputStream(sock.getInputStream());
            OutputStream out = sock.getOutputStream();
            String requestLine = readLine(in);
            if (requestLine == null) return;
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) { sendResponse(out, 400, "{\"error\":\"bad_request\"}"); return; }
            String method = parts[0];
            String target = parts[1];
            int contentLength = 0;
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int p = line.indexOf(':');
                if (p > 0 && line.substring(0, p).trim().equalsIgnoreCase("content-length")) {
                    try { contentLength = Integer.parseInt(line.substring(p + 1).trim()); } catch (Exception ignored) {}
                }
            }
            if (contentLength < 0 || contentLength > MAX_BODY) {
                sendResponse(out, 413, "{\"error\":\"payload_too_large\"}");
                return;
            }
            byte[] body = contentLength > 0 ? readFully(in, contentLength) : new byte[0];
            if ("OPTIONS".equals(method)) { sendResponse(out, 204, null); return; }
            int qmark = target.indexOf('?');
            String path = qmark >= 0 ? target.substring(0, qmark) : target;
            String query = qmark >= 0 ? target.substring(qmark + 1) : "";
            boolean tokenOK = false;
            if (path.startsWith("/t/")) {
                String prefix = "/t/" + remoteToken;
                if (path.startsWith(prefix + "/api/")) {
                    tokenOK = true;
                    path = path.substring(prefix.length());
                } else {
                    sendResponse(out, 404, "{\"error\":\"not_found\"}");
                    return;
                }
            }
            if (!tokenOK && !"/api/health".equals(path) && !isLocalPeerAddress(sock.getInetAddress())) {
                sendResponse(out, 403, "{\"error\":\"remote_invite_required\"}");
                return;
            }
            if ("GET".equals(method) && "/api/health".equals(path)) {
                sendResponse(out, 200, "{\"ok\":true,\"app\":\"" + PROTOCOL + "\",\"rooms\":" + rooms.size() + ",\"time\":" + System.currentTimeMillis() + "}");
                return;
            }
            if ("POST".equals(method)) {
                Map<String, String> data;
                try {
                    data = parseObject(new String(body, StandardCharsets.UTF_8));
                } catch (Exception e) {
                    sendResponse(out, 400, "{\"error\":\"bad_json\"}");
                    return;
                }
                if ("/api/create".equals(path)) {
                    String peer = normalizePeer(stringField(data, "peer"));
                    if (peer == null) { sendResponse(out, 400, "{\"error\":\"bad_request\"}"); return; }
                    String made = createRoom(peer);
                    if (made == null) { sendResponse(out, 503, "{\"error\":\"no_room_available\"}"); return; }
                    String[] x = made.split("\\n", -1);
                    sendResponse(out, 200, "{\"room\":\"" + x[0] + "\",\"matchId\":\"" + x[1] + "\"}");
                    return;
                }
                if ("/api/join".equals(path)) {
                    String peer = normalizePeer(stringField(data, "peer"));
                    String id = normalizeRoom(stringField(data, "room"));
                    if (peer == null || id == null) { sendResponse(out, 400, "{\"error\":\"bad_request\"}"); return; }
                    Room room = rooms.get(id);
                    if (room == null) { sendResponse(out, 404, "{\"error\":\"room_not_found\"}"); return; }
                    String status = room.addPeer(peer);
                    if ("ok".equals(status)) {
                        sendResponse(out, 200, "{\"ok\":true,\"matchId\":\"" + room.matchId + "\"}");
                    } else if ("full".equals(status)) {
                        sendResponse(out, 409, "{\"error\":\"room_full\"}");
                    } else {
                        sendResponse(out, 404, "{\"error\":\"room_not_found\"}");
                    }
                    return;
                }
                if ("/api/send".equals(path)) {
                    String peer = normalizePeer(stringField(data, "peer"));
                    String id = normalizeRoom(stringField(data, "room"));
                    String msg = data.get("msg");
                    if (peer == null || id == null || msg == null) { sendResponse(out, 400, "{\"error\":\"bad_request\"}"); return; }
                    Room room = rooms.get(id);
                    if (room == null) { sendResponse(out, 404, "{\"error\":\"room_not_found\"}"); return; }
                    String status = room.send(peer, msg);
                    if ("ok".equals(status)) sendResponse(out, 200, "{\"ok\":true}");
                    else sendResponse(out, 404, "{\"error\":\"" + status + "\"}");
                    return;
                }
                if ("/api/leave".equals(path)) {
                    String peer = normalizePeer(stringField(data, "peer"));
                    String id = normalizeRoom(stringField(data, "room"));
                    if (peer == null || id == null) { sendResponse(out, 400, "{\"error\":\"bad_request\"}"); return; }
                    Room room = rooms.get(id);
                    if (room == null) { sendResponse(out, 200, "{\"ok\":true}"); return; }
                    String surrender = null;
                    if (boolField(data, "forfeit")) {
                        String reason = stringField(data, "reason");
                        if (reason == null || reason.isEmpty()) reason = "page_closed";
                        if (reason.length() > 32) reason = reason.substring(0, 32);
                        int rounds = intField(data, "rounds", 1);
                        if (rounds < 1) rounds = 1;
                        if (rounds > 999) rounds = 999;
                        surrender = "{\"type\":\"surrender\",\"reason\":" + quote(reason) + ",\"rounds\":" + rounds + "}";
                    }
                    String status = room.leave(peer, surrender);
                    if ("ok".equals(status)) {
                        boolean empty;
                        synchronized (room) { empty = room.inboxes.isEmpty(); }
                        if (empty) { rooms.remove(id, room); room.close(); }
                    }
                    sendResponse(out, 200, "{\"ok\":true}");
                    return;
                }
                sendResponse(out, 404, "{\"error\":\"not_found\"}");
                return;
            }
            if ("GET".equals(method) && "/api/poll".equals(path)) {
                Map<String, String> q = parseQuery(query);
                String peer = normalizePeer(q.get("peer"));
                String id = normalizeRoom(q.get("room"));
                if (peer == null || id == null) { sendResponse(out, 400, "{\"error\":\"bad_request\"}"); return; }
                int since = parseInt(q.get("since"), 0);
                if (since < 0) since = 0;
                int timeout = parseInt(q.get("timeout"), 20);
                if (timeout < 0) timeout = 0;
                if (timeout > 20) timeout = 20;
                Room room = rooms.get(id);
                if (room == null) { sendResponse(out, 404, "{\"error\":\"room_not_found\"}"); return; }
                PollResult result = room.poll(peer, since, timeout);
                if (result == null) { sendResponse(out, 404, "{\"error\":\"not_in_room\"}"); return; }
                StringBuilder sb = new StringBuilder("{\"msgs\":[");
                for (int i = 0; i < result.msgs.size(); i++) {
                    if (i > 0) sb.append(',');
                    sb.append(result.msgs.get(i));
                }
                sb.append("],\"next\":").append(result.next).append('}');
                sendResponse(out, 200, sb.toString());
                return;
            }
            sendResponse(out, 404, "{\"error\":\"not_found\"}");
        } catch (Exception e) {
            // 连接断开/客户端取消轮询时，不把异常带到服务主线程
        } finally {
            try { sock.close(); } catch (Exception ignored) {}
        }
    }

    private void udpLoop() {
        byte[] buf = new byte[2048];
        while (running) {
            try {
                DatagramPacket pkt = new DatagramPacket(buf, buf.length);
                udpSocket.receive(pkt);
                String s = new String(pkt.getData(), pkt.getOffset(), pkt.getLength(), StandardCharsets.UTF_8);
                Map<String, String> m;
                try { m = parseObject(s); } catch (Exception e) { continue; }
                if (!PROTOCOL.equals(stringField(m, "app")) || !"discover".equals(stringField(m, "type"))) continue;
                String id = normalizeRoom(stringField(m, "room"));
                if (id == null || !rooms.containsKey(id)) continue;
                String answer = "{\"app\":\"" + PROTOCOL + "\",\"type\":\"offer\",\"room\":\"" + id + "\",\"port\":" + port + "}";
                byte[] b = answer.getBytes(StandardCharsets.UTF_8);
                udpSocket.send(new DatagramPacket(b, b.length, pkt.getAddress(), pkt.getPort()));
            } catch (SocketTimeoutException e) {
                // bind 后没有设置超时；保留分支便于未来调优
            } catch (Exception e) {
                if (!running) break;
            }
        }
    }

    private static byte[] readFully(InputStream in, int size) throws IOException {
        byte[] b = new byte[size];
        int off = 0;
        while (off < size) {
            int n = in.read(b, off, size - off);
            if (n < 0) throw new IOException("short_body");
            off += n;
        }
        return b;
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        int c;
        boolean any = false;
        while ((c = in.read()) >= 0) {
            any = true;
            if (c == '\n') break;
            if (c != '\r') out.write(c);
            if (out.size() > 16384) break;
        }
        if (!any && c < 0) return null;
        return new String(out.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static void sendResponse(OutputStream out, int status, String body) throws IOException {
        String phrase = status == 200 ? "OK" : status == 204 ? "No Content" : status == 400 ? "Bad Request" :
                status == 404 ? "Not Found" : status == 409 ? "Conflict" : status == 413 ? "Payload Too Large" : status == 503 ? "Service Unavailable" : "Error";
        byte[] bytes = body == null ? new byte[0] : body.getBytes(StandardCharsets.UTF_8);
        String head = "HTTP/1.1 " + status + " " + phrase + "\r\n" +
                "Access-Control-Allow-Origin: *\r\n" +
                "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                "Access-Control-Allow-Headers: Content-Type\r\n" +
                "Access-Control-Allow-Private-Network: true\r\n" +
                "Cache-Control: no-store\r\n" +
                "X-Content-Type-Options: nosniff\r\n" +
                "Content-Type: application/json; charset=utf-8\r\n" +
                "Content-Length: " + bytes.length + "\r\n" +
                "Connection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.ISO_8859_1));
        out.write(bytes);
        out.flush();
    }

    private static Map<String, String> parseQuery(String query) {
        Map<String, String> out = new HashMap<>();
        if (query == null || query.isEmpty()) return out;
        for (String part : query.split("&")) {
            int p = part.indexOf('=');
            String k = p >= 0 ? part.substring(0, p) : part;
            String v = p >= 0 ? part.substring(p + 1) : "";
            try {
                k = URLDecoder.decode(k, "UTF-8");
                v = URLDecoder.decode(v, "UTF-8");
            } catch (Exception ignored) {}
            out.put(k, v);
        }
        return out;
    }

    private static int parseInt(String s, int dflt) {
        if (s == null || s.isEmpty()) return dflt;
        try { return Integer.parseInt(s.trim()); } catch (Exception e) { return dflt; }
    }

    private static String normalizePeer(String s) {
        if (s == null) return null;
        s = s.trim();
        return s.matches("[A-Za-z0-9_-]{1,40}") ? s : null;
    }

    private static String normalizeRoom(String s) {
        if (s == null) return null;
        s = s.trim();
        return s.matches("\\d{4}") ? s : null;
    }

    // ---------- 极简 JSON：只解析对象顶层，值保留原始 JSON，用于精确转发任意消息 ----------
    private static String skipWs(String s, int i) {
        while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
        return String.valueOf(i);
    }

    private static int skipSpaces(String s, int i) {
        while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
        return i;
    }

    private static int scanString(String s, int start) throws Exception {
        int i = start + 1;
        while (i < s.length()) {
            char c = s.charAt(i);
            if (c == '\\') { i += 2; continue; }
            if (c == '"') return i + 1;
            i++;
        }
        throw new Exception("bad_json_string");
    }

    private static int scanValue(String s, int i) throws Exception {
        if (i >= s.length()) throw new Exception("bad_json_value");
        char c = s.charAt(i);
        if (c == '"') return scanString(s, i);
        if (c == '{' || c == '[') {
            char open = c, close = c == '{' ? '}' : ']';
            int depth = 0;
            while (i < s.length()) {
                char x = s.charAt(i);
                if (x == '"') { i = scanString(s, i); continue; }
                if (x == open) depth++;
                else if (x == close) { depth--; if (depth == 0) return i + 1; }
                i++;
            }
            throw new Exception("bad_json_container");
        }
        while (i < s.length()) {
            char x = s.charAt(i);
            if (x == ',' || x == '}' || x == ']' || Character.isWhitespace(x)) break;
            i++;
        }
        if (i == 0) throw new Exception("bad_json_value");
        return i;
    }

    private static String decodeString(String raw) throws Exception {
        if (raw == null || raw.length() < 2 || raw.charAt(0) != '"' || raw.charAt(raw.length() - 1) != '"') throw new Exception("not_string");
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i < raw.length() - 1; i++) {
            char c = raw.charAt(i);
            if (c != '\\') { sb.append(c); continue; }
            i++;
            if (i >= raw.length() - 1) throw new Exception("bad_escape");
            char e = raw.charAt(i);
            switch (e) {
                case '"': sb.append('"'); break;
                case '\\': sb.append('\\'); break;
                case '/': sb.append('/'); break;
                case 'b': sb.append('\b'); break;
                case 'f': sb.append('\f'); break;
                case 'n': sb.append('\n'); break;
                case 'r': sb.append('\r'); break;
                case 't': sb.append('\t'); break;
                case 'u':
                    if (i + 4 >= raw.length()) throw new Exception("bad_unicode");
                    sb.append((char) Integer.parseInt(raw.substring(i + 1, i + 5), 16));
                    i += 4;
                    break;
                default: throw new Exception("bad_escape");
            }
        }
        return sb.toString();
    }

    private static Map<String, String> parseObject(String s) throws Exception {
        Map<String, String> out = new LinkedHashMap<>();
        int i = skipSpaces(s, 0);
        if (i >= s.length() || s.charAt(i) != '{') throw new Exception("not_object");
        i++;
        while (true) {
            i = skipSpaces(s, i);
            if (i >= s.length()) throw new Exception("eof");
            if (s.charAt(i) == '}') { i++; break; }
            int ke = scanString(s, i);
            String key = decodeString(s.substring(i, ke));
            i = skipSpaces(s, ke);
            if (i >= s.length() || s.charAt(i) != ':') throw new Exception("missing_colon");
            i = skipSpaces(s, i + 1);
            int vs = i;
            int ve = scanValue(s, i);
            out.put(key, s.substring(vs, ve).trim());
            i = skipSpaces(s, ve);
            if (i < s.length() && s.charAt(i) == ',') { i++; continue; }
            if (i < s.length() && s.charAt(i) == '}') { i++; break; }
            throw new Exception("missing_comma");
        }
        return out;
    }

    private static String stringField(Map<String, String> m, String key) {
        String raw = m.get(key);
        if (raw == null) return null;
        try { return decodeString(raw); } catch (Exception e) { return null; }
    }

    private static boolean boolField(Map<String, String> m, String key) {
        return "true".equals(m.get(key));
    }

    private static int intField(Map<String, String> m, String key, int dflt) {
        String raw = m.get(key);
        if (raw == null) return dflt;
        try { return (int) Double.parseDouble(raw); } catch (Exception e) { return dflt; }
    }

    private static String quote(String s) {
        StringBuilder sb = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                default:
                    if (c < 0x20) sb.append(String.format(Locale.US, "\\u%04x", (int) c));
                    else sb.append(c);
            }
        }
        return sb.append('"').toString();
    }

    // ---------- 局域网地址 + UDP 自动发现 ----------
    public static boolean isGlobalIPv6Address(InetAddress a) {
        if (!(a instanceof Inet6Address) || a.isAnyLocalAddress() || a.isLoopbackAddress()
                || a.isLinkLocalAddress() || a.isMulticastAddress()) return false;
        byte[] b = a.getAddress();
        if (b.length != 16) return false;
        int first = ((b[0] & 255) << 8) | (b[1] & 255);
        if (first < 0x2000 || first > 0x3fff) return false;
        int b0 = b[0] & 255, b1 = b[1] & 255, b2 = b[2] & 255, b3 = b[3] & 255;
        if (b0 == 0x20 && b1 == 0x01 && b2 == 0x00 && b3 == 0x00) return false; // Teredo
        if (b0 == 0x20 && b1 == 0x01 && b2 == 0x0d && b3 == 0xb8) return false; // documentation
        if (b0 == 0x20 && b1 == 0x02) return false; // 6to4
        return true;
    }

    public static boolean isLocalPeerAddress(InetAddress a) {
        if (a == null) return false;
        if (a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isAnyLocalAddress()) return true;
        byte[] b = a.getAddress();
        if (b.length == 4) {
            int first = b[0] & 255, second = b[1] & 255;
            // 100.64.0.0/10：CGNAT / Tailscale 等共享地址段，不是公网单播。
            return first == 100 && second >= 64 && second <= 127;
        }
        if (b.length == 16) {
            int first = b[0] & 255;
            return first == 0xfc || first == 0xfd; // IPv6 unique-local
        }
        return false;
    }

    public static List<String> getIpv6Addresses() {
        List<String[]> found = new ArrayList<>();
        java.util.HashSet<String> seen = new java.util.HashSet<>();
        try {
            Enumeration<NetworkInterface> nis = NetworkInterface.getNetworkInterfaces();
            while (nis.hasMoreElements()) {
                NetworkInterface ni = nis.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                String iface = (ni.getName() + " " + ni.getDisplayName()).toLowerCase(Locale.ROOT);
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (!isGlobalIPv6Address(a)) continue;
                    String ip = a.getHostAddress();
                    if (ip == null || ip.indexOf('%') >= 0 || !seen.add(ip)) continue;
                    found.add(new String[]{ip, iface});
                }
            }
        } catch (Exception ignored) {}
        Collections.sort(found, new java.util.Comparator<String[]>() {
            @Override public int compare(String[] a, String[] b) { return addressScore(a[0], a[1]) - addressScore(b[0], b[1]); }
        });
        List<String> all = new ArrayList<>();
        for (String[] a : found) all.add(a[0]);
        return all;
    }

    public static List<String> getLanAddresses() {
        List<String[]> found = new ArrayList<>();
        java.util.HashSet<String> seen = new java.util.HashSet<>();
        try {
            Enumeration<NetworkInterface> nis = NetworkInterface.getNetworkInterfaces();
            while (nis.hasMoreElements()) {
                NetworkInterface ni = nis.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                String iface = (ni.getName() + " " + ni.getDisplayName()).toLowerCase(Locale.ROOT);
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress() || a.isLinkLocalAddress()) continue;
                    String ip = a.getHostAddress();
                    if (seen.add(ip)) found.add(new String[]{ip, iface});
                }
            }
        } catch (Exception ignored) {}
        Collections.sort(found, new java.util.Comparator<String[]>() {
            @Override public int compare(String[] a, String[] b) { return addressScore(a[0], a[1]) - addressScore(b[0], b[1]); }
        });
        List<String> all = new ArrayList<>();
        for (String[] a : found) all.add(a[0]);
        return all;
    }

    private static int addressScore(String ip, String iface) {
        String name = iface == null ? "" : iface.toLowerCase(Locale.ROOT);
        int ifaceScore = 10;
        if (name.contains("wlan") || name.contains("wifi") || name.contains("wi-fi") || name.contains("无线")) ifaceScore = 0;
        else if (name.contains("eth") || name.contains("ethernet") || name.contains("以太网")) ifaceScore = 2;
        if (name.contains("vmnet") || name.contains("vmware") || name.contains("vbox") || name.contains("virtual")
                || name.contains("docker") || name.contains("veth") || name.contains("radmin")
                || name.contains("tun") || name.contains("tap")) ifaceScore = 80;
        int ipScore = 9;
        if (ip.startsWith("192.168.")) ipScore = 0;
        else if (ip.startsWith("10.")) ipScore = 1;
        else if (ip.matches("172\\.(1[6-9]|2\\d|3[01])\\..*")) ipScore = 2;
        // 手机热点常见 192.168.43.x/192.168.137.x 与 Wi-Fi 同属 192.168.*，接口名优先。
        return ifaceScore * 20 + ipScore;
    }

    public static String parseManualAddress(String value) {
        String s = value == null ? "" : value.trim();
        if (s.isEmpty()) return null;
        if (!s.toLowerCase(Locale.ROOT).startsWith("http://") && !s.toLowerCase(Locale.ROOT).startsWith("https://")) s = "http://" + s;
        try {
            URL u = new URL(s);
            if (!"http".equalsIgnoreCase(u.getProtocol())) return null;
            String host = u.getHost();
            if (host == null || host.isEmpty()) return null;
            if (u.getUserInfo() != null) return null;
            String path = u.getPath() == null ? "" : u.getPath();
            if ("/".equals(path)) path = "";
            if (!path.isEmpty() && !path.matches("/t/[0-9a-f]{32}/?")) return null;
            if (path.endsWith("/")) path = path.substring(0, path.length() - 1);
            int p = u.getPort();
            return "http://" + host + (p > 0 ? ":" + p : "") + path;
        } catch (Exception e) { return null; }
    }

    private static List<String> broadcastTargets() {
        LinkedHashMap<String, String> t = new LinkedHashMap<>();
        t.put("127.0.0.1", "127.0.0.1");
        t.put("255.255.255.255", "255.255.255.255");
        try {
            Enumeration<NetworkInterface> nis = NetworkInterface.getNetworkInterfaces();
            while (nis.hasMoreElements()) {
                NetworkInterface ni = nis.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (java.net.InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    if (ia.getBroadcast() != null && ia.getBroadcast().getAddress().length == 4) {
                        t.put(ia.getBroadcast().getHostAddress(), ia.getBroadcast().getHostAddress());
                    }
                }
            }
        } catch (Exception ignored) {}
        return new ArrayList<>(t.values());
    }

    /** 返回 {ok:true,manual,base,room,...} 或 {ok:false,reason}。超时约 2.6 秒。 */
    public static Map<String, Object> discover(String room, String address, int timeoutMs) {
        Map<String, Object> res = new LinkedHashMap<>();
        String id = normalizeRoom(room);
        if (id == null) { res.put("ok", false); res.put("reason", "bad_room"); return res; }
        String addr = address == null ? "" : address.trim();
        if (!addr.isEmpty()) {
            String manual = parseManualAddress(addr);
            if (manual == null) { res.put("ok", false); res.put("reason", "bad_address"); return res; }
            res.put("ok", true); res.put("manual", true); res.put("base", manual); res.put("room", id); return res;
        }
        long deadline = System.nanoTime() + Math.max(500, Math.min(10000, timeoutMs)) * 1000000L;
        DatagramSocket sock = null;
        try {
            sock = new DatagramSocket();
            sock.setBroadcast(true);
            sock.setSoTimeout(250);
            byte[] probe = ("{\"app\":\"" + PROTOCOL + "\",\"type\":\"discover\",\"room\":\"" + id + "\"}").getBytes(StandardCharsets.UTF_8);
            List<String> targets = broadcastTargets();
            long nextSend = 0;
            byte[] buf = new byte[2048];
            while (System.nanoTime() < deadline) {
                long now = System.nanoTime();
                if (now >= nextSend) {
                    for (String target : targets) {
                        try {
                            InetAddress a = InetAddress.getByName(target);
                            sock.send(new DatagramPacket(probe, probe.length, a, DEFAULT_DISCOVERY_PORT));
                        } catch (Exception ignored) {}
                    }
                    nextSend = now + 350000000L;
                }
                try {
                    DatagramPacket rp = new DatagramPacket(buf, buf.length);
                    sock.receive(rp);
                    String s = new String(rp.getData(), rp.getOffset(), rp.getLength(), StandardCharsets.UTF_8);
                    Map<String, String> m = parseObject(s);
                    if (!PROTOCOL.equals(stringField(m, "app")) || !"offer".equals(stringField(m, "type")) || !id.equals(stringField(m, "room"))) continue;
                    int p = intField(m, "port", -1);
                    if (p <= 0 || p > 65535) continue;
                    String host = rp.getAddress().getHostAddress();
                    res.put("ok", true); res.put("manual", false); res.put("base", "http://" + host + ":" + p); res.put("room", id); res.put("host", host); res.put("port", p);
                    return res;
                } catch (SocketTimeoutException ignored) {
                } catch (Exception e) { continue; }
            }
            res.put("ok", false); res.put("reason", "not_found");
            return res;
        } catch (Exception e) {
            res.put("ok", false); res.put("reason", "network_error");
            return res;
        } finally {
            try { if (sock != null) sock.close(); } catch (Exception ignored) {}
        }
    }
}
