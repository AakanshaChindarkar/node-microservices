// importing env
require("dotenv").config();

// Declaring variables for http server
const http = require("http");
const url = require("url");

// Declaring ElasticSearch Variables
const { Client } = require("@elastic/elasticsearch");
const elasticIndex = process.env.ELASTIC_INDEX;
const port = process.env.ELASTIC_PORT;
const esClient = new Client({ node: process.env.ELASTIC_URL });

const server = http.createServer(async (req, res) => {
  // getting the url passed
  const parsedUrl = url.parse(req.url, true);
  const methodUsed = req.method;
  const pathNameUsed = parsedUrl.pathname;

  if (methodUsed === "GET" && pathNameUsed === "/search") {
    const findName = parsedUrl.query.q || "";
    if (!findName) {
      res.end(
        JSON.stringify({ message: "Paramater for searching was not passed" })
      );
    }
    try {
      // First checking if the specificed index exits or not
      const indexExists = await esClient.indices.exists({
        index: elasticIndex,
      });
      if (!indexExists) {
        await esClient.indices.create({ index: elasticIndex });
      }
      //   this index creation always throws an error in new version, i will catch it later
      const fetchedData = await esClient.search({
        query: {
          match: {
            name: findName,
          },
        },
      });
      const fetchedValues = fetchedData.hits.hits.map((hit) => hit._source);

      res.writeHead(200, { "Content-Type": "application-json" });
      res.end(
        JSON.stringify({ message: "Fetched data:", response: fetchedValues })
      );
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application-json" });
      res.end(JSON.stringify({ message: "ERROR", res: err.message }));
    }
  }
});
server.listen(port, () => {
  console.log(`Sever started at : http://localhost:${port}`);
});
