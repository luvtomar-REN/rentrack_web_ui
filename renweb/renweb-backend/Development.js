const express = require("express");
const app = express();
const path = require("path");
const pgsql = require("pg").Pool;
const session = require("express-session");
const pgStore = require("express-pg-session")(session);
const AccountRouter = require("./routers/AccountRouter");
const ContractRouter = require("./routers/ContractRouter");
const ProductRouter = require("./routers/ProductRouter");
const VendorRouter = require("./routers/VendorRouter");
const BidRouter = require("./routers/BidRouter");
const OrderRouter = require("./routers/OrderRouter");
const SnagsRouter = require("./routers/SnagsRouter");
const PortalManagementRouter = require("./routers/PortalManagementRouter");
const HRRouter = require("./routers/HRRouter");
const DefenceRouter = require("./routers/DefenceRouter");
const FloorToolRouter = require("./routers/FloorToolRouter");
const CLEISKULookupRouter = require("./routers/CLEISKULookupRouter");
const dotenv = require("dotenv").config({ path: __dirname + "/.env" });

//app.use(express.static(path.join(__dirname, "build")));
//app.use(express.json());
app.use(express.json({ limit: "50mb" }));
app.use(
  express.urlencoded({ limit: "50mb", extended: true, parameterLimit: 500000 })
);

const db = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.SCHEMA,
});

let columnNames = {
  session_id: "sid",
  session_data: "sess",
  expire: "expire",
};
app.use(
  session({
    store: new pgStore({
      pool: db,
      tableName: "user_sessions",
      schemaName: "web_backend",
      colums: columnNames,
    }),
    secret: process.env.SESSSECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 28800000 }, //8 hours
  })
);

new AccountRouter(app, db);
new ContractRouter(app, db);
new ProductRouter(app, db);
new VendorRouter(app, db);
new BidRouter(app, db);
new OrderRouter(app, db);
new SnagsRouter(app, db);
new PortalManagementRouter(app, db);
new HRRouter(app, db);
new DefenceRouter(app,db);
new FloorToolRouter(app,db);
new CLEISKULookupRouter(app,db);

//app.get("/", function (req, res) {
//  res.sendFile(path.join(__dirname, "build", "index.html"));
//});

app.listen(8080);
