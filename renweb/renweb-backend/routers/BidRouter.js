const e = require("express");
const de = require("deasync");
const Atrack = require("../common/ActionTracker");
const dotenv = require("dotenv").config({ path: __dirname + "/.env" });
const fs = require("fs");
const SqlString = require("sqlstring");
const pgsql = require("pg").Pool;

var dbHouse = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.HISTORYSCHEMA,
});

class BidRouter {
  constructor(app, db) {
    dbHouse = new pgsql({
      host: process.env.DBIP,
      port: process.env.DBPORT,
      user: process.env.DBUSER,
      password: process.env.DBPASS,
      database: process.env.HISTORYSCHEMA,
    });
    this.getBids(app, db);
    this.submitHistoricalBid(app, db);
    this.getBidStatuses(app, db);
    this.getAllShipMethods(app, db);
    this.removeThisProductFromBid(app, db);
    this.addProductToCurrentBid(app, db);
    this.submitNewBidDetails(app, db);
    this.submitNewBidUnits(app, db);
    this.submitChangesToBid(app, db);
    this.getHistoricalPricesForSKU(app, db);
    this.newPriceForAllBidRows(app, db);
    this.newPriceForSKUFamily(app, db);
    this.saveBidRowUpdates(app, db);
    this.getSKUsOnly(app, db);
    this.submitNewCustomer(app, db);
    this.submitUnitsToExistingContract(app, db);
    this.submitHistoricalBidUnits(app, db);
    this.submitBidAsContract(app, db);
    this.submitBidAsContractRows(app, db);
    this.createNewProductEntry(app, db);
    this.removeLostBid(app, db);
    this.moveBidRowsToRenHouse(app, db);
    this.getActiveBidsWon(app, db);
    this.getSelectedBidRows(app, db);
    this.getSelectedBidRowsGreen(app, db);
    this.getSelectedBidRowsYellow(app, db);
    this.getSelectedBidRowsOrange(app, db);
    this.getSelectedBidRowsRed(app, db);
    this.setBidLost(app,db);
    this.addRowToContract(app,db);
    this.addHistoricalLostBidIfNotExists(app,db);
    this.addHistoricalLostBidRow(app,db);
    this.getAllCorporateEntities(app,db);
    this.getAgingValueForCustomer(app,db);
    this.saveWonBidAgingValue(app,db);
  }

  saveWonBidAgingValue(app,db){
    app.post("/saveWonBidAgingValue", (req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let agingValue = ""
                if (req.body.agingValue){
                  agingValue = req.body.agingValue
                }

                let bidID = -1
                if (req.body.bidID){
                  bidID = req.body.bidID
                }

                let query = `UPDATE customers.bids_and_contracts SET aging_value = ` + (agingValue===``?`NULL`:agingValue) + ` WHERE contract_id = ` + SqlString.escape(bidID)
      
                db.query(query, (err,data1) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occurred while updating the aging value for the won bid - " + err,
                    })
                  } else {
                    res.json({
                      success: true,
                    })
                  }
                })
              }
            }
          }
        );
      }
    })
  }

  getAgingValueForCustomer(app,db){
    app.post("/getAgingValueForCustomer", (req,res) => {
      
      let customerName = req.body.customerName?req.body.customerName:""

      let query = `SELECT aging_value FROM customers.customers WHERE UPPER(customer_name) = UPPER('`+customerName+`')`
      
      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while pulling the aging value for " + customerName + " - " + err,
          })
        } else {
          res.json({
            success: true,
            agingValue: data.rows[0].agingValue?data.rows[0].agingValue:"",
          })
        }
      })
    })
  }

  getAllCorporateEntities(app,db){
    app.get("/getAllCorporateEntities", (req,res) => {
      let query = `SELECT json_agg(ces) AS "corporateEntities" FROM (SELECT corporate_entity_id AS id, corporate_entity_name AS name 
      FROM organization.corporate_entities) ces`

      db.query(query, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying all corporate entities - " + err,
          })
        } else {
          res.json({
            success: true,
            corporateEntities: data.rows[0].corporateEntities,
          })
        }
      })
    })
  }

  addHistoricalLostBidRow(app,db){
    app.post("/addHistoricalLostBidRow", (req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let row = {}
                if (req.body.row){
                  row = req.body.row
                }

                let winner = ""
                if (req.body.winner){
                  winner = req.body.winner
                }

                let winningPrice = ""
                if (req.body.winningPrice){
                  winningPrice = req.body.winningPrice
                }

                let ActionTracker = new Atrack();

                try {
                  ActionTracker.addHistoricalLostBidRow(
                    row, winner, winningPrice
                  );
                  res.json({
                    success: true,
                  })
                }
                catch {
                  res.json({
                    success:false,
                    msg: "An error occurred while attempting to submit a historical record of this lost bid",
                  })
                }
              }
            }
          }
        );
      }
    })
  }

  addHistoricalLostBidIfNotExists(app,db){
    app.post("/addHistoricalLostBidIfNotExists", (req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let bid = {}
                if (req.body.bid){
                  bid = req.body.bid
                }

                let row = {}
                if (req.body.row){
                  row = req.body.row
                }

                let winner = ""
                if (req.body.winner){
                  winner = req.body.winner
                }

                let winningPrice = ""
                if (req.body.winningPrice){
                  winningPrice = req.body.winningPrice
                }

                let ActionTracker = new Atrack();

                try {
                  ActionTracker.addHistoricalLostBidIfNotExists(
                    bid, winner, winningPrice, row
                  );
                  res.json({
                    success: true,
                  })
                }
                catch {
                  res.json({
                    success:false,
                    msg: "An error occurred while attempting to submit a historical record of this lost bid",
                  })
                }
              }
            }
          }
        );
      }
    })
  }

  addRowToContract(app,db){
    app.post("/addRowToContract", (req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let id = -1
                if (!isNaN(req.body.id)) {
                  id = req.body.id
                }
      
                let existingContractName = "";
                if (req.body.existingContractName) {
                  existingContractName = req.body.existingContractName;
                }
          
                let query = `UPDATE customers.prices SET status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'SLA Active'), 
                contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name ILIKE '%`+existingContractName+`%' LIMIT 1) WHERE pricing_id = `+SqlString.escape(id)

          
                db.query(query, (err, data) => {
                  if (data && data.rowCount > 0) {
                    let ActionTracker = new Atrack();
    
                    let actionID = ActionTracker.trackAction(
                      "Add New Bid Row to Existing SLA",
                      query,
                      "customers.prices",
                      req.session.employeeID,
                      req.session.permissions
                    );

                    res.json({
                      success: true,
                    });
                  } 
                  else if (err) {
                    res.json({
                      success: false,
                      msg: "An error occured while updating the new bid row to the selected existing contract:\n\n" + err,
                    });
                  }
                })
              }
            }
          }
        );
      }
    })
  }

  setBidLost(app,db){
    app.post("/setBidLost", (req,res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {

                let row = {}
                if (req.body.row) {
                  row = req.body.row
                }
          
                let query = `UPDATE customers.prices SET status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Lost') WHERE pricing_id = `+SqlString.escape(row.id)

                console.log(query)
          
                db.query(query, (err1, data1) => {
                  if (data1 && data1.rowCount > 0) {
                    let ActionTracker = new Atrack();
    
                    let actionID = ActionTracker.trackAction(
                      "Set Bid Row to Lost",
                      query,
                      "customers.prices",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    })
                  } 
                  else if (err1) {
                    res.json({
                      success: false,
                      msg: "An error occured while updating bid row total:\n\n" + err1,
                    });
                  }
                })
              }
            }
          }
        );
      }
    })
  }

  getSelectedBidRows(app, db) {
    app.post("/getSelectedBidRows", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      
      let contractName = "";
      if (req.body.contractName) {
        contractName = req.body.contractName;
      }

      let query = `SELECT (SELECT COUNT(*) FROM customers.prices price
      WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 
      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'New Bid') 
      ) AS total, json_agg(bR) as "bidRows" FROM (SELECT pricing_id AS id, sku AS sku, clei7 AS clei7, price as price, tat as tat, is_calendar_days, route_id, 

      (SELECT row_to_json(cnt) AS "contract" FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts WHERE contract_id = price.contract_id) cnt),

    (SELECT json_agg(aR) FROM (SELECT 
    (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) as sku FROM customers.alternative_replacements WHERE contract_id=price.contract_id AND 
    revision_id = price.product_revision_id) aR) as alternatives, 

    (SELECT row_to_json(jT) as "jobType" FROM (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id = price.job_type_id) jT), 
    (SELECT row_to_json(lT) as location FROM (SELECT location_name as name, location_id as id, shipping_address_id as "shipAddressID" FROM organization.locations WHERE location_id = (SELECT default_location_id FROM customers.bids_and_contracts WHERE contract_id = price.contract_id)) lT),
     (SELECT row_to_json(sT) as "statusType" FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = price.status_id) sT),
     (SELECT row_to_json(cT) as "currencyType" FROM (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id = price.currency_type_id) cT),
     (SELECT row_to_json(iT) as "unitRequirements" FROM (SELECT required_inventory_level as "riLevel", restock_level as "rsLevel" FROM customers.contractual_unit_requirements WHERE contract_id = price.contract_id 
     AND revision_id=price.product_revision_id) iT),
     (SELECT row_to_json(pRArray) as "productRevision" FROM
       (SELECT revision_id as "revID", hardware_revision as "hardwareRevision", software_revision as "softwareRevision", 
        (SELECT row_to_json(pR) as "productRevisionDetails" FROM
         (SELECT product_id as id, stock_keeping_unit as sku, clei7 as clei,
      (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  
          (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  
            FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = products.product_id) enabledLocs) as enabled, 
     (SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = products.platform_id) platform) as platform 
      FROM products_and_inventory.products
           WHERE product_id = proRev.product_id) pR)
           FROM products_and_inventory.product_revisions proRev
           WHERE revision_id = price.product_revision_id) pRArray) 
           FROM customers.prices price 
           WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 
           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'New Bid') ) bR`
           console.log(query)
     db.query(query, (err, data) => {
      if (data && data.rowCount > 0) {
        res.json({
          success: true,
          bidRows: data.rows[0].bidRows,
          total: data.rows[0].total,
        });
      } 
      else if (err) {
        res.json({
          success: false,
          msg: "An error occured while querying bid rows:\n\n" + err,
        });
      }
     })
    })
  }

  getSelectedBidRowsRed(app, db) {
    app.post("/getSelectedBidRowsRed", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      
      let contractName = "";
      if (req.body.contractName) {
        contractName = req.body.contractName;
      }

      let query = `SELECT (SELECT COUNT(*) FROM customers.prices price
      WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 
      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
      AND ( ((sku IS NULL OR sku = '') AND product_revision_id IS NULL) OR job_type_id IS NULL OR price IS NULL OR price = '') 
      ) AS total, json_agg(bR) as "bidRows" FROM (SELECT pricing_id AS id, sku AS sku, clei7 AS clei7, price as price, tat as tat, is_calendar_days, route_id, 'red' AS "rowColor", 

      (SELECT row_to_json(cnt) AS "contract" FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts WHERE contract_id = price.contract_id) cnt),

    (SELECT json_agg(aR) FROM (SELECT 
    (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) as sku FROM customers.alternative_replacements WHERE contract_id=price.contract_id AND product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) aR) as alternatives, 

    (SELECT row_to_json(jT) as "jobType" FROM (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id = price.job_type_id) jT), 
    (SELECT row_to_json(lT) as location FROM (SELECT location_name as name, location_id as id, shipping_address_id as "shipAddressID" FROM organization.locations WHERE location_id = (SELECT default_location_id FROM customers.bids_and_contracts WHERE contract_id = price.contract_id)) lT),
     (SELECT row_to_json(sT) as "statusType" FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = price.status_id) sT),
     (SELECT row_to_json(cT) as "currencyType" FROM (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id = price.currency_type_id) cT),
     (SELECT row_to_json(iT) as "unitRequirements" FROM (SELECT required_inventory_level as "riLevel", restock_level as "rsLevel" FROM customers.contractual_unit_requirements WHERE contract_id = price.contract_id 
     AND product_id=(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=price.product_revision_id)) iT),
     (SELECT row_to_json(pRArray) as "productRevision" FROM
       (SELECT revision_id as "revID", hardware_revision as "hardwareRevision", software_revision as "softwareRevision", 
        (SELECT row_to_json(pR) as "productRevisionDetails" FROM
         (SELECT product_id as id, stock_keeping_unit as sku, clei7 as clei,
      (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  
          (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  
            FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = products.product_id) enabledLocs) as enabled, 
     (SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = products.platform_id) platform) as platform 
      FROM products_and_inventory.products
           WHERE product_id = proRev.product_id) pR)
           FROM products_and_inventory.product_revisions proRev
           WHERE revision_id = price.product_revision_id) pRArray) 
           FROM customers.prices price 
           WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 
           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
           AND ( ((sku IS NULL OR sku = '') AND product_revision_id IS NULL) OR job_type_id IS NULL OR price IS NULL OR price = '') ) bR`
     db.query(query, (err, data) => {
      if (data && data.rowCount > 0) {
        res.json({
          success: true,
          bidRows: data.rows[0].bidRows,
          total: data.rows[0].total,
        });
      } 
      else if (err) {
        res.json({
          success: false,
          msg: "An error occured while querying bid rows:\n\n" + err,
        });
      }
     })
    })
  }

  getSelectedBidRowsOrange(app, db) {
    app.post("/getSelectedBidRowsOrange", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      
      let contractName = "";
      if (req.body.contractName) {
        contractName = req.body.contractName;
      }

      let existingContractName = "";
      if (req.body.existingContractName) {
        existingContractName = req.body.existingContractName;
      }

      let query = `SELECT (SELECT COUNT(*) FROM customers.prices price
      WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 

      AND (SELECT COUNT(*) FROM customers.prices WHERE job_type_id = price.job_type_id AND product_revision_id = price.product_revision_id 
      AND contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+existingContractName+`' LIMIT 1) 
      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'SLA Active') ) > 0

      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
      AND product_revision_id IS NOT NULL AND job_type_id IS NOT NULL AND price IS NOT NULL AND price != '' 
      ) AS total, json_agg(bR) as "bidRows" FROM (SELECT pricing_id AS id, sku AS sku, clei7 AS clei7, price as price, tat as tat, is_calendar_days, route_id, 'orange' AS "rowColor", 

      (SELECT row_to_json(cnt) AS "contract" FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts WHERE contract_id = price.contract_id) cnt),

    (SELECT json_agg(aR) FROM (SELECT 
    (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) as sku FROM customers.alternative_replacements WHERE contract_id=price.contract_id AND product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) aR) as alternatives, 
    (SELECT row_to_json(jT) as "jobType" FROM (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id = price.job_type_id) jT), 
    (SELECT row_to_json(lT) as location FROM (SELECT location_name as name, location_id as id, shipping_address_id as "shipAddressID" FROM organization.locations WHERE location_id = (SELECT default_location_id FROM customers.bids_and_contracts WHERE contract_id = price.contract_id)) lT),
     (SELECT row_to_json(sT) as "statusType" FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = price.status_id) sT),
     (SELECT row_to_json(cT) as "currencyType" FROM (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id = price.currency_type_id) cT),
     (SELECT row_to_json(iT) as "unitRequirements" FROM (SELECT required_inventory_level as "riLevel", restock_level as "rsLevel" FROM customers.contractual_unit_requirements WHERE contract_id = price.contract_id 
     AND product_id=(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=price.product_revision_id)) iT),
     (SELECT row_to_json(pRArray) as "productRevision" FROM
       (SELECT revision_id as "revID", hardware_revision as "hardwareRevision", software_revision as "softwareRevision", 
        (SELECT row_to_json(pR) as "productRevisionDetails" FROM
         (SELECT product_id as id, stock_keeping_unit as sku, clei7 as clei,
      (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  
          (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  
            FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = products.product_id) enabledLocs) as enabled, 
     (SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = products.platform_id) platform) as platform 
      FROM products_and_inventory.products
           WHERE product_id = proRev.product_id) pR)
           FROM products_and_inventory.product_revisions proRev
           WHERE revision_id = price.product_revision_id) pRArray) 
           FROM customers.prices price 
           WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 

           AND (SELECT COUNT(*) FROM customers.prices WHERE job_type_id = price.job_type_id AND product_revision_id = price.product_revision_id 
           AND contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+existingContractName+`' LIMIT 1) 
           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'SLA Active') ) > 0

           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
           AND product_revision_id IS NOT NULL AND job_type_id IS NOT NULL AND price IS NOT NULL AND price != '') bR`
     db.query(query, (err, data) => {
      if (data && data.rowCount > 0) {
        res.json({
          success: true,
          bidRows: data.rows[0].bidRows,
          total: data.rows[0].total,
        });
      } 
      else if (err) {
        res.json({
          success: false,
          msg: "An error occured while querying bid rows:\n\n" + err,
        });
      }
     })
    })
  }

  getSelectedBidRowsYellow(app, db) {
    app.post("/getSelectedBidRowsYellow", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      
      let contractName = "";
      if (req.body.contractName) {
        contractName = req.body.contractName;
      }

      let query = `SELECT (SELECT COUNT(*) FROM customers.prices price
      WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1)
      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
      AND product_revision_id IS NULL AND sku != '' AND sku IS NOT NULL AND job_type_id IS NOT NULL AND price IS NOT NULL AND price != '' 
      ) AS total, json_agg(bR) as "bidRows" FROM (SELECT pricing_id AS id, sku AS sku, clei7 AS clei7, price as price, tat as tat, is_calendar_days, route_id, 'yellow' AS "rowColor",  

      (SELECT row_to_json(cnt) AS "contract" FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts WHERE contract_id = price.contract_id) cnt),

    (SELECT json_agg(aR) FROM (SELECT 
    (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) as sku FROM customers.alternative_replacements WHERE contract_id=price.contract_id AND product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) aR) as alternatives, 
    (SELECT row_to_json(jT) as "jobType" FROM (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id = price.job_type_id) jT), 
    (SELECT row_to_json(lT) as location FROM (SELECT location_name as name, location_id as id, shipping_address_id as "shipAddressID" FROM organization.locations WHERE location_id = (SELECT default_location_id FROM customers.bids_and_contracts WHERE contract_id = price.contract_id)) lT),
     (SELECT row_to_json(sT) as "statusType" FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = price.status_id) sT),
     (SELECT row_to_json(cT) as "currencyType" FROM (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id = price.currency_type_id) cT),
     (SELECT row_to_json(iT) as "unitRequirements" FROM (SELECT required_inventory_level as "riLevel", restock_level as "rsLevel" FROM customers.contractual_unit_requirements WHERE contract_id = price.contract_id 
     AND product_id=(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=price.product_revision_id)) iT),
     (SELECT row_to_json(pRArray) as "productRevision" FROM
       (SELECT revision_id as "revID", hardware_revision as "hardwareRevision", software_revision as "softwareRevision", 
        (SELECT row_to_json(pR) as "productRevisionDetails" FROM
         (SELECT product_id as id, stock_keeping_unit as sku, clei7 as clei,
      (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  
          (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  
            FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = products.product_id) enabledLocs) as enabled, 
     (SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = products.platform_id) platform) as platform 
      FROM products_and_inventory.products
           WHERE product_id = proRev.product_id) pR)
           FROM products_and_inventory.product_revisions proRev
           WHERE revision_id = price.product_revision_id) pRArray) 
           FROM customers.prices price
           WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1)
           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
           AND product_revision_id IS NULL AND sku != '' AND sku IS NOT NULL AND job_type_id IS NOT NULL AND price IS NOT NULL AND price != '') bR`
     db.query(query, (err, data) => {
      if (data && data.rowCount > 0) {
        res.json({
          success: true,
          bidRows: data.rows[0].bidRows,
          total: data.rows[0].total,
        });
      } 
      else if (err) {
        res.json({
          success: false,
          msg: "An error occured while querying bid rows:\n\n" + err,
        });
      }
     })
    })
  }

  getSelectedBidRowsGreen(app, db) {
    app.post("/getSelectedBidRowsGreen", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      
      let contractName = "";
      if (req.body.contractName) {
        contractName = req.body.contractName;
      }

      let existingContractName = "";
      if (req.body.existingContractName) {
        existingContractName = req.body.existingContractName;
      }

      let query = `SELECT (SELECT COUNT(*) FROM customers.prices price
      WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 

      AND (SELECT COUNT(*) FROM customers.prices WHERE job_type_id = price.job_type_id AND product_revision_id = price.product_revision_id 
      AND contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+existingContractName+`' LIMIT 1) 
      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'SLA Active') ) = 0

      AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
      AND product_revision_id IS NOT NULL AND job_type_id IS NOT NULL AND price IS NOT NULL AND price != ''
      ) AS total, json_agg(bR) as "bidRows" FROM (SELECT pricing_id AS id, price as price, sku AS sku, clei7 AS clei7, tat as tat, is_calendar_days, route_id, 'green' AS "rowColor",  

      (SELECT row_to_json(cnt) AS "contract" FROM (SELECT contract_id AS id, contract_name AS name FROM customers.bids_and_contracts WHERE contract_id = price.contract_id) cnt),

    (SELECT json_agg(aR) FROM (SELECT 
    (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) as sku FROM customers.alternative_replacements WHERE contract_id=price.contract_id AND product_id = 
    (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id = price.product_revision_id)) aR) as alternatives, 
    (SELECT row_to_json(jT) as "jobType" FROM (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id = price.job_type_id) jT), 
    (SELECT row_to_json(lT) as location FROM (SELECT location_name as name, location_id as id, shipping_address_id as "shipAddressID" FROM organization.locations WHERE location_id = (SELECT default_location_id FROM customers.bids_and_contracts WHERE contract_id = price.contract_id)) lT),
     (SELECT row_to_json(sT) as "statusType" FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = price.status_id) sT),
     (SELECT row_to_json(cT) as "currencyType" FROM (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id = price.currency_type_id) cT),
     (SELECT row_to_json(iT) as "unitRequirements" FROM (SELECT required_inventory_level as "riLevel", restock_level as "rsLevel" FROM customers.contractual_unit_requirements WHERE contract_id = price.contract_id 
     AND product_id=(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=price.product_revision_id)) iT),
     (SELECT row_to_json(pRArray) as "productRevision" FROM
       (SELECT revision_id as "revID", hardware_revision as "hardwareRevision", software_revision as "softwareRevision", 
        (SELECT row_to_json(pR) as "productRevisionDetails" FROM
         (SELECT product_id as id, stock_keeping_unit as sku, clei7 as clei,
      (SELECT json_agg(enabledLocs) as enabled FROM (SELECT location_id, product_id,  
          (select row_to_json(en) from (SELECT enablement_status_id as id, status_description as status FROM products_and_inventory.enablement_statuses where enablement_statuses.enablement_status_id = enabled_status_location.enablement_status_id) en) as enabled_status  
            FROM products_and_inventory.enabled_status_location where enabled_status_location.product_id = products.product_id) enabledLocs) as enabled, 
     (SELECT row_to_json(platform) FROM (SELECT platform_id as id, platform_description as name FROM products_and_inventory.platforms WHERE platform_id = products.platform_id) platform) as platform 
      FROM products_and_inventory.products
           WHERE product_id = proRev.product_id) pR)
           FROM products_and_inventory.product_revisions proRev
           WHERE revision_id = price.product_revision_id) pRArray) 
           FROM customers.prices price
           WHERE contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+contractName+`' LIMIT 1) 

           AND (SELECT COUNT(*) FROM customers.prices WHERE job_type_id = price.job_type_id AND product_revision_id = price.product_revision_id 
           AND contract_id = (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+existingContractName+`' LIMIT 1) 
           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'SLA Active') ) = 0

           AND status_id = (SELECT status_id FROM customers.contract_status WHERE status_name = 'Bid Accepted') 
           AND product_revision_id IS NOT NULL AND job_type_id IS NOT NULL AND price IS NOT NULL AND price != '') bR`
     db.query(query, (err, data) => {
      if (data && data.rowCount > 0) {
        res.json({
          success: true,
          bidRows: data.rows[0].bidRows,
          total: data.rows[0].total,
        });
      } 
      else if (err) {
        res.json({
          success: false,
          msg: "An error occured while querying bid rows:\n\n" + err,
        });
      }
     })
    })
  }

  getActiveBidsWon(app, db) {
    app.post("/getActiveBidsWon", (req,res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let customerFilter = "";
      if (req.body.customerFilter) {
        customerFilter = req.body.customerFilter;
      }

      let userFilter = "";
      if (req.body.userFilter) {
        userFilter = req.body.userFilter;
      }

      let query = `SELECT (
      SELECT COUNT(*) FROM customers.bids_and_contracts WHERE (SELECT COUNT(*) FROM customers.prices WHERE status_id = 8 AND contract_id = bids_and_contracts.contract_id) > 0 `+
      (userFilter === "" ? `` : ` AND primary_contact_id= (SELECT employee_id FROM organization.employees WHERE UPPER('`+userFilter+`') = UPPER(CONCAT(first_name, ' ', last_name)) LIMIT 1)`)+
      (customerFilter === "" ? `` : ` AND customer_id= (SELECT customer_id FROM customers.customers WHERE UPPER('`+customerFilter+`') = UPPER(customer_name) LIMIT 1)`)+
      `) as total, json_agg(all_contracts) as contract_list 
        from 
      (SELECT contract_id as id, 
       contract_name as name, price, is_calendar_days as "TATtype", includes_holidays as "TATextends", default_location_id, expiry_date, aging_value, 
      (SELECT row_to_json(C) FROM  
       (SELECT customer_id as id, customer_name as name,  
        (SELECT json_agg(t) as tax from  
          (SELECT tax_id as id, tax_number as number FROM 
      		   customers.customer_tax_id WHERE customer_id = cust.customer_id) t) FROM customers.customers cust WHERE customer_id = bids_and_contracts.customer_id) C ) as customer, 
      (SELECT row_to_json(jT) FROM 
      (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id= bids_and_contracts.job_type_id)
       jT ) as "jobType", 
      (SELECT row_to_json(cE) FROM 
      (SELECT corporate_entity_id as id, corporate_entity_name as name FROM organization.corporate_entities WHERE corporate_entity_id= bids_and_contracts.corporate_entity_id)
      cE ) as "corporateEntity", 
      (SELECT row_to_json(cT) FROM 
      (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id= bids_and_contracts.currency_type_id)
       cT ) as "currencyType", 
      (SELECT row_to_json(t) as tax from  
       (SELECT tax_id as id, tax_number as number FROM 
        customers.customer_tax_id WHERE customer_tax_id = bids_and_contracts.customer_tax_id) t), 
       default_turn_around_time as "TAT", 
       warranty_period as warranty, 
       (SELECT row_to_json(ship) from  
        (SELECT ship_method_id as id, concat(shipper_name, ', Priority: ',shipping_priority) as name  
         FROM sales.shipping_methods  
         JOIN sales.shippers  
         ON shipping_methods.shipper_id = shippers.shipper_id  
         where ship_method_id = bids_and_contracts.ship_method_id) ship) as shipmethod, 

        (SELECT row_to_json(ST) FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = bids_and_contracts.status_id) ST) as status,
      	 (SELECT row_to_json(contact) FROM 
      ( SELECT employee_id as id, concat(first_name, ' ' , last_name) as name from organization.employees
       WHERE bids_and_contracts.primary_contact_id = employee_id) contact) as contact 
       FROM customers.bids_and_contracts WHERE status_id = 8 AND (SELECT COUNT(*) FROM customers.prices WHERE status_id = 8 AND contract_id = bids_and_contracts.contract_id) > 0`;

      if (userFilter !== "") {
        query =
          query + ` AND primary_contact_id= (SELECT employee_id FROM organization.employees WHERE UPPER('`+userFilter+`') = UPPER(CONCAT(first_name, ' ', last_name)) LIMIT 1)`;
      }
      query =
        query +
        ` AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%` +
        customerFilter +
        `%')` +
        ` ORDER BY name DESC LIMIT ` +
        pageSize +
        ` OFFSET ` +
        pageSize * pageIndex +
        `) all_contracts`;

        console.log(query)
      db.query(query, (err, data) => {
        if (data && data.rowCount > 0) {
          res.json({
            success: true,
            bids: data.rows[0].contract_list,
            total: data.rows[0].total,
          });
        } 
        else if (err) {
          res.json({
            success: false,
            msg: "An error occured while querying bids:\n\n" + err,
          });
        }
      });
    })
  }

  moveBidRowsToRenHouse(app, db) {
    app.post("/moveBidRowsToRenHouse", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let bidID = req.body.bidID;
                let winner = req.body.winner;
                let rows = req.body.rows;
                let query = "";

                for (let i = 0; i < rows.length; i++) {
                  let element = rows[i];
                  query =
                    query +
                    "INSERT INTO customers.prices_history (winner, price, tat, status_id, currency_type_id, job_type_id, contract_id, action_id," +
                    "is_calendar_days, product_revision_id, includes_holidays) VALUES(" +
                    SqlString.escape(winner) +
                    ", " +
                    SqlString.escape(element.price) +
                    ", " +
                    SqlString.escape(element.tat ? element.tat : 21) +
                    ",(SELECT status_id FROM customers.contract_status WHERE status_name=" +
                    SqlString.escape(
                      element.statusType ? element.statusType.name : ""
                    ) +
                    "), (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                    SqlString.escape(element.currencyType.name) +
                    "), (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                    SqlString.escape(element.jobType.name) +
                    "), " +
                    SqlString.escape(bidID) +
                    ", (SELECT action_id FROM public.historical_actions WHERE affected_table_name='customers.prices_history' ORDER BY date_performed DESC LIMIT 1), TRUE, " +
                    SqlString.escape(element.productRevision.revID) +
                    ", TRUE); ";
                }
                let ActionTracker = new Atrack();

                let actionID = ActionTracker.trackAction(
                  "Moved Lost Bid Rows to historical prices table",
                  query,
                  "customers.prices_history",
                  req.session.employeeID,
                  req.session.permissions
                );

                query = "";

                for (let i = 0; i < rows.length; i++) {
                  let element = rows[i];
                  query =
                    query +
                    "INSERT INTO customers.prices_history (winner, price, tat, status_id, currency_type_id, job_type_id, contract_id, action_id," +
                    "is_calendar_days, product_revision_id, includes_holidays) VALUES(" +
                    SqlString.escape(winner) +
                    ", " +
                    SqlString.escape(element.price) +
                    ", " +
                    SqlString.escape(element.tat ? element.tat : 21) +
                    ",(SELECT status_id FROM customers.contract_status WHERE status_name=" +
                    SqlString.escape(
                      element.statusType ? element.statusType.name : ""
                    ) +
                    "), (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                    SqlString.escape(element.currencyType.name) +
                    "), (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                    SqlString.escape(element.jobType.name) +
                    "), " +
                    SqlString.escape(bidID) +
                    ", " +
                    SqlString.escape(actionID) +
                    ", TRUE, " +
                    SqlString.escape(element.productRevision.revID) +
                    ", TRUE); ";
                }

                let result = ActionTracker.InsertUpdateRenHouse(query);

                if (result.success === true) {
                  let deleteQuery = "";
                  for (let j = 0; j < rows.length; j++) {
                    let element = rows[j];
                    deleteQuery =
                      deleteQuery +
                      "DELETE FROM customers.prices WHERE contract_id = " +
                      SqlString.escape(bidID) +
                      " AND product_revision_id =" +
                      SqlString.escape(element.productRevision.revID) +
                      " AND job_type_id = (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                      SqlString.escape(element.jobType.name) +
                      "); ";
                  }
                  db.query(deleteQuery, (err3, data3) => {
                    if (err3) {
                      res.json({
                        success: false,
                        msg:
                          "An error occured while deleting this price from active bid prices table:\n\n" +
                          err3,
                      });
                    } else {
                      let ActionTracker = new Atrack();
                      ActionTracker.trackAction(
                        "Deleted Prices in Active Bid From Rentrack Prices Table",
                        deleteQuery,
                        "customers.prices",
                        req.session.employeeID,
                        req.session.permissions
                      );
                      res.json({
                        success: true,
                      });
                    }
                  });
                } else {
                  res.json({
                    success: false,
                    msg: result.error,
                  });
                }
              }
            }
          }
        );
      }
    });
  }

  createNewProductEntry(app, db) {
    app.post("/createNewProductEntry", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let sku = req.body.sku;

                let insertNewSKUQuery =
                  "INSERT INTO products_and_inventory.products (description, upc_code, stock_keeping_unit, line_of_business_id, product_type_id, platform_id, clei7) VALUES (" +
                  SqlString.escape(sku) +
                  ", '', " +
                  SqlString.escape(sku) +
                  ", 1, 1, 1, 'Unspecified') RETURNING product_id";

                db.query(insertNewSKUQuery, (err, data) => {
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while creating new product entry:\n\n" +
                        err,
                    });
                  } else if (data.rowCount > 0) {
                    let ActionTracker = new Atrack();
                    ActionTracker.trackAction(
                      "Submited New SKU With Default Required Fields",
                      insertNewSKUQuery,
                      "products_and_inventory.products",
                      req.session.employeeID,
                      req.session.permissions
                    );

                    let newProductID = data.rows[0].product_id;

                    let insertNewRevisionQuery =
                      "INSERT INTO products_and_inventory.product_revisions (product_id, hardware_revision, software_revision) VALUES (" +
                      SqlString.escape(newProductID) +
                      ", 'Unspecified', 'Unspecified')";
                    db.query(insertNewRevisionQuery, (err1, data1) => {
                      if (err1) {
                        res.json({
                          success: false,
                          msg:
                            "An error occured while creating new default product revision entry:\n\n" +
                            err1,
                        });
                      } else {
                        let ActionTracker = new Atrack();
                        ActionTracker.trackAction(
                          "Submited product revisions for New SKU With Default Required Fields",
                          insertNewSKUQuery,
                          "products_and_inventory.product_revisions",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        res.json({
                          success: true,
                        });
                      }
                    });
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  submitBidAsContractRows(app, db) {
    app.post("/submitBidAsContractRows", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let priceRowID = req.body.priceRowID;

                let wonBidRowQueryRentrack =
                "UPDATE customers.prices SET status_id=9 WHERE pricing_id= "+priceRowID.toString()+" RETURNING pricing_id";
                
                db.query(wonBidRowQueryRentrack, (err1, data) => {
                  if (err1) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while updating the bid row status as part of the new contract:\n\n" +
                        err1,
                    });
                  } else {
                    let ActionTracker = new Atrack();
                    ActionTracker.trackAction(
                      "Set Price status as Bid Won",
                      wonBidRowQueryRentrack,
                      "customers.prices",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  submitBidAsContract(app, db) {
    app.post("/submitBidAsContract", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let bidID = req.body.bidID;
                let endDate = req.body.endDate;
                let endDateString = endDate + " 00:00:00";

                let updateBidToContractQuery =
                  "UPDATE customers.bids_and_contracts SET status_id=9, expiry_date=" +
                  SqlString.escape(endDateString) +
                  " WHERE contract_id = " +
                  SqlString.escape(bidID);
                db.query(updateBidToContractQuery, (err1, data) => {
                  if (err1) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while setting this bid as a new contract:\n\n" +
                        err1,
                    });
                  } else {
                    let ActionTracker = new Atrack();
                    ActionTracker.trackAction(
                      "Updated Bid as Contract",
                      updateBidToContractQuery,
                      "customers.bids_and_contracts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                    });
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  submitNewCustomer(app, db) {
    app.post("/submitNewCustomer", (req, res) => {
      let customerName = req.body.customerName;
      db.query(
        "INSERT INTO customers.customers (customer_name) VALUES (" +
          SqlString.escape(customerName) +
          ")",
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occured while submitting the new customer:\n\n" + err4,
            });
          } else {
            let ActionTracker = new Atrack();
            ActionTracker.trackAction(
              "Added New Customers",
              "INSERT INTO customers.customers (customer_name) VALUES (" +
                SqlString.escape(customerName) +
                ")",
              "customers.customers",
              req.session.employeeID,
              req.session.permissions
            );
            res.json({
              success: true,
            });
          }
        }
      );
    });
  }

  getSKUsOnly(app, db) {
    app.post("/getSKUsOnly", (req, res) => {
      let SKUFilter = "";
      if (req.body.SKUFilter) {
        SKUFilter = req.body.SKUFilter;
      }
      let query =
        "SELECT stock_keeping_unit as sku, clei7 AS clei, nsn AS nsn FROM products_and_inventory.products WHERE stock_keeping_unit ilike '%" +
        SKUFilter +
        "%'";
      db.query(query, (err, data) => {
        if (data && data.rowCount > 0) {
          res.json({
            success: true,
            skus: data.rows,
          });
        } else if (err) {
          res.json({
            success: false,
            msg:
              "An error occured while querying all SKUS in the database:\n\n" +
              err,
          });
        }
      });
    });
  }

  saveBidRowUpdates(app, db) {
    app.post("/saveBidRowUpdates", (req, res) => {
      let id = req.body.id;
      let tat = req.body.tat;
      let price = req.body.price;
      let status = req.body.status;
      let currencyType = req.body.currencyType;
      let hardwareRevision = req.body.hardwareRevision;
      let softwareRevision = req.body.softwareRevision;
      let jobType = req.body.jobType;
      let bidID = req.body.bidID;
      let revID = req.body.revID;
      let ottawaStatus = req.body.ottawaStatus.split(" - ")[1];
      let dallasStatus = req.body.dallasStatus.split(" - ")[1];
      let alternatives = req.body.alternatives;
      let requiredStockLevel;
      let restockLevel;

      if (parseInt(req.body.requiredStockLevel) === NaN) {
        requiredStockLevel = parseInt(req.body.requiredStockLevel);
      } else {
        requiredStockLevel = null;
      }

      if (parseInt(req.body.restockLevel) === NaN) {
        restockLevel = parseInt(req.body.restockLevel);
      } else {
        restockLevel = null;
      }

      let updateQuery =
        "UPDATE customers.prices SET price=" +
        SqlString.escape(price) +
        ", tat=" +
        SqlString.escape(tat) +
        ", status_id=" +
        "(SELECT status_id FROM customers.contract_status WHERE status_name=" +
        SqlString.escape(status) +
        "), currency_type_id=" +
        "(SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
        SqlString.escape(currencyType) +
        "), job_type_id=" +
        "(SELECT job_type_id FROM customers.job_types WHERE job_type=" +
        SqlString.escape(jobType) +
        ") WHERE pricing_id = " + SqlString.escape(id);

      db.query(updateQuery, (err, data) => {
        if (data && data.rowCount > 0) {
          let updateQuery2 =
            "UPDATE products_and_inventory.product_revisions SET" +
            " hardware_revision=" +
            SqlString.escape(hardwareRevision) +
            "," +
            " software_revision=" +
            SqlString.escape(softwareRevision) +
            " WHERE revision_id=" +
            SqlString.escape(revID);

          db.query(updateQuery2, (err2, data2) => {
            if (data2 && data2.rowCount > 0) {
              let updateQuery3 =
                "UPDATE products_and_inventory.enabled_status_location SET enablement_status_id=" +
                "(SELECT enablement_status_id FROM products_and_inventory.enablement_statuses WHERE status_description = " +
                SqlString.escape(ottawaStatus) +
                ") WHERE product_id =" +
                "(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=" +
                SqlString.escape(revID) +
                ") AND location_id = 2";
              db.query(updateQuery3, (err3, data3) => {
                if (err3) {
                  res.json({
                    success: false,
                    msg:
                      "An error occured while updating this bid row:\n\n" +
                      err3,
                  });
                } else {
                  let updateQuery4 =
                    "UPDATE products_and_inventory.enabled_status_location SET enablement_status_id=" +
                    "(SELECT enablement_status_id FROM products_and_inventory.enablement_statuses WHERE status_description = " +
                    SqlString.escape(dallasStatus) +
                    ") WHERE product_id =" +
                    "(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=" +
                    SqlString.escape(revID) +
                    ") AND location_id = 1";
                  db.query(updateQuery4, (err4, data4) => {
                    if (err4) {
                      res.json({
                        success: false,
                        msg:
                          "An error occured while updating this bid row:\n\n" +
                          err4,
                      });
                    } else {
                      let updateQuery5 =
                        "DELETE FROM customers.alternative_replacements WHERE contract_id=" +
                        SqlString.escape(bidID) +
                        " AND product_id=(SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=" +
                        SqlString.escape(revID) +
                        "); ";
                      let alternativesString = "";
                      for (let i = 0; i < alternatives.length; i++) {
                        alternativesString =
                          alternativesString +
                          "INSERT INTO customers.alternative_replacements VALUES((SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=" +
                          SqlString.escape(revID) +
                          "), " +
                          SqlString.escape(bidID) +
                          ", (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                          SqlString.escape(alternatives[i]) +
                          ")); ";
                      }
                      updateQuery5 = updateQuery5 + alternativesString;
                      db.query(updateQuery5, (err5, data5) => {
                        if (err5) {
                          res.json({
                            success: false,
                            msg:
                              "An error occured while updating the alternative replacements for this bid row:\n\n" +
                              err4,
                          });
                        } else {
                          let updateUnitRequirementsQuery =
                            "UPDATE customers.contractual_unit_requirements SET required_inventory_level = " +
                            SqlString.escape(requiredStockLevel) +
                            ", restock_level=" +
                            SqlString.escape(restockLevel) +
                            " WHERE contract_id = " +
                            SqlString.escape(bidID) +
                            " AND product_id = (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=" +
                            SqlString.escape(revID) +
                            ")";

                          db.query(
                            updateUnitRequirementsQuery,
                            (err6, data6) => {
                              if (err6) {
                                res.json({
                                  success: false,
                                  msg:
                                    "An error occured while updating the unit requirements for this bid row:\n\n" +
                                    err6,
                                });
                              } else {
                                let ActionTracker = new Atrack();
                                let actionID = ActionTracker.trackAction(
                                  "Submited Active Bid Row Updates",
                                  updateQuery,
                                  "customers.prices",
                                  req.session.employeeID,
                                  req.session.permissions
                                );
                                db.query(
                                  "SELECT * FROM customers.prices WHERE contract_id=" +
                                    SqlString.escape(bidID) +
                                    " AND product_revision_id=" +
                                    SqlString.escape(revID) +
                                    " AND job_type_id=" +
                                    "(SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                                    SqlString.escape(jobType) +
                                    ")",
                                  (err7, data7) => {
                                    if (err7) {
                                    } else {
                                      if (
                                        data7.rows[0].price !== price ||
                                        data7.rows[0].tat !== tat
                                      ) {
                                        let ActionTracker = new Atrack();
                                        ActionTracker.InsertUpdateRenHouse(
                                          "INSERT INTO customers.prices_history VALUES (" +
                                            SqlString.escape(
                                              data7.rows[0].contract_id
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].product_revision_id
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].job_type_id
                                            ) +
                                            "," +
                                            SqlString.escape(actionID) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].tat
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].is_calendar_days
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].includes_holidays
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].route_id
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].pricing_id
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].currency_type_id
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].price
                                            ) +
                                            "," +
                                            SqlString.escape(
                                              data7.rows[0].status_id
                                            ) +
                                            "," +
                                            data7.rows[0].winner
                                            ? SqlString.escape(
                                                data7.rows[0].winner
                                              )
                                            : "NULL" + ")"
                                        );
                                      }
                                    }
                                  }
                                );

                                ActionTracker.trackAction(
                                  "Submited Active Bid Row Updates to Product Revisions Table",
                                  updateQuery2,
                                  "products_and_inventory.product_revisions",
                                  req.session.employeeID,
                                  req.session.permissions
                                );

                                ActionTracker.trackAction(
                                  "Submited Active Bid Row Update to Ottawa Enablement Status",
                                  updateQuery3,
                                  "products_and_inventory.enabled_status_location",
                                  req.session.employeeID,
                                  req.session.permissions
                                );

                                ActionTracker.trackAction(
                                  "Submited Active Bid Row Update to Dallas Enablement Status",
                                  updateQuery4,
                                  "products_and_inventory.enabled_status_location",
                                  req.session.employeeID,
                                  req.session.permissions
                                );

                                ActionTracker.trackAction(
                                  "Submited Currently Selected Alternatives for Bid Row",
                                  updateQuery5,
                                  "customers.alternative_replacements",
                                  req.session.employeeID,
                                  req.session.permissions
                                );

                                ActionTracker.trackAction(
                                  "Updated Unit Requirements for Bid Row",
                                  updateUnitRequirementsQuery,
                                  "customers.contractual_unit_requirements",
                                  req.session.employeeID,
                                  req.session.permissions
                                );
                                res.json({
                                  success: true,
                                });
                              }
                            }
                          );
                        }
                      });
                    }
                  });
                }
              });
            } else if (err2) {
              res.json({
                success: false,
                msg: "An error occured while updating this bid row:\n\n" + err,
              });
            }
          });
        } else if (err) {
          res.json({
            success: false,
            msg: "An error occured while updating this bid row:\n\n" + err,
          });
        }
      });
    });
  }

  newPriceForSKUFamily(app, db) {
    app.post("/newPriceForSKUFamily", (req, res) => {
      let selectedPrice = req.body.selectedPrice;
      let sku = req.body.sku;
      let clei = req.body.clei;
      let nsn = req.body.nsn;

      let updateQuery2 = `"UPDATE customers.prices SET price=` +
      SqlString.escape(selectedPrice) +
      ` WHERE product_revision_id=(
      SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id=(
      SELECT product_id FROM products_and_inventory.products WHERE `
      +(sku===``?``:`stock_keeping_unit ILIKE '%` +SqlString.escape(sku) + `%' OR `)+
      +(clei===``?``:`clei7 ILIKE '%` +SqlString.escape(clei) + `%' OR `)+
      +(nsn===``?``:`nsn ILIKE '%` +SqlString.escape(nsn) + `%' OR `)+
      `))`;

      updateQuery2 = updateQuery2.substring(0,updateQuery2.length-3);

      db.query(updateQuery2, (err2, data2) => {
        let ActionTracker = new Atrack();
        if (data2 && data2.rowCount > 0) {
          ActionTracker.trackAction(
            "Updating Pricing for New Price For SKU Family",
            updateQuery2,
            "customers.prices",
            req.session.employeeID,
            req.session.permissions
          );

          res.json({
            success: true,
          });
        } else if (err2) {
          res.json({
            success: false,
            msg:
              "An error occured while updating the prices for this SKU family across all bids:\n\n" +
              err,
          });
        }
      });
    });
  }

  newPriceForAllBidRows(app, db) {
    app.post("/newPriceForAllBidRows", (req, res) => {
      let selectedPrice = req.body.selectedPrice;
      let bidID = req.body.bidID;

      let updateQuery =
        "UPDATE customers.bids_and_contracts SET price=" +
        SqlString.escape(selectedPrice) +
        " WHERE contract_id=" +
        SqlString.escape(bidID);

      db.query(updateQuery, (err, data) => {
        let ActionTracker = new Atrack();
        if (data && data.rowCount > 0) {
          ActionTracker.trackAction(
            "Updating Bid Pricing for New Price For All Bid Rows",
            updateQuery,
            "customers.bids_and_contracts",
            req.session.employeeID,
            req.session.permissions
          );

          let updateQuery2 =
            "UPDATE customers.prices SET price=" +
            SqlString.escape(selectedPrice) +
            " WHERE contract_id=" +
            SqlString.escape(bidID);

          db.query(updateQuery2, (err2, data2) => {
            let ActionTracker = new Atrack();
            if (data2 && data2.rowCount > 0) {
              ActionTracker.trackAction(
                "Updating Pricing for New Price For All Bid Rows",
                updateQuery2,
                "customers.prices",
                req.session.employeeID,
                req.session.permissions
              );
              res.json({
                success: true,
              });
            } else if (err2) {
              res.json({
                success: false,
                msg:
                  "An error occured while updating the bid row prices:\n\n" +
                  err2,
              });
            }
          });
        } else if (err) {
          res.json({
            success: false,
            msg:
              "An error occured while updating the bid price:\n\n" + err,
          });
        }
      });
    });
  }

  getHistoricalPricesForSKU(app, db) {
    app.post("/getHistoricalPricesForSKU", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let SKUFilter = "";
      if (req.body.SKUFilter) {
        SKUFilter = req.body.SKUFilter;
      }
      let CLEIFilter = "";
      if (req.body.CLEIFilter) {
        CLEIFilter = req.body.CLEIFilter;
      }
      let NSNFilter = "";
      if (req.body.NSNFilter) {
        NSNFilter = req.body.NSNFilter;
      }

      let customerFilter = "";
      if (req.body.customerFilter) {
        customerFilter = req.body.customerFilter;
      }

      let jobTypeFilter = "";
      if (req.body.jobTypeFilter) {
        jobTypeFilter = req.body.jobTypeFilter;
      }

      let query = `SELECT json_agg(skus) AS skus, (
      SELECT COUNT(*) FROM customers.prices_history WHERE 
      contract_id IN (SELECT contract_id FROM customers.bid_and_contract_history WHERE customer_id=(SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%`+customerFilter+`%')) AND 
      product_revision_id IN (SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id IN 
        (SELECT product_id FROM products_and_inventory.products WHERE `+
          (SKUFilter===""?``:`stock_keeping_unit ILIKE '%`+SKUFilter+`%' OR `)+
          (CLEIFilter===""?``:`clei7 ILIKE '%`+CLEIFilter+`%' OR `)+
          (NSNFilter===""?``:`nsn ILIKE '%`+NSNFilter+`%' OR `)

      query = query.substring(0, query.length-3) +
      ` )
      ) AND 
      job_type_id IN (SELECT job_type_id FROM customers.job_types WHERE job_type ILIKE '%`+jobTypeFilter+`%')
      ) as total
       FROM (SELECT price, 
      (SELECT row_to_json(jT) as "jobType" FROM (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id=prices_history.job_type_id) jT), 
      (SELECT customer_name FROM customers.customers WHERE customer_id=(SELECT customer_id FROM customers.bid_and_contract_history WHERE contract_id=prices_history.contract_id)) as customername, 
      (SELECT stock_keeping_unit FROM products_and_inventory.products WHERE product_id = (SELECT product_id from products_and_inventory.product_revisions WHERE revision_id=prices_history.product_revision_id)) as sku 
       FROM customers.prices_history WHERE 
      contract_id in (SELECT contract_id FROM customers.bid_and_contract_history WHERE customer_id=(SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%`+customerFilter+`%')) AND 
      product_revision_id IN (SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id IN 
        (SELECT product_id FROM products_and_inventory.products WHERE `+
          (SKUFilter===""?``:`stock_keeping_unit ILIKE '%`+SKUFilter+`%' OR `)+
          (CLEIFilter===""?``:`clei7 ILIKE '%`+CLEIFilter+`%' OR `)+
          (NSNFilter===""?``:`nsn ILIKE '%`+NSNFilter+`%' OR `)

      query = query.substring(0, query.length-3) +
      ` )
      ) AND 
      job_type_id IN (SELECT job_type_id FROM customers.job_types WHERE job_type ILIKE '%`+jobTypeFilter+`%') 
       LIMIT ` + pageSize + ` offset ` + pageSize*pageIndex + `) skus`

       console.log(query)

      dbHouse.query(query, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg:
              "An error occurred while querying historical SKU pricing: " + err,
          });
        } else {
          res.json({
            success: true,
            products: data.rows[0].skus,
            total: parseInt(data.rows[0].total),
          });
        }
      });
    });
  }

  getAllShipMethods(app, db) {
    app.get("/getAllShipMethods", (req, res) => {
      db.query(
        "SELECT json_agg(ship) as shipmethods from  " +
          "  (SELECT ship_method_id as id, concat(shipper_name, ', Priority: ',shipping_priority) as name  " +
          "   FROM sales.shipping_methods  " +
          "   JOIN sales.shippers  " +
          "   ON shipping_methods.shipper_id = shippers.shipper_id) ship",
        (err, data) => {
          if (data && data.rowCount > 0) {
            res.json({
              success: true,
              shipMethods: data.rows[0].shipmethods,
            });
          } else if (err) {
            res.json({
              success: false,
              msg: "An error occured while querying ship methods:\n\n" + err,
            });
          }
        }
      );
    });
  }

  getBidStatuses(app, db) {
    app.get("/getBidStatuses", (req, res) => {
      db.query(
        'SELECT json_agg(ST) as "bidStatuses" FROM (SELECT status_id as id, status_name as name FROM customers.contract_status) ST',
        (err, data) => {
          if (data && data.rowCount > 0) {
            res.json({
              success: true,
              bidStatuses: data.rows[0].bidStatuses,
            });
          } else if (err) {
            res.json({
              success: false,
              msg: "An error occured while querying bid statuses:\n\n" + err,
            });
          }
        }
      );
    });
  }

  submitUnitsToExistingContract(app, db) {
    app.post("/submitUnitsToExistingContract", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let contractID = req.body.contractID;
                let unitToAdd = req.body.unitToAdd;
                let requiredStockLevel;
                let restockLevel;

                if (parseInt(req.body.requiredStockLevel) === NaN) {
                  requiredStockLevel = parseInt(req.body.requiredStockLevel);
                } else {
                  requiredStockLevel = null;
                }

                if (parseInt(req.body.restockLevel) === NaN) {
                  restockLevel = parseInt(req.body.restockLevel);
                } else {
                  restockLevel = null;
                }

                let insertRevisionQuery =
                  "INSERT INTO products_and_inventory.product_revisions (product_id, hardware_revision, software_revision)" +
                  " VALUES ((SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                  SqlString.escape(unitToAdd.SKU) +
                  "), " +
                  SqlString.escape(unitToAdd["Hardware Revision"]) +
                  ", " +
                  SqlString.escape(unitToAdd["Software Revision"]) +
                  ") RETURNING revision_id";
                db.query(insertRevisionQuery, (err1, data1) => {
                  let ActionTracker = new Atrack();
                  if (err1) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while entering this new unit for an existing contract: " +
                        err1,
                    });
                  } else if (data1 && data1.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added a new unit for an existing contract",
                      insertRevisionQuery,
                      "products_and_inventory.product_revisions",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    let revID = data1.rows[0].revision_id;
                    let insertPriceQuery =
                      "INSERT INTO customers.prices (contract_id, product_revision_id, currency_type_id, job_type_id, price, tat, status_id"+
                      ((unitToAdd["Job Type"]==="SubCo" && unitToAdd["SubCo Vendor"] !== "")?", subco_vendor_id":"")+") VALUES " +
                      "(" +
                      SqlString.escape(contractID) +
                      ", " +
                      SqlString.escape(revID) +
                      ", (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name = " +
                      SqlString.escape(unitToAdd["Currency Type"]) +
                      "), (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                      SqlString.escape(unitToAdd["Job Type"]) +
                      "), " +
                      SqlString.escape(unitToAdd.Price) +
                      ", " +
                      SqlString.escape(unitToAdd.TAT) +
                      ", (SELECT status_id FROM customers.contract_status WHERE status_name = " +
                      SqlString.escape(unitToAdd.Status) +
                      ")"+
                      ((unitToAdd["Job Type"]==="SubCo" && unitToAdd["SubCo Vendor"] !== "")?", (SELECT vendor_id FROM purchasing.vendors WHERE vendor_name = '"+unitToAdd["SubCo Vendor"].toString()+"')":"")+")";
                    db.query(insertPriceQuery, (err2, data2) => {
                      let ActionTracker = new Atrack();
                      if (err2) {
                        res.json({
                          success: false,
                          msg:
                            "An error occured while entering this new unit price for this existing contract: " +
                            err2,
                        });
                      } else {
                        ActionTracker.trackAction(
                          "Added the new unit associated with the existing contract to the prices table",
                          insertPriceQuery,
                          "customers.prices",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        let replacementQuery = "";
                        unitToAdd["Alternate Replacement (SKU)"]
                          .split(", ")
                          .forEach((element) => {
                            replacementQuery =
                              replacementQuery +
                              "INSERT INTO customers.alternative_replacements VALUES ((SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                              SqlString.escape(unitToAdd.SKU) +
                              "), " +
                              SqlString.escape(contractID) +
                              ", (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                              SqlString.escape(element) +
                              ")); ";
                          });
                        db.query(replacementQuery, (err3, data3) => {
                          let ActionTracker = new Atrack();
                          if (err3) {
                            res.json({
                              success: false,
                              msg:
                                "An error occured while entering this new unit price for this existing contract: " +
                                err3,
                            });
                          } else {
                            ActionTracker.trackAction(
                              "Added the alternative replacements for the new unit associated with the existing contract to the prices table",
                              replacementQuery,
                              "customers.prices",
                              req.session.employeeID,
                              req.session.permissions
                            );

                            let unitRequirementsQuery =
                              "INSERT INTO customers.contractual_unit_requirements VALUES (" +
                              SqlString.escape(contractID) +
                              ", " +
                              "(SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                              SqlString.escape(unitToAdd.SKU) +
                              "), " +
                              SqlString.escape(requiredStockLevel) +
                              ", " +
                              SqlString.escape(restockLevel) +
                              ")";

                            db.query(unitRequirementsQuery, (err4, data4) => {
                              let ActionTracker = new Atrack();
                              if (err4) {
                                res.json({
                                  success: false,
                                  msg:
                                    "An error occured while entering these unit requirements (required stock level and restock level) for this existing contract: " +
                                    err4,
                                });
                              } else {
                                ActionTracker.trackAction(
                                  "Inserted unit requirements, if any for an existing contract row",
                                  unitRequirementsQuery,
                                  "customers.contractual_unit_requirements",
                                  req.session.employeeID,
                                  req.session.permissions
                                );
                                res.json({ success: true });
                              }
                            });
                          }
                        });
                      }
                    });
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  addProductToCurrentBid(app, db) {
    app.post("/addProductToCurrentBid", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let bidID = req.body.bidID;
                let product = req.body.product;
                let jobType = req.body.jobType;
                let price = req.body.price;

                let insertRevisionQuery =
                  "INSERT INTO customers.contractual_unit_requirements (contract_id, product_id) VALUES (" +
                  SqlString.escape(bidID) +
                  "," +
                  SqlString.escape(product.id) +
                  ");" +
                  " INSERT INTO products_and_inventory.product_revisions (product_id, hardware_revision, software_revision)" +
                  " VALUES (" +
                  SqlString.escape(product.id) +
                  ", 'Unspecified', 'Unspecified') RETURNING revision_id";
                db.query(insertRevisionQuery, (err, data) => {
                  let ActionTracker = new Atrack();
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while entering this new product revision for a bid: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added a new product revision for a bid",
                      insertRevisionQuery,
                      "products_and_inventory.product_revisions",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    let revID = data.rows[0].revision_id;
                    let insertPriceQuery =
                      "INSERT INTO customers.prices (contract_id, product_revision_id, pricing_id, currency_type_id, job_type_id, price) VALUES " +
                      "(" +
                      SqlString.escape(bidID) +
                      ", " +
                      SqlString.escape(revID) +
                      ", random()*(110-10)+10, 1, (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                      SqlString.escape(jobType) +
                      "), " +
                      SqlString.escape(price) +
                      ") RETURNING *";
                    db.query(insertPriceQuery, (err1, data1) => {
                      let ActionTracker = new Atrack();
                      if (err1) {
                        res.json({
                          success: false,
                          msg:
                            "An error occured while entering this new product revision for a bid: " +
                            err,
                        });
                      } else if (data1 && data1.rowCount > 0) {
                        let actionID = ActionTracker.trackAction(
                          "Added the new revision associated with the bid to the prices table",
                          insertPriceQuery,
                          "customers.prices",
                          req.session.employeeID,
                          req.session.permissions
                        );

                        ActionTracker.InsertUpdateRenHouse(
                          "INSERT INTO customers.prices_history VALUES (" +
                            SqlString.escape(data1.rows[0].contract_id) +
                            "," +
                            SqlString.escape(
                              data1.rows[0].product_revision_id
                            ) +
                            "," +
                            SqlString.escape(data1.rows[0].job_type_id) +
                            "," +
                            SqlString.escape(actionID) +
                            "," +
                            SqlString.escape(data1.rows[0].tat) +
                            "," +
                            SqlString.escape(data1.rows[0].is_calendar_days) +
                            "," +
                            SqlString.escape(data1.rows[0].includes_holidays) +
                            "," +
                            SqlString.escape(data1.rows[0].route_id) +
                            "," +
                            SqlString.escape(data1.rows[0].pricing_id) +
                            "," +
                            SqlString.escape(data1.rows[0].currency_type_id) +
                            "," +
                            SqlString.escape(data1.rows[0].price) +
                            "," +
                            SqlString.escape(data1.rows[0].status_id) +
                            "," +
                            data1.rows[0].winner
                            ? SqlString.escape(data1.rows[0].winner)
                            : "NULL" + ")"
                        );
                        res.json({ success: true });
                      }
                    });
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  removeThisProductFromBid(app, db) {
    app.post("/removeThisProductFromBid", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let bidID = req.body.bidID;
                let revisionID = req.body.revisionID;
                let jobTypeID = req.body.jobTypeID;
                let deleteQuery =
                  "DELETE FROM customers.prices WHERE contract_id = " +
                  SqlString.escape(bidID) +
                  " AND " +
                  "product_revision_id = " +
                  SqlString.escape(revisionID) +
                  " AND " +
                  "job_type_id =" +
                  SqlString.escape(jobTypeID) +
                  "; DELETE FROM customers.contractual_unit_requirements WHERE contract_id = " +
                  SqlString.escape(bidID) +
                  " AND product_id = (SELECT product_id FROM products_and_inventory.product_revisions WHERE revision_id=" +
                  SqlString.escape(revisionID) +
                  ")";
                db.query(deleteQuery, (err, data) => {
                  let ActionTracker = new Atrack();
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while updating product revisions for the bid: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Removed Product Revision From Active Bid",
                      deleteQuery,
                      "customers.prices",
                      req.session.employeeID,
                      req.session.permissions
                    );
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  removeLostBid(app, db) {
    app.post("/removeLostBid", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let bidID = req.body.bidID;

                let deleteQuery =
                  "DELETE FROM customers.bids_and_contracts WHERE contract_id = " +
                  SqlString.escape(bidID);
                db.query(deleteQuery, (err, data) => {
                  let ActionTracker = new Atrack();
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while removing this lost bid:\n\n" +
                        err,
                    });
                  } else {
                    res.json({
                      success: true,
                    });
                    ActionTracker.trackAction(
                      "Deleted Lost Bid From Active Bids",
                      deleteQuery,
                      "customers.bids_and_contracts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                  }
                });
              }
            }
          }
        );
      } else {
        res.json({ success: false, msg: "You must be logged in to do this." });
      }
    });
  }

  submitChangesToBid(app, db) {
    app.post("/submitChangesToBid", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let bidID = req.body.bidID;
                let TAT = req.body.TAT;
                let price = req.body.price;
                let jobType = req.body.jobType;
                let warrantyPeriod = req.body.warrantyPeriod;
                let currencyType = req.body.currencyType;
                let winner = req.body.winner;
                let winningBidPrice = req.body.winningBidPrice;
                let customerID = req.body.customerID;
                let corporateEntity = req.body.corporateEntity;
                let agingValue = req.body.agingValue;

                if (winner === "") {
                  let updateBidQuery =
                    "UPDATE customers.bids_and_contracts SET default_turn_around_time = " +
                    SqlString.escape(TAT) +
                    ", price = " +
                    SqlString.escape(price) +
                    ", aging_value=" +
                    SqlString.escape(agingValue) +
                    ", warranty_period=" +
                    SqlString.escape(warrantyPeriod) +
                    ", job_type_id=(SELECT job_type_id FROM customers.job_types WHERE job_type = " +
                    SqlString.escape(jobType) +
                    " LIMIT 1)," +
                    ", corporate_entity_id=(SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_entity_name = " +
                    SqlString.escape(corporateEntity) +
                    " LIMIT 1)," +
                    " currency_type_id=(SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                    SqlString.escape(currencyType) +
                    " LIMIT 1) WHERE contract_id=" +
                    SqlString.escape(bidID) +
                    " RETURNING contract_id";

                  db.query(updateBidQuery, (err, data) => {
                    let ActionTracker = new Atrack();
                    if (err) {
                      res.json({
                        success: false,
                        msg:
                          "An error occured while updating the selected bid: " +
                          err,
                      });
                    } else if (data && data.rowCount > 0) {
                      ActionTracker.trackAction(
                        "Submited Active Bid Edits",
                        updateBidQuery,
                        "customers.bids_and_contracts",
                        req.session.employeeID,
                        req.session.permissions
                      );

                      res.json({
                        success: true,
                        contractID: data.rows[0].contract_id,
                      });
                    }
                  });
                } else {
                  let ActionTracker = new Atrack();
                  let insertHistoricalBidQuery =
                    "INSERT INTO customers.bid_and_contract_history (winner, default_turn_around_time, price, warranty_period, job_type_id, currency_type_id, contract_id, action_id," +
                    "is_calendar_days, primary_contact_id, customer_id, status_id, default_location_id, corporate_entity_id) VALUES (" +
                    SqlString.escape(winner) +
                    ", " +
                    SqlString.escape(TAT) +
                    ", " +
                    SqlString.escape(price) +
                    ", " +
                    SqlString.escape(warrantyPeriod) +
                    ", (SELECT job_type_id FROM customers.job_types WHERE job_type = " +
                    SqlString.escape(jobType) +
                    " LIMIT 1)," +
                    ", (SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_entity_name = " +
                    SqlString.escape(corporateEntity) +
                    " LIMIT 1)," +
                    " (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                    SqlString.escape(currencyType) +
                    " LIMIT 1), " +
                    SqlString.escape(bidID) +
                    ", (SELECT action_id FROM public.historical_actions WHERE affected_table_name='customers.bids_and_contracts' ORDER BY date_performed DESC LIMIT 1), TRUE, 1, " +
                    SqlString.escape(customerID) +
                    ", 5, 1) RETURNING contract_id";

                  let actionID = ActionTracker.trackAction(
                    "Submited Lost Bid To Historical Bids and Contracts Table",
                    insertHistoricalBidQuery,
                    "customers.bid_and_contract_history",
                    req.session.employeeID,
                    req.session.permissions
                  );

                  insertHistoricalBidQuery =
                    "INSERT INTO customers.bid_and_contract_history (winner, default_turn_around_time, price, warranty_period, job_type_id, currency_type_id, contract_id, action_id," +
                    "is_calendar_days, primary_contact_id, customer_id, status_id, default_location_id) VALUES (" +
                    SqlString.escape(winner) +
                    ", " +
                    SqlString.escape(TAT) +
                    ", " +
                    SqlString.escape(price) +
                    ", " +
                    SqlString.escape(warrantyPeriod) +
                    ", (SELECT job_type_id FROM customers.job_types WHERE job_type = " +
                    SqlString.escape(jobType) +
                    " LIMIT 1)," +
                    ", (SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_entity_name = " +
                    SqlString.escape(corporateEntity) +
                    " LIMIT 1)," +
                    " (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                    SqlString.escape(currencyType) +
                    " LIMIT 1), " +
                    SqlString.escape(bidID) +
                    ", " +
                    SqlString.escape(actionID) +
                    ", TRUE, 1, " +
                    SqlString.escape(customerID) +
                    ", 5, 1) RETURNING contract_id";

                  let result = ActionTracker.insertHistoricalBidQuery(
                    insertHistoricalBidQuery
                  );
                  if (result.success === true) {
                    res.json({
                      success: true,
                      contractID: result.contractID,
                    });
                  } else {
                    res.json({
                      success: true,
                      msg: result.error,
                    });
                  }
                }
              }
            }
          }
        );
      }
    });
  }

  submitNewBidDetails(app, db) {
    app.post("/submitNewBidDetails", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let primaryContactName = req.body.primaryContactName
                  ? req.body.primaryContactName
                  : "Len Anderson";
                let firstName = primaryContactName.split(" ")[0];
                let lastName = primaryContactName.split(" ")[1];
                let customerName = req.body.customerName;
                let TAT = req.body.TAT;
                let jobType = req.body.jobType;
                let price;
                if (jobType === "Repair") {
                  price = req.body.repairPrice;
                } else if (jobType === "Test") {
                  price = req.body.testOnlyPrice;
                } else {
                  price =
                    req.body.NTFPrice === "" ? "$0.00" : req.body.NTFPrice;
                }
                let TATtype = req.body.TATtype ? req.body.TATtype : "Calendar";
                let status = req.body.status ? req.body.status : "New Bid";
                let warrantyPeriod = req.body.warrantyPeriod;
                let name = req.body.name;
                let currencyType = req.body.currencyType;
                let corporateEntity = req.body.corporateEntity;
                let agingValue = req.body.agingValue?req.body.agingValue:0;

                let insertNewBidQuery =
                  "INSERT INTO customers.bids_and_contracts (primary_contact_id, customer_id," +
                  " default_turn_around_time, job_type_id, price, currency_type_id, is_calendar_days, status_id," +
                  " default_location_id, warranty_period, contract_name, corporate_entity_id, aging_value) VALUES (" +
                  " (SELECT employee_id FROM organization.employees WHERE first_name = " +
                  SqlString.escape(firstName) +
                  " and last_name = " +
                  SqlString.escape(lastName) +
                  " LIMIT 1)," +
                  " (SELECT customer_id FROM customers.customers WHERE customer_name= " +
                  SqlString.escape(customerName) +
                  " LIMIT 1), " +
                  SqlString.escape(TAT) +
                  "," +
                  " (SELECT job_type_id FROM customers.job_types WHERE job_type = " +
                  SqlString.escape(jobType) +
                  " LIMIT 1), " +
                  SqlString.escape(price) +
                  "," +
                  " (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                  SqlString.escape(currencyType) +
                  " LIMIT 1), " +
                  (TATtype == "Calendar" ? "TRUE" : "FALSE") +
                  ", (SELECT status_id FROM customers.contract_status WHERE status_name=" +
                  SqlString.escape(status) +
                  " LIMIT 1), 1, " +
                  SqlString.escape(warrantyPeriod) +
                  ", " +
                  SqlString.escape(name) +
                  ", (SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_entity_name = "+SqlString.escape(corporateEntity)+") "+
                  ", "  +
                  SqlString.escape(agingValue)+") RETURNING contract_id";
                db.query(insertNewBidQuery, (err, data) => {
                  let ActionTracker = new Atrack();
                  if (err) {
                    res.json({
                      success: false,
                      msg: "An error occured while inserting: " + err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Submited New Active Bid",
                      insertNewBidQuery,
                      "customers.bids_and_contracts",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    res.json({
                      success: true,
                      contractID: data.rows[0].contract_id,
                    });
                  }
                });
              }
            }
          }
        );
      }
    });
  }
  
  submitHistoricalBidUnits(app, db) {
    app.post("/submitHistoricalBidUnits", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let sku = req.body.sku;
                //let clei = req.body.clei;
                let jobType = req.body.jobType;
                let price = req.body.price;
                let hardwareRevision = req.body.hardwareRevision;
                let softwareRevision = req.body.softwareRevision;
                let currencyType = req.body.currencyType;
                let tat = req.body.TAT;
                let bidWinner = req.body.bidWinner;
                //let winningPrice = req.body.winningPrice;

                db.query(
                  "SELECT revision_id, product_id FROM products_and_inventory.product_revisions WHERE product_id=(SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ILIKE " +
                    SqlString.escape(sku) +
                    ")",
                  (err2, data2) => {
                    if (err2) {
                      res.json({ success: false, msg: err2 });
                    } else {
                      let ActionTracker = new Atrack();
                      ActionTracker.insertProductRevisionHistoricalRecord({
                        id: data2.rows[0].revision_id,
                        product_id: data2.rows[0].product_id,
                        hardware_revision: hardwareRevision,
                        software_revision: softwareRevision,
                      });

                      let insertRevisionQuery =
                        "INSERT INTO products_and_inventory.product_revisions (product_id, hardware_revision, software_revision)" +
                        " VALUES (" +
                        SqlString.escape(data2.rows[0].revision_id) +
                        ", " +
                        SqlString.escape(hardwareRevision) +
                        ", " +
                        SqlString.escape(softwareRevision) +
                        ")";

                      ActionTracker.trackAction(
                        "Added a new product revision for a historical bid spreadhsheet upload",
                        insertRevisionQuery,
                        "products_and_inventory.product_revisions",
                        req.session.employeeID,
                        req.session.permissions
                      );

                      let contractID = req.body.bidID;
                      let status = req.body.status === "Bid Won"?req.body.status:"Contract Completed"

                      let insertPriceQuery =
                      "INSERT INTO customers.prices_history (pricing_id, contract_id, product_revision_id, job_type_id, action_id, tat, is_calendar_days, includes_holidays," +
                      " currency_type_id, price, status_id, winner) VALUES ( (SELECT COALESCE(MAX(pricing_id),0)+1 FROM customers.prices_history)," +
                      SqlString.escape(contractID) +
                      ", " +SqlString.escape(data2.rows[0].revision_id) +
                      ", (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                      SqlString.escape(jobType) +
                      "), 50, " +
                      SqlString.escape(tat) +
                      ", TRUE, TRUE, (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                      SqlString.escape(currencyType) +
                      "), " +
                      SqlString.escape(price) +
                      ", (SELECT status_id FROM customers.contract_status WHERE status_name=" +
                      SqlString.escape(status) +
                      "), " +
                      SqlString.escape(bidWinner) +
                      ")";

                      ActionTracker.trackAction(
                        "Added the unit associated with the historical bid to the prices table",
                        insertPriceQuery,
                        "customers.prices_history",
                        req.session.employeeID,
                        req.session.permissions
                      );

                      insertPriceQuery =
                      "INSERT INTO customers.prices_history (contract_id, product_revision_id, job_type_id, action_id, tat, is_calendar_days, includes_holidays," +
                      " currency_type_id, price, status_id, winner) VALUES ( " +
                      SqlString.escape(contractID) +
                      "," + SqlString.escape(data2.rows[0].revision_id) +
                      ", (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                      SqlString.escape(jobType) +
                      "),50, " +
                      SqlString.escape(tat) +
                      ", TRUE, TRUE, (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                      SqlString.escape(currencyType) +
                      "), " +
                      SqlString.escape(price) +
                      ", (SELECT status_id FROM customers.contract_status WHERE status_name=" +
                      SqlString.escape(status) +
                      "), " +
                      SqlString.escape(bidWinner) +
                      ")";
                
                      let result = ActionTracker.InsertUpdateRenHouse(
                        insertPriceQuery
                      );
                      if (result.success === true) {
                        res.json({ success: true });
                      } else {
                        res.json({ success: false, msg: result.error });
                      }
                    }
                  }
                );
              }
            }
          }
        );
      }
    });
  }

  submitHistoricalBid(app, db) {
    app.post("/submitHistoricalBid", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let primaryContactName = req.body.primaryContactName
                  ? req.body.primaryContactName
                  : "Len Anderson";
                let firstName = primaryContactName.split(" ")[0];
                let lastName = primaryContactName.split(" ")[1];
                let customerName = req.body.customerName;
                let TAT = req.body.TAT;
                let jobType = req.body.jobType;
                let price;
                if (jobType === "Repair") {
                  price = req.body.repairPrice;
                } else if (jobType === "Test") {
                  price = req.body.testOnlyPrice;
                } else {
                  price =
                    req.body.NTFPrice === "" ? "$0.00" : req.body.NTFPrice;
                }
                let TATtype = req.body.TATtype ? req.body.TATtype : "Calendar";
                let status = req.body.status ? req.body.status : "Bid Lost";
                let warrantyPeriod = req.body.warrantyPeriod;
                let name = req.body.name;
                let currencyType = req.body.currencyType;
                let corporateEntity = req.body.corporateEntity;
                let agingValue = req.body.agingValue;

                let insertHistoricalBidQuery =
                " INSERT INTO customers.bid_and_contract_history (contract_id, action_id, primary_contact_id, customer_id," +
                " default_turn_around_time, job_type_id, price, currency_type_id, is_calendar_days, status_id," +
                " default_location_id, warranty_period, contract_name, corporate_entity_id, aging_value) SELECT COALESCE(MAX(contract_id),0) + 1," +
                " 50," +
                " (SELECT employee_id FROM organization.employees WHERE first_name = " +
                SqlString.escape(firstName) +
                " and last_name = " +
                SqlString.escape(lastName) +
                " LIMIT 1)," +
                " (SELECT customer_id FROM customers.customers WHERE customer_name= " +
                SqlString.escape(customerName) +
                " LIMIT 1), " +
                SqlString.escape(TAT) +
                "," +
                " (SELECT job_type_id FROM customers.job_types WHERE job_type = " +
                SqlString.escape(jobType) +
                " LIMIT 1), " +
                SqlString.escape(price) +
                "," +
                " (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                SqlString.escape(currencyType) +
                " LIMIT 1), " +
                (TATtype == "Calendar" ? "TRUE" : "FALSE") +
                ", (SELECT status_id FROM customers.contract_status WHERE status_name=" +
                SqlString.escape(status) +
                " LIMIT 1), 1, " +
                SqlString.escape(warrantyPeriod) +
                ", " +
                SqlString.escape(name) +
                ", (SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_name = "+SqlString.escape(corporateEntity)+")"+
                ", "+(agingValue===""?"NULL":(SqlString.escape(agingValue)))+"" +
                " FROM customers.bid_and_contract_history RETURNING contract_id";
                  
                let ActionTracker = new Atrack();
                ActionTracker.trackAction(
                  "Added Historical Bid",
                  insertHistoricalBidQuery,
                  "customers.bid_and_contract_history",
                  req.session.employeeID,
                  req.session.permissions
                )

                insertHistoricalBidQuery =
                "INSERT INTO customers.bid_and_contract_history (contract_id, action_id, primary_contact_id, customer_id," +
                " default_turn_around_time, job_type_id, price, currency_type_id, is_calendar_days, status_id," +
                " default_location_id, warranty_period, contract_name) SELECT COALESCE(MAX(contract_id),0) + 1, 50,"+
                " (SELECT employee_id FROM organization.employees WHERE first_name = " +
                SqlString.escape(firstName) +
                " and last_name = " +
                SqlString.escape(lastName) +
                " LIMIT 1)," +
                " (SELECT customer_id FROM customers.customers WHERE customer_name= " +
                SqlString.escape(customerName) +
                " LIMIT 1), " +
                SqlString.escape(TAT) +
                "," +
                " (SELECT job_type_id FROM customers.job_types WHERE job_type = " +
                SqlString.escape(jobType) +
                " LIMIT 1), " +
                SqlString.escape(price) +
                "," +
                " (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name=" +
                SqlString.escape(currencyType) +
                " LIMIT 1), " +
                (TATtype == "Calendar" ? "TRUE" : "FALSE") +
                ", (SELECT status_id FROM customers.contract_status WHERE status_name=" +
                SqlString.escape(status) +
                " LIMIT 1), 1, " +
                SqlString.escape(warrantyPeriod) +
                ", " +
                SqlString.escape(name) +
                ", (SELECT corporate_entity_id FROM organization.corporate_entities WHERE corporate_name = "+SqlString.escape(corporateEntity)+")" +
                " FROM customers.bid_and_contract_history RETURNING contract_id";

                dbHouse.query(insertHistoricalBidQuery, (err1,data1) =>{
                  if (err1) {
                    res.json({ success: false, msg: err1 });
                  } else {
                    res.json({ success: true, contractID: data1.rows[0].contract_id });
                  }
                })
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  submitNewBidUnits(app, db) {
    app.post("/submitNewBidUnits", (req, res) => {
      if (req.session.userID) {
        db.query(
          "SELECT *, (SELECT json_agg(p) FROM (SELECT web_permission_id as id, permission_name as name FROM web_backend.user_permissions JOIN web_backend.web_permissions ON web_permission_id = permission_id WHERE web_user_id = id) p) as permissions FROM web_backend.web_users WHERE id = '" +
            req.session.userID +
            "' LIMIT 1",
          (err, data) => {
            if (data && data.rowCount === 1) {
              if (
                data.rows[0].permissions.some((p) => p.name === "admin") ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Order-Entry"
                ) ||
                data.rows[0].permissions.some(
                  (p) => p.name === "Senior-Manager"
                )
              ) {
                let contractID = req.body.bidID;
                let sku = req.body.sku;
                let clei = req.body.clei;
                let jobType = req.body.jobType;
                let price = req.body.price;
                let hardwareRevision = req.body.hardwareRevision;
                let softwareRevision = req.body.softwareRevision;
                let currencyType = req.body.currencyType;
                let tat = req.body.TAT;
                let status = req.body.status;
                let alternativeReplacements = req.body.alternativeReplacements;
                let subCoVendor = req.body.subCoVendor?req.body.subCoVendor:""
                let requiredStockLevel;
                let restockLevel;

                if (parseInt(req.body.requiredStockLevel) === NaN) {
                  requiredStockLevel = parseInt(req.body.requiredStockLevel);
                } else {
                  requiredStockLevel = null;
                }

                if (parseInt(req.body.restockLevel) === NaN) {
                  restockLevel = parseInt(req.body.restockLevel);
                } else {
                  restockLevel = null;
                }

                let insertRevisionQuery =
                  "INSERT INTO products_and_inventory.product_revisions (product_id, hardware_revision, software_revision)" +
                  " VALUES ((SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                  SqlString.escape(sku) +
                  "), " +
                  SqlString.escape(hardwareRevision) +
                  ", " +
                  SqlString.escape(softwareRevision) +
                  ") ON CONFLICT (product_id, hardware_revision, software_revision) DO UPDATE SET "+
                  "product_id = (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = "+SqlString.escape(sku)+"), "+
                  "hardware_revision = "+SqlString.escape(hardwareRevision)+", software_revision = "+SqlString.escape(softwareRevision)+" RETURNING revision_id"
                  "RETURNING revision_id";
                  console.log(insertRevisionQuery)
                db.query(insertRevisionQuery, (err, data) => {
                  let ActionTracker = new Atrack();
                  if (err) {
                    res.json({
                      success: false,
                      msg:
                        "An error occured while entering this unit for this new bid: " +
                        err,
                    });
                  } else if (data && data.rowCount > 0) {
                    ActionTracker.trackAction(
                      "Added a new unit for a new bid",
                      insertRevisionQuery,
                      "products_and_inventory.product_revisions",
                      req.session.employeeID,
                      req.session.permissions
                    );
                    let revID = data.rows[0].revision_id;
                    let insertPriceQuery =
                      "INSERT INTO customers.prices (contract_id, product_revision_id, currency_type_id, job_type_id, price, tat, status_id"+
                      ((jobType==="SubCo" && subCoVendor !== "")?", subco_vendor_id":"")+") VALUES " +
                      "(" +
                      SqlString.escape(contractID) +
                      ", " +
                      SqlString.escape(revID) +
                      ", (SELECT currency_type_id FROM purchasing.currency_type WHERE currency_name = " +
                      SqlString.escape(currencyType) +
                      "), (SELECT job_type_id FROM customers.job_types WHERE job_type=" +
                      SqlString.escape(jobType) +
                      "), " +
                      SqlString.escape(price) +
                      ", " +
                      SqlString.escape(tat) +
                      ", (SELECT status_id FROM customers.contract_status WHERE status_name = " +
                      SqlString.escape(status) +
                      ")"+
                      ((jobType==="SubCo" && subCoVendor !== "")?", (SELECT vendor_id FROM purchasing.vendors WHERE vendor_name = '"+subCoVendor.toString()+"')":"")+")";
                      console.log(insertPriceQuery)
                    db.query(insertPriceQuery, (err1, data1) => {
                      let ActionTracker = new Atrack();
                      if (err1) {
                        res.json({
                          success: false,
                          msg:
                            "An error occured while entering this unit price for this new bid: " +
                            err,
                        });
                      } else {
                        ActionTracker.trackAction(
                          "Added the unit associated with the new bid to the prices table",
                          insertPriceQuery,
                          "customers.prices",
                          req.session.employeeID,
                          req.session.permissions
                        );
                        let replacementQuery = "";
                        alternativeReplacements.forEach((element) => {
                          replacementQuery =
                            replacementQuery +
                            "INSERT INTO customers.alternative_replacements VALUES ((SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                            SqlString.escape(sku) +
                            "), " +
                            SqlString.escape(contractID) +
                            ", (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                            SqlString.escape(element) +
                            ")); ";
                            console.log(replacementQuery)
                        });
                        db.query(replacementQuery, (err2, data2) => {
                          let ActionTracker = new Atrack();
                          if (err2) {
                            res.json({
                              success: false,
                              msg:
                                "An error occured while entering this unit price for this new bid: " +
                                err2,
                            });
                          } else {
                            ActionTracker.trackAction(
                              "Inserted product alternatives",
                              replacementQuery,
                              "customers.alternative_replacements",
                              req.session.employeeID,
                              req.session.permissions
                            );

                            if ( requiredStockLevel !== null && restockLevel !== null ){
                              
                              let unitRequirementsQuery =
                                "INSERT INTO customers.contractual_unit_requirements VALUES (" +
                                SqlString.escape(contractID) +
                                ", " +
                                "(SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit = " +
                                SqlString.escape(sku) +
                                "), " +
                                SqlString.escape(requiredStockLevel) +
                                ", " +
                                SqlString.escape(restockLevel) +
                                ")";
                                console.log(unitRequirementsQuery)

                              db.query(unitRequirementsQuery, (err3, data3) => {
                                let ActionTracker = new Atrack();
                                if (err3) {
                                  res.json({
                                    success: false,
                                    msg:
                                      "An error occured while entering these unit requirements (required stock level and restock level) for this new bid: " +
                                      err3,
                                  });
                                } else {
                                  let ActionTracker = new Atrack();
                                  ActionTracker.trackAction(
                                    "Inserted unit requirements, if any for new bid row",
                                    unitRequirementsQuery,
                                    "customers.contractual_unit_requirements",
                                    req.session.employeeID,
                                    req.session.permissions
                                  );
                                }
                              });
                            }
                            res.json({ success: true });
                          }
                        });
                      }
                    });
                  }
                });
              } else {
                res.json({
                  success: false,
                  msg: "You do not have permission to do this.",
                });
              }
            }
          }
        );
      }
    });
  }

  getBids(app, db) {
    app.post("/getBids", (req, res) => {
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let customerFilter = "";
      if (req.body.customerFilter) {
        customerFilter = req.body.customerFilter;
      }

      let userFilter = false;
      if (req.body.userFilter) {
        userFilter = req.body.userFilter;
      }

      let employeeID = -1;
      if (req.body.employeeID) {
        employeeID = req.body.employeeID;
      }

      let query = `SELECT json_agg(all_contracts) as contract_list from 
      (SELECT contract_id as id, 
       contract_name as name, price, is_calendar_days as "TATtype", includes_holidays as "TATextends", default_location_id, aging_value AS "agingValue", 
      (SELECT row_to_json(C) FROM  
       (SELECT customer_id as id, customer_name as name,  
        (SELECT json_agg(t) as tax from  
          (SELECT tax_id as id, tax_number as number FROM 
      		   customers.customer_tax_id WHERE customer_id = cust.customer_id) t) FROM customers.customers cust WHERE customer_id = bids_and_contracts.customer_id) C ) as customer, 
      (SELECT row_to_json(jT) FROM 
      (SELECT job_type_id as id, job_type as name, default_route_id as "routeID" FROM customers.job_types WHERE job_type_id= bids_and_contracts.job_type_id)
       jT ) as "jobType", 
      (SELECT row_to_json(cT) FROM 
      (SELECT currency_type_id as id, currency_name as name FROM purchasing.currency_type WHERE currency_type_id= bids_and_contracts.currency_type_id)
       cT ) as "currencyType", 
      (SELECT row_to_json(cE) FROM 
      (SELECT corporate_entity_id as id, corporate_entity_name as name FROM organization.corporate_entities WHERE corporate_entity_id= bids_and_contracts.corporate_entity_id)
      cE ) as "corporateEntity", 
      (SELECT row_to_json(t) as tax from  
       (SELECT tax_id as id, tax_number as number FROM 
        customers.customer_tax_id WHERE customer_tax_id = bids_and_contracts.customer_tax_id) t), 
       default_turn_around_time as "TAT", 
       warranty_period as warranty, 
       (SELECT row_to_json(ship) from  
        (SELECT ship_method_id as id, concat(shipper_name, ', Priority: ',shipping_priority) as name  
         FROM sales.shipping_methods  
         JOIN sales.shippers  
         ON shipping_methods.shipper_id = shippers.shipper_id  
         where ship_method_id = bids_and_contracts.ship_method_id) ship) as shipmethod,

        (SELECT row_to_json(ST) FROM (SELECT status_id as id, status_name as name FROM customers.contract_status WHERE status_id = bids_and_contracts.status_id) ST) as status,
      	 (SELECT row_to_json(contact) FROM 
      ( SELECT employee_id as id, concat(first_name, ' ' , last_name) as name from organization.employees
       WHERE primary_contact_id = employee_id) contact) as contact 
       FROM customers.bids_and_contracts WHERE status_id=1`;

      if (userFilter) {
        query =
          query + " AND primary_contact_id=" + SqlString.escape(employeeID);
      }
      query =
        query +
        " AND customer_id IN (SELECT customer_id FROM customers.customers WHERE customer_name ILIKE '%" +
        customerFilter +
        "%')" +
        " ORDER BY name DESC LIMIT " +
        pageSize +
        " OFFSET " +
        pageSize * pageIndex +
        ") all_contracts";

      db.query(query, (err, data) => {
        if (data && data.rowCount > 0) {
          let countQuery =
            "SELECT COUNT(*) as total FROM customers.bids_and_contracts";
          db.query(countQuery, (err1, data1) => {
            if (data1 && data1.rowCount > 0) {
              res.json({
                success: true,
                bids: data.rows[0].contract_list,
                total: data1.rows[0].total,
              });
            } else if (err1) {
              res.json({
                success: false,
                msg: "An error occured while querying bids:\n\n" + err1,
              });
            }
          });
        } else if (err) {
          res.json({
            success: false,
            msg: "An error occured while querying bids:\n\n" + err,
          });
        }
      });
    });
  }
}

module.exports = BidRouter;
