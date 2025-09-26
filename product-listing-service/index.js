// importing env
require("dotenv").config();

// Declaring variables for http server
const http = require("http");
const url = require("url");
const port = process.env.MONGO_PORT;

// Declaring MongoDB vars
const { MongoClient } = require("mongodb");
const dbName = process.env.MONGO_DBNAME;
const mongoClient = new MongoClient(process.env.MONGO_URL);
const mongoDb = mongoClient.db(dbName);
const mongoCollection = mongoDb.collection("products");

// Declaring redis variable
const redis = require("redis");
const redisClient = redis.createClient();

// Now writing code for starting mongodb & performing the tasks
async function start() {
  // Using try catch block to catch the errors incase if that happens
  try {
    // connecting mongo server
    await mongoClient.connect();

    // connecting redis
    redisClient.connect();
    redisClient.on("error", (error) => console.log(error.message));

    // creating http server
    const httpServer = http.createServer(async (req, res) => {
      // getting the url passed
      const parsedUrl = url.parse(req.url, true);
      const methodUsed = req.method;
      const pathNameUsed = parsedUrl.pathname;

      //   1 Posting values as the collection is empty
      if (methodUsed === "POST" && pathNameUsed === "/products") {
        let passedValues = "";
        // fetching values from the request thing
        req.on("data", (values) => (passedValues += values));
        req.on("end", async () => {
          const data = JSON.parse(passedValues);

          // While posting data in order to avoid the data corruption deleting any cache present
          redisClient.del("products");

          // Now to insert values node provides 2 methos i.e. insertid and insertids / insertmany or inserton,
          // so cross check the values. using ternary operation
          const result = Array.isArray(data)
            ? await mongoCollection.insertMany(data) // for bulk data
            : await mongoCollection.insertOne(data); //for individual data

          res.writeHead(201, { "Content-Type": "application-json" });
          res.end(
            Array.isArray(data)
              ? JSON.stringify({
                  message: "Data was inserted",
                  insertedId: result.insertedIds,
                })
              : JSON.stringify({
                  message: "Data was inserted",
                  insertedId: result.insertedId,
                })
          );
        });
      }

      //   Fetching Data
      if (methodUsed === "GET" && pathNameUsed === "/products") {
        // Checking cache
        const redisCache = await redisClient.get("products");
        if (redisCache) {
          console.log("Data was cached");
          res.writeHead(200, { "Content-Type": "application-json" });
          res.end(redisCache);
          return;
        }

        const limitPassed = parseInt(parsedUrl.query.limit) || 2; // by default setting value 2 incase not passed throught url
        const pagenoPassed = parseInt(parsedUrl.query.page) || 1; // by default setting value 1 incase not passed throught url
        const skip = (pagenoPassed - 1) * limitPassed; //skipping specific no of pages

        const fetchedProducts = await mongoCollection
          .find()
          .limit(limitPassed)
          .skip(skip)
          .toArray();

        //   Getting the toatl document count for better response count
        const totalCount = mongoCollection.countDocuments();
        if (fetchedProducts === 0 || !fetchedProducts) {
          res.end(JSON.stringify({ message: "No Products" }));
        }
        // Creating a const to store the fetched values in a proper format
        const betterResponse = {
          pagenoPassed,
          totalCount,
          fetchedProducts: fetchedProducts,
        };
        // Caching the data fetched
        const cacheData = await redisClient.setEx(
          "products",
          30,
          JSON.stringify(betterResponse)
        ); //setting expiry

        res.writeHead(200, { "Content-Type": "application-json" });
        res.end(
          JSON.stringify({ message: "Fetched data:", response: betterResponse })
        );
      }
    });
    // starting the server
    httpServer.listen(port, () => {
      console.log(`Sever started at : http://localhost:${port}`);
    });
  } catch (err) {
    console.log(err.message);
  }
}
start();
