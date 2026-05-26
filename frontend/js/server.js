const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const path = require("path");
const app = express();

app.use((req, res, next) => {
    if (req.headers.host === '127.0.0.1:5500') {
        return res.redirect(301, 'http://localhost:5500' + req.url);
    }
    next();
});

// CORS (можно оставить до всех маршрутов)
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});
app.use((req, res, next) => {
    res.setHeader(
        "Content-Security-Policy",
        "default-src 'self' https:; " +
        "img-src 'self' data: https:; " +
        "font-src 'self' https: data:; " +
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; " +
        "style-src 'self' 'unsafe-inline' https:;"
    );
    next();
});
// Прокси (ДО статики)
app.use("/api1", createProxyMiddleware({
    target: "http://localhost:8080",
    changeOrigin: true,
    pathRewrite: { "^/api1": "" }
}));

app.use("/api2", createProxyMiddleware({
    target: "http://localhost:8081",
    changeOrigin: true,
    pathRewrite: { "^/api2": "" }
}));

app.use("/api3", createProxyMiddleware({
    target: "http://localhost:8082",
    changeOrigin: true,
    pathRewrite: { "^/api3": "" }
}));

// Статика (после прокси, чтобы не перехватывать запросы /api*)
app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "login.html"));
});

app.listen(5500, () => {
    console.log("Server running on 5500");
});