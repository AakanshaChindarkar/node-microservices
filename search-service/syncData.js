// importing env
require("dotenv").config();

// Declaring MongoDB vars
const { MongoClient } = require("mongodb");
const dbName = process.env.MONGO_DBNAME;
const mongoClient = new MongoClient(process.env.MONGO_URL);
const mongoDb = mongoClient.db(dbName);
const mongoCollection = mongoDb.collection("products");

// Declaring ElasticSearch Variables
const { Client } = require("@elastic/elasticsearch");
const elasticIndex = process.env.ELASTIC_INDEX;
const esClient = new Client({ node: process.env.ELASTIC_URL });

async function synchDbDatas() {
  //First to synch data, i will need to get the data from mongo
  // strting mongo
  await mongoClient.connect();

  // now getting all values
  const allProducts = await mongoCollection.find().toArray();
  if (allProducts === 0) {
    console.log("No Products in MongoDB");
  }

  //   Now elasticsearchs db
  // First checking if the specificed index exits or not
  const indexExists = await esClient.indices.exists({ index: elasticIndex });
  if (!indexExists) {
    await esClient.indices.create({ index: elasticIndex });
  } else {
    let body = [];
    allProducts.forEach((val) => {
      body.push({ index: { _index: elasticIndex, _id: val._id } });
      body.push({ name: val.name, price: val.price });
    });

    // Adding the complete data in es now
    const result = await esClient.bulk({ refresh: true, body });
    if (result.errors) {
      console.log("Error while inserting in elastic db", result.errors);
    } else {
      console.log("Data synced");
    }
  }
  //   this index creation always throws an error in new version, i will catch it later
}
synchDbDatas();
