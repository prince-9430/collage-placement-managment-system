package com.apexpulse.scanner;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MarketScannerServer {
    private static final List<Signal> SIGNALS = new CopyOnWriteArrayList<>();
    private static final Path DATA_DIR = resolveDataDir();
    private static final Path SIGNALS_FILE = DATA_DIR.resolve("signals.jsonl");

    private static final Pattern FIELD = Pattern.compile("\"([^\"]+)\"\\s*:\\s*(?:\"((?:\\\\.|[^\"\\\\])*)\"|([\\d.]+|true|false))");
    private static final int PORT = Integer.parseInt(System.getenv().getOrDefault("PORT", "8081"));

    private MarketScannerServer() {}

    private static Path resolveDataDir() {
        if (Files.exists(Path.of("backend", "data"))) {
            return Path.of("backend", "data");
        }
        return Path.of("data");
    }

    public static void main(String[] args) throws IOException {
        loadSignals();

        HttpServer server = HttpServer.create(
                new InetSocketAddress(InetAddress.getLoopbackAddress(), PORT), 0);
        server.createContext("/api/", MarketScannerServer::handle);
        server.setExecutor(null);
        server.start();
        System.out.printf("ApexPulse 1:7 Market Scanner API running at http://localhost:%d%n", PORT);
    }

    private static void handle(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod().toUpperCase();

        try {
            if ("/api/health".equals(path) && "GET".equals(method)) {
                respond(exchange, 200, "{\"status\":\"ok\",\"service\":\"apexpulse-1-7-scanner\",\"activeSignals\":" + SIGNALS.size() + "}");
            } else if ("/api/signals".equals(path)) {
                if ("GET".equals(method)) {
                    respond(exchange, 200, jsonSignals());
                } else if ("POST".equals(method)) {
                    createSignal(exchange);
                } else {
                    respond(exchange, 405, jsonError("Method Not Allowed"));
                }
            } else if (path.startsWith("/api/signals/")) {
                String id = path.substring("/api/signals/".length());
                if ("DELETE".equals(method)) {
                    deleteSignal(exchange, id);
                } else {
                    respond(exchange, 405, jsonError("Method Not Allowed"));
                }
            } else if ("/api/stats".equals(path) && "GET".equals(method)) {
                respond(exchange, 200, calculateStatsJson());
            } else {
                respond(exchange, 404, "{\"error\":\"Route not found: " + path + "\"}");
            }
        } catch (IllegalArgumentException exception) {
            respond(exchange, 400, jsonError(exception.getMessage()));
        } catch (Exception exception) {
            exception.printStackTrace(System.err);
            respond(exchange, 500, jsonError("Internal Server Error: " + exception.getMessage()));
        } finally {
            exchange.close();
        }
    }

    private static void createSignal(HttpExchange exchange) throws IOException {
        Map<String, String> fields = parseFields(readBody(exchange));
        String asset = required(fields, "asset").toUpperCase();
        String name = fields.getOrDefault("name", asset);
        String market = fields.getOrDefault("market", "Forex");
        String type = required(fields, "type").toUpperCase(); // BUY or SELL

        double entry = parseNumber(fields, "entry", 0, 1_000_000, 100);
        double stopLoss = parseNumber(fields, "stopLoss", 0, 1_000_000, 95);
        double target = parseNumber(fields, "target", 0, 1_000_000, 135);
        double rrRatio = parseNumber(fields, "rrRatio", 1.0, 50.0, 7.2);
        int winProbability = parseInteger(fields, "winProbability", 50, 100, 92);
        String timeframe = fields.getOrDefault("timeframe", "15M");
        String confluences = fields.getOrDefault("confluences", "Order Block + FVG Retest + Liquidity Grab");

        Signal signal = new Signal(
                UUID.randomUUID().toString(),
                asset,
                name,
                market,
                type,
                entry,
                entry,
                stopLoss,
                target,
                rrRatio,
                winProbability,
                timeframe,
                confluences,
                LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")),
                "Active"
        );

        SIGNALS.add(0, signal);
        persistSignals();
        respond(exchange, 201, json(signal));
    }

    private static void deleteSignal(HttpExchange exchange, String id) throws IOException {
        boolean removed = SIGNALS.removeIf(s -> s.id().equals(id));
        if (removed) {
            persistSignals();
            respond(exchange, 200, "{\"success\":true,\"message\":\"Signal removed\"}");
        } else {
            respond(exchange, 404, jsonError("Signal not found"));
        }
    }

    private static String calculateStatsJson() {
        int total = SIGNALS.size();
        long buySignals = SIGNALS.stream().filter(s -> "BUY".equalsIgnoreCase(s.type())).count();
        long sellSignals = SIGNALS.stream().filter(s -> "SELL".equalsIgnoreCase(s.type())).count();
        double avgRR = SIGNALS.stream().mapToDouble(Signal::rrRatio).average().orElse(7.2);
        double avgWinRate = SIGNALS.stream().mapToInt(Signal::winProbability).average().orElse(92.0);

        return String.format(
                "{\"totalSignals\":%d,\"buySignals\":%d,\"sellSignals\":%d,\"avgRR\":%.1f,\"avgWinRate\":%.1f}",
                total, buySignals, sellSignals, avgRR, avgWinRate
        );
    }

    private static String jsonSignals() {
        List<String> items = new ArrayList<>();
        for (Signal s : SIGNALS) items.add(json(s));
        return "[" + String.join(",", items) + "]";
    }

    private static String json(Signal s) {
        return "{\"id\":" + quote(s.id())
                + ",\"asset\":" + quote(s.asset())
                + ",\"name\":" + quote(s.name())
                + ",\"market\":" + quote(s.market())
                + ",\"type\":" + quote(s.type())
                + ",\"price\":" + s.price()
                + ",\"entry\":" + s.entry()
                + ",\"stopLoss\":" + s.stopLoss()
                + ",\"target\":" + s.target()
                + ",\"rrRatio\":" + s.rrRatio()
                + ",\"winProbability\":" + s.winProbability()
                + ",\"timeframe\":" + quote(s.timeframe())
                + ",\"confluences\":" + quote(s.confluences())
                + ",\"timestamp\":" + quote(s.timestamp())
                + ",\"status\":" + quote(s.status()) + "}";
    }

    private static String quote(String value) {
        if (value == null) return "\"\"";
        StringBuilder result = new StringBuilder("\"");
        for (char ch : value.toCharArray()) {
            switch (ch) {
                case '"' -> result.append("\\\"");
                case '\\' -> result.append("\\\\");
                case '\n' -> result.append("\\n");
                case '\r' -> result.append("\\r");
                case '\t' -> result.append("\\t");
                default -> result.append(ch);
            }
        }
        return result.append('"').toString();
    }

    private static String jsonError(String message) {
        return "{\"error\":" + quote(message) + "}";
    }

    private static synchronized void persistSignals() throws IOException {
        Files.createDirectories(SIGNALS_FILE.getParent());
        Path tmp = SIGNALS_FILE.resolveSibling("signals.tmp");
        List<String> lines = SIGNALS.stream().map(MarketScannerServer::json).toList();
        Files.writeString(tmp, String.join(System.lineSeparator(), lines), StandardCharsets.UTF_8,
                StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE);
        try {
            Files.move(tmp, SIGNALS_FILE, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } catch (AtomicMoveNotSupportedException e) {
            Files.move(tmp, SIGNALS_FILE, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private static void loadSignals() throws IOException {
        SIGNALS.clear();
        if (Files.exists(SIGNALS_FILE)) {
            for (String line : Files.readAllLines(SIGNALS_FILE, StandardCharsets.UTF_8)) {
                if (line.isBlank()) continue;
                Map<String, String> fields = parseFields(line);
                SIGNALS.add(new Signal(
                        required(fields, "id"),
                        required(fields, "asset"),
                        fields.getOrDefault("name", ""),
                        fields.getOrDefault("market", "Forex"),
                        required(fields, "type"),
                        Double.parseDouble(fields.getOrDefault("price", "0")),
                        Double.parseDouble(fields.getOrDefault("entry", "0")),
                        Double.parseDouble(fields.getOrDefault("stopLoss", "0")),
                        Double.parseDouble(fields.getOrDefault("target", "0")),
                        Double.parseDouble(fields.getOrDefault("rrRatio", "7.2")),
                        Integer.parseInt(fields.getOrDefault("winProbability", "90")),
                        fields.getOrDefault("timeframe", "15M"),
                        fields.getOrDefault("confluences", ""),
                        fields.getOrDefault("timestamp", "Just now"),
                        fields.getOrDefault("status", "Active")
                ));
            }
        }
        if (SIGNALS.isEmpty()) {
            seedSignals();
            persistSignals();
        }
    }

    private static void seedSignals() {
        SIGNALS.addAll(List.of(
                new Signal("s1", "XAU/USD", "Gold / US Dollar", "Forex / Metals", "BUY", 2645.2, 2642.5, 2636.5, 2686.9, 7.4, 95, "15M", "4H Order Block + 15M FVG + London Volume", "Just now", "Active"),
                new Signal("s2", "NVDA", "NVIDIA Corporation", "US Stocks", "BUY", 146.4, 145.8, 143.9, 159.48, 7.2, 93, "1H", "Daily Demand Zone + BOS Breakout", "3m ago", "Active"),
                new Signal("s3", "EUR/USD", "Euro / US Dollar", "Forex", "SELL", 1.0538, 1.055, 1.0562, 1.0456, 7.8, 91, "5M", "Asian High Swept + Bearish FVG Displacement", "7m ago", "Active"),
                new Signal("s4", "TSLA", "Tesla Inc", "US Stocks", "BUY", 342.8, 341.0, 337.2, 367.6, 7.0, 89, "15M", "Pre-market Liquidity Purge + EMA Cross", "14m ago", "Active"),
                new Signal("s5", "GBP/JPY", "British Pound / Japanese Yen", "Forex", "BUY", 196.55, 196.2, 195.7, 199.75, 7.1, 94, "1H", "London Fix Inflow + 196.00 Support Bounce", "21m ago", "In Trade")
        ));
    }

    private static String required(Map<String, String> fields, String name) {
        String val = fields.get(name);
        if (val == null || val.isBlank()) throw new IllegalArgumentException(name + " is required");
        return val.trim();
    }

    private static double parseNumber(Map<String, String> fields, String name, double min, double max, double fallback) {
        String val = fields.get(name);
        if (val == null || val.isBlank()) return fallback;
        try {
            double num = Double.parseDouble(val);
            if (num < min || num > max) throw new IllegalArgumentException(name + " out of range");
            return num;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(name + " must be a valid number");
        }
    }

    private static int parseInteger(Map<String, String> fields, String name, int min, int max, int fallback) {
        String val = fields.get(name);
        if (val == null || val.isBlank()) return fallback;
        try {
            int num = Integer.parseInt(val);
            if (num < min || num > max) throw new IllegalArgumentException(name + " out of range");
            return num;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(name + " must be an integer");
        }
    }

    private static String readBody(HttpExchange exchange) throws IOException {
        byte[] bytes = exchange.getRequestBody().readNBytes(32768);
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static Map<String, String> parseFields(String body) {
        Map<String, String> fields = new HashMap<>();
        Matcher matcher = FIELD.matcher(body);
        while (matcher.find()) {
            fields.put(matcher.group(1), matcher.group(2) != null ? matcher.group(2) : matcher.group(3));
        }
        return fields;
    }

    private static void addCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
    }

    private static void respond(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
    }

    public record Signal(
            String id,
            String asset,
            String name,
            String market,
            String type,
            double price,
            double entry,
            double stopLoss,
            double target,
            double rrRatio,
            int winProbability,
            String timeframe,
            String confluences,
            String timestamp,
            String status
    ) {}
}
