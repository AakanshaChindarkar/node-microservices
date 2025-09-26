// importing env
require("dotenv").config();

// For Node.js , i am gonna use http-proxy , for express could have used http-proxy-middleware
const http = require("http");
const url = require("url");
const proxy = require("http-proxy");
const httpPort = process.env.GATEWAY_PORT;
const productListingPort = process.env.MONGO_PORT;
const searchPort = process.env.ELASTIC_PORT;

// Initializing .. creating the proxy server
const httpProxy = new proxy.createProxyServer({});
const gatewayServer = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathMentioned = parsedUrl.pathname;
  if (pathMentioned === "/products") {
    // Product List
    httpProxy.web(req, res, {
      target: `http://localhost:${productListingPort}`,
    });
  } else if (pathMentioned === "/search") {
    httpProxy.web(req, res, { target: `http://localhost:${searchPort}` });
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ message: "PAGE NOT FOUND" }));
  }
});

gatewayServer.listen(httpPort, () => {
  console.log(`Sever started at : http://localhost:${httpPort}`);
});
