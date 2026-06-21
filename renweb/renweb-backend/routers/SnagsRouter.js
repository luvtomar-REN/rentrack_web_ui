const e = require("express");
const SqlString = require("sqlstring");
const Atrack = require("../common/ActionTracker");
const pgsql = require("pg").Pool;
const ftp = require("basic-ftp");

var dbHouse = new pgsql({
  host: process.env.DBIP,
  port: process.env.DBPORT,
  user: process.env.DBUSER,
  password: process.env.DBPASS,
  database: process.env.HISTORYSCHEMA,
});

class SnagsRouter {
  constructor(app, db) {
    this.getSnagSerialNumbers(app,db);
    this.getSnagPurchaseOrders(app,db);
    this.getHistoricalSnagData(app,db);
    this.setFilteredSnagsToFixed(app,db);
    this.closeFilteredSnags(app,db);
    this.deleteExistingOrdersForSnag(app,db);
    this.createOrderFromSnag(app,db);
    this.submitSnagItemChanges(app,db);
    this.getSnagCategories(app, db);
    this.getSnagStatuses(app, db);
    this.getSnagList(app, db);
    this.checkWarrantyStatus(app,db);
    this.insertSnag(app,db);
    dbHouse = new pgsql({
      host: process.env.DBIP,
      port: process.env.DBPORT,
      user: process.env.DBUSER,
      password: process.env.DBPASS,
      database: process.env.HISTORYSCHEMA,
    });
  }

  checkWarrantyStatus(app,db){
    app.post("/checkWarrantyStatus",  (req,res) => {
      let msn = req.body.msn
      let warranty = req.body.warranty
      let selectQuery = `SELECT cos.shipping_date AS "shippingDate", wos.work_order_name AS "workOrderName", vpa.service_requested AS service 
      FROM revenue_generation.work_orders wos LEFT JOIN sales.customer_orders cos ON cos.customer_order_id = wos.customer_order_id 
      LEFT JOIN revenue_generation.verizon_vzt_vzb_pre_alerts vpa ON vpa.po_number = cos.purchase_order 
      WHERE wos.serial_number LIKE '%`+msn+`%' AND wos.current_stage_id = 
      (SELECT stage_id FROM revenue_generation.unit_action_routing_stages WHERE stage_name = 'Received')`

      db.query(selectQuery,(err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occurred while querying the details needed to determine the warranty status - " + err,
          })
        } else {
          //If it finds more than one entry, it doesn't matter. We will only update the order if the date is within the last 2 years
          let previousLow = 10000
          let associatedWO = "None Found"
          let originalRequest = "None Found"
          let associatedShipDate = "2037-12-31"
          let withinWarranty = false
          
          for (let i = 0; i < data.rows.length; i++){
            let row = data.rows[0]

            originalRequest = row.service?row.service.toString():"Unknown"

            if (originalRequest !== "Test" || originalRequest === "Test Harvest"){
              //It was some form of Repair request, so we now check further for Warranty status.
              //OK, something was done on the unit -- when did it happen?  If the date isn't present, assume that the unit is out of the warranty period.
              let warrantyPeriod = new Date()
              warrantyPeriod.setMonth(warrantyPeriod.getMonth() - 40).toString("yyyy-MM-dd")
              let shipDay = row.shippingDate?row.shippingDate:warrantyPeriod
              let today = new Date()
              let differenceInTime = today.getTime() - shipDay.getTime()
              let currentLow = differenceInTime / (1000*3600*24)
              
              if (currentLow < previousLow){
                previousLow = currentLow

                if (currentLow < 1095) {//Verizon has a 3 year warranty
                  withinWarranty = true
                  associatedWO = row.workOrderName.toString()
                  associatedShipDate = shipDay.toString()
                  //We are within the warranty period, no need for futher checks so break out of the loop
                  break
                }
              }
            }
          }

          if (withinWarranty === true) {
            if (warranty === "N"){
              res.json({
                success: true,
                msg: "RMA status is incorrect. CTDI not claiming a warranty when date check passed for MSN: " + msn,
              })
            }
          }
          else {
            if (warranty === "Y"){
              res.json({
                success: true,
                msg: "RMA status is incorrect. CTDI claiming a warranty and date check failed for MSN: " + msn,
              })
            }
          }
        }
      })
    })
  }

  getSnagSerialNumbers(app,db){
    app.post("/getSnagSerialNumbers", (req,res) =>{

      let sNFilter = req.body.sNFilter
      
      let selectQuery = `SELECT DISTINCT serial_number AS "serialNum" FROM sales.snag_list WHERE serial_number ILIKE '%`+sNFilter+`%' LIMIT 5`

      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying distinct serial numbers - " + err,
          })
        } else if (data.rowCount >= 1) {
          res.json({
            success: true,
            serialNumbers: data.rows
          })
        } else {
          res.json({
            success: false,
            msg: "There are no distinct serial numbers in the snag list right now that match your search.",
          })
        }
      })
    })
  }

  getSnagPurchaseOrders(app,db){
    app.post("/getSnagPurchaseOrders", (req,res) =>{

      let poFilter = req.body.poFilter
      let selectQuery = `SELECT DISTINCT purchase_order AS "pO" FROM sales.snag_list WHERE purchase_order ILIKE '%`+poFilter+`%' LIMIT 5`

      db.query(selectQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while querying distinct purchase orders - " + err,
          })
        } else if (data.rowCount >= 1) {
          res.json({
            success: true,
            pOs: data.rows
          })
        } else {
          res.json({
            success: false,
            msg: "There are no distinct purchase orders in the snag list right now matching your search.",
          })
        }
      })
    })
  }

  getHistoricalSnagData(app,db){
    app.post("/getHistoricalSnagData", (req,res) =>{

      let snag = req.body.snag
      let allSnagHistoricalActionsQuery = `SELECT row_to_json(hd) AS "historicalSnagData" FROM (SELECT snag_date AS "snagDate", order_fix_date AS "orderFixDate", receive_date AS "receiveDate" 
      FROM sales.snag_list WHERE snag_id = `+snag.id+`) hd`
      
      db.query(allSnagHistoricalActionsQuery, (err2,data2) => {
        if (err2){
          res.json({
            success: false,
            msg: "An error occurred while querying historical snag data - " + err2,
          })
        } else {
          if (err2){
            res.json({
              success: false,
              msg: "An error occurred while querying historical snag count - " + err2,
            })
          } else{
            res.json({
              success: true,
              historicalSnagData: data2.rows[0].historicalSnagData,
            })
          }
        }
      })
    })
  }

  setFilteredSnagsToFixed(app,db){
    app.post("/setFilteredSnagsToFixed", (req,res) => {
      let ActionTracker = new Atrack()
      let snagIDs = req.body.snagIDs

      let updateSnagStatusesQuery = "UPDATE sales.snag_list SET status_id=1, order_fix_date = LOCALTIMESTAMP WHERE "

      for (var i = 0; i < snagIDs.length; i++) {
        let id = snagIDs[i]
        updateSnagStatusesQuery += "snag_id=" + SqlString.escape(id) + " OR "
      }
      updateSnagStatusesQuery = updateSnagStatusesQuery.substring(0,updateSnagStatusesQuery.length-4)
      
      db.query(updateSnagStatusesQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred, while setting to a fixed status, with at least one of the filtered snags."
          })
        }
        else {
          ActionTracker.trackAction(
            "Set filtered snag items to fixed.",
            updateSnagStatusesQuery,
            "sales.snag_list",
            req.session.employeeID,
            req.session.permissions
          );

          res.json({
            success: true,
          })
        }
      })
    })
  }

  closeFilteredSnags(app,db){
    app.post("/closeFilteredSnags", (req,res) => {
      let ActionTracker = new Atrack();
      let snagIDs = req.body.snagIDs

      let updateSnagStatusesQuery = "UPDATE sales.snag_list SET status_id=2 WHERE "

      for (var i = 0; i < snagIDs.length; i++) {
        let id = snagIDs[i]
        updateSnagStatusesQuery += "snag_id=" + SqlString.escape(id) + " OR "
      }
      updateSnagStatusesQuery = updateSnagStatusesQuery.substring(0,updateSnagStatusesQuery.length-4)
      
      db.query(updateSnagStatusesQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while closing at least one of the filtered snags."
          })
        }
        else {
          ActionTracker.trackAction(
            "Closed filtered snag items.",
            updateSnagStatusesQuery,
            "sales.snag_list",
            req.session.employeeID,
            req.session.permissions
          );

          res.json({
            success: true,
          })
        }
      })
    })
  }

  deleteExistingOrdersForSnag(app,db){
    app.post("/deleteExistingOrdersForSnag", (req,res) => {
      let ActionTracker = new Atrack();
      let contractID = req.body.contractID
      let pO = req.body.pO
      let serialNum = req.body.serialNum

      let selectCOQuery = "SELECT customer_order_id FROM sales.customer_orders WHERE contract_id="+SqlString.escape(contractID) + " AND purchase_order="+ SqlString.escape(pO) + " LIMIT 1"
      db.query(selectCOQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while attempting to query customer orders related to purchase order " + pO + " - " + err,
          })
        } else if (data.rowCount > 0){
          let COID = data.rows[0].customer_order_id

          let deleteWOQuery = "DELETE FROM revenue_generation.work_orders WHERE serial_number="+SqlString.escape(serialNum) + " AND customer_order_id=" + SqlString.escape(COID)

          db.query(deleteWOQuery, (err1, data1) => {
            if (err1) {
              res.json({
                success: false,
                msg: "An error occurred while attempting to delete work orders related to purchase order " + pO + " and serial number "+serialNum+" - " + err,
              })
            } else {
              ActionTracker.trackAction(
                "Deleted work orders for snag related to purchase order " + pO + " and serial number "+serialNum,
                deleteWOQuery,
                "revenue_generation.work_orders",
                req.session.employeeID,
                req.session.permissions
              );

              let deleteCOQuery = "DELETE FROM sales.customer_orders WHERE customer_order_id = " + SqlString.escape(COID)

              db.query(deleteCOQuery, (err2, data2) => {
                if (err2){
                  res.json({
                    success: false,
                    msg: "An error occurred while attempting to delete the customer order related to purchase order " + pO + " and serial number "+serialNum+" - " + err2,
                  })
                }
                else{
                  ActionTracker.trackAction(
                    "Deleted customer order for snag related to purchase order " + pO + " and serial number "+serialNum,
                    deleteCOQuery,
                    "sales.customer_orders",
                    req.session.employeeID,
                    req.session.permissions
                  );
                  res.json({
                    success: true,
                  })
                }
              })
            }
          })
        }
      })
    })
  }

  createOrderFromSnag(app,db){
    app.post("/createOrderFromSnag",(req,res) => {
      let ActionTracker = new Atrack();
      let customerID = req.body.customerID
      let pO = req.body.pO
      let notes = req.body.notes
      let serialNum = req.body.serialNum
      let SKU = req.body.SKU
      let contractID = req.body.contractID
      let employeeID =  req.body.employeeID
      let snagID = req.body.snagID

      let insertCOQuery = `INSERT INTO sales.customer_orders (billing_address_id, shipping_address_id, price, currency_type_id, quantity, shipping_date, order_date, purchase_order, notes, contract_id, status_id) 
       VALUES ((SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=1 AND entity_id=`+SqlString.escape(customerID)+
       `), (SELECT address_id FROM organization.addresses WHERE address_status_id = 1 AND address_type_id=1 AND entity_id=`+SqlString.escape(customerID)+
       `), (SELECT price FROM customers.prices WHERE contract_id=`+SqlString.escape(contractID)+` AND product_revision_id=(SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id= 
        (SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ILIKE '%`+SKU+`%' LIMIT 1) LIMIT 1) LIMIT 1), 
        1, 1, current_date, current_date, `+SqlString.escape(pO)+`, `+SqlString.escape(notes)+`, `+SqlString.escape(contractID)+`, 1) RETURNING customer_order_id`

      db.query(insertCOQuery, (err,data) => {
        if (err){
          res.json({
            success: false,
            msg: "An error occurred while insert snag item to customer orders - " + err
          })
        } else if (data.rowCount > 0) {
          ActionTracker.trackAction(
            "Inserted snag item into customer orders table",
            insertCOQuery,
            "sales.customer_orders",
            req.session.employeeID,
            req.session.permissions
          );

          let COID = data.rows[0].customer_order_id

          let insertWOQuery = "INSERT INTO revenue_generation.work_orders (serial_number, current_stage_id, last_touched_by, customer_order_id, creation_date, " +
          "expected_completion_date, priority, job_type_id) VALUES (" + SqlString.escape(serialNum) + ", 23, "+SqlString.escape(employeeID)+", " + SqlString.escape(COID) + ", current_date, "+
          "(SELECT tat*INTERVAL'1 day' FROM customers.prices" +
          " WHERE contract_id=(SELECT contract_id FROM customers.bids_and_contracts WHERE status_id=9 AND customer_id="+SqlString.escape(customerID)+" LIMIT 1)" +
          " AND product_revision_id=(SELECT revision_id FROM products_and_inventory.product_revisions" +
          " WHERE product_id=(SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ILIKE '%"+SKU+"%' LIMIT 1) LIMIT 1)" +
          " LIMIT 1) + current_date, 0, (SELECT job_type_id FROM customers.prices WHERE contract_id="+SqlString.escape(contractID)+" AND product_revision_id="+
          "(SELECT revision_id FROM products_and_inventory.product_revisions WHERE product_id="+
          "(SELECT product_id FROM products_and_inventory.products WHERE stock_keeping_unit ILIKE '%"+SKU+"%' LIMIT 1) LIMIT 1) LIMIT 1)) RETURNING work_order_id"

          db.query(insertWOQuery, (err1, data1) => {
            if (err1){
              res.json({
                success: false,
                msg: "An error occurred while insert snag item to work orders - " + err1
              })
            } else {
              ActionTracker.trackAction(
                "Inserted snag item into work orders table",
                insertWOQuery,
                "revenue_generation.work_orders",
                req.session.employeeID,
                req.session.permissions
              );

              let updateSnagQuery = "UPDATE sales.snag_list SET status_id=(SELECT status_id FROM sales.snag_status WHERE status_name ILIKE '%Fixed%'), order_fix_date = LOCALTIMESTAMP WHERE snag_id="+SqlString.escape(snagID)

              db.query(updateSnagQuery, (err2,data2) => {
                if(err2){
                  res.json({
                    success: false,
                    msg: "An error occurred while updating snag item status to fixed - " + err2
                  })
                } else {
                  ActionTracker.trackAction(
                    "Updated snag item status to fixed",
                    updateSnagQuery,
                    "revenue_generation.work_orders",
                    req.session.employeeID,
                    req.session.permissions
                  );

                  res.json({
                    success: true
                  })
                }
              })
            }
          })
        }
      })
    })
  }

  insertSnag(app,db){
    app.post("/insertSnag", (req,res) => {
      let ActionTracker = new Atrack();
      let snagSerialNum = req.body.snagSerialNum
      let snagStatus = req.body.snagStatus
      let snagCategory = req.body.snagCategory
      let snagSKU = req.body.snagSKU
      let snagCustomer = req.body.snagCustomer
      let snagContract = req.body.snagContract
      let snagNotes = req.body.snagCustomer
      let snagEmployee = req.body.snagEmployee
      let snagWarranty = req.body.snagWarranty
      let snagPurchaseOrder = req.body.snagPurchaseOrder
      let snagLocation = req.body.snagLocation

      let insertQuery = `INSERT INTO sales.snag_list (contract_id, customer_id, purchase_order, sku, serial_number, snag_notes, snag_date, employee_id, snag_category_id, status_id, warranty, location_id) 
      VALUES (
        (SELECT contract_id FROM customers.bids_and_contracts WHERE contract_name = '`+snagContract+`'),
        (SELECT customer_id FROM customers.customers WHERE customer_name = '`+snagCustomer+`'), 
        '`+snagPurchaseOrder+`', '`+sngSKU+`', '`+snagSerial+`', '`+snagNotes+`', 
        (SELECT empmloyee_id FROM organization.employees WHERE UPPER(CONCAT(first_name, ' ', last_name)) = UPPER('`+snagEmployee+`')), 
        (SELECT snag_category_id FROM sales.snag_category WHERE snag_category_name = '`+snagCategory+`'), 
        (SELECT status_id FROM sales.snag_status WHERE status_name = '`+snagStatus+`'), 
        `+snagWarranty===null?`false`:`true`+`, (SELECT location_id FROM organization.locations WHERE location_name = '`+snagLocation+`')
      )`
      
      db.query(insertQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occured while inserting the new snag item: " + err,
          });
        } else {
          ActionTracker.trackAction(
            "Inserted new snag item",
            insertQuery,
            "sales.snag_list",
            req.session.employeeID,
            req.session.permissions
          );
          res.json({
            success: true,
          });
        }
      })
    })
  }

  submitSnagItemChanges(app,db){
    app.post("/submitSnagItemChanges", (req,res) => {
      let ActionTracker = new Atrack();
      let serialNum = req.body.serialNum
      let snagStatus = req.body.snagStatus
      let snagCategory = req.body.snagCategory
      let snagSKU = req.body.snagSKU
      let snagID = req.body.snagID

      let updateQuery = "UPDATE sales.snag_list SET serial_number=" + SqlString.escape(serialNum) + ", status_id=(SELECT status_id FROM sales.snag_status WHERE status_name="+
      SqlString.escape(snagStatus)+"), snag_category_id=(SELECT snag_category_id FROM sales.snag_category WHERE snag_category_name="+SqlString.escape(snagCategory)+"), sku="+
      SqlString.escape(snagSKU) + snagStatus==="Fixed"?", order_fix_date = LOCALTIMESTAMP":""+ " WHERE snag_id="+SqlString.escape(snagID)

      db.query(updateQuery, (err,data) => {
        if (err) {
          res.json({
            success: false,
            msg: "An error occured while updating the selected snag item: " + err,
          });
        } else {
          ActionTracker.trackAction(
            "Updated selected snag item details",
            updateQuery,
            "sales.snag_list",
            req.session.employeeID,
            req.session.permissions
          );
          res.json({
            success: true,
          });
        }
      })
    })
  }

  getSnagCategories(app, db){
    app.get("/getSnagCategories", (req, res) => {
      

      db.query(
        `SELECT json_agg(sc) as "snagCategories" FROM (SELECT snag_category_id as id, snag_category_name as name
            FROM sales.snag_category) sc`,
        (err, data) => {
          if (err) {
            res.json({
              success: false,
              msg: "An error occured while querying snag categories: " + err,
            });
          } else{
            res.json({
              success: true,
              snagCategories: data.rows[0].snagCategories
            });
          }
        }
      );
    });
  }

  getSnagStatuses(app, db) {
    app.get("/getSnagStatuses", (req, res) => {

      db.query(
        `SELECT json_agg(ss) as "snagStatuses" FROM (SELECT status_id as id, status_name as name
            FROM sales.snag_status WHERE status_name NOT IN ('Closed','RETURN UNREPAIRED') ) ss`,
        (err, data) => {
          if (err) {
            console.log(err);
            res.json({
              success: false,
              msg: "An error occured while querying snag statuses: " + err,
            });
          } else{
            res.json({
              success: true,
              snagStatuses: data.rows[0].snagStatuses
            });
          }
        }
      );
    });
  }

  getSnagList(app, db) {
    app.post("/getSnagList", (req, res) => {
      console.log("Pulling snag list");
      let pageIndex = 0;
      if (!isNaN(req.body.pageIndex)) {
        pageIndex = req.body.pageIndex;
      }
      let pageSize = 10;
      if (!isNaN(req.body.pageSize)) {
        pageSize = req.body.pageSize;
      }
      let locationFilter = "";
      if (req.body.locationFilter) {
        locationFilter = req.body.locationFilter;
      }

      let statusFilters = "";
      if (req.body.statusFilters) {
        statusFilters = req.body.statusFilters;
      }
      let customerFilter = "";
      if (req.body.customerFilter) {
        customerFilter = req.body.customerFilter;
      }
      let skuFilter = "";
      if (req.body.skuFilter) {
        skuFilter = req.body.skuFilter;
      }
      let initiallyLoggedByFilter = "";
      if (req.body.initiallyLoggedByFilter) {
        initiallyLoggedByFilter = req.body.initiallyLoggedByFilter;
      }
      let categoryFilter = "";
      if (req.body.categoryFilter) {
        categoryFilter = req.body.categoryFilter;
      }
      let pOFilter = "";
      if (req.body.pOFilter) {
        pOFilter = req.body.pOFilter;
      }
      let serialNumFilter = "";
      if (req.body.serialNumFilter) {
        serialNumFilter = req.body.serialNumFilter;
      }

      let historical = req.body.historical

      let query = `SELECT (SELECT COUNT(*) FROM sales.snag_list snag 
      WHERE snag.serial_number ILIKE '%`+serialNumFilter+`%' AND snag.purchase_order ILIKE '%`+pOFilter+`%' AND sku ILIKE '%`+skuFilter+`%' AND 
      employee_id IN (SELECT employee_id FROM organization.employees WHERE CONCAT(first_name, ' ', last_name) ILIKE '%`+initiallyLoggedByFilter+`%') AND 
      snag_category_id IN (SELECT snag_category_id FROM sales.snag_category WHERE snag_category_name ILIKE '%`+categoryFilter+`%') AND 
      status_id IN (SELECT status_id FROM sales.snag_status WHERE status_name ILIKE '%`+statusFilters+`%') AND 
      status_id `+(historical===true?``:`NOT`)+` IN (2,4) AND 
      location_id IN (SELECT location_id FROM organization.locations WHERE location_name ILIKE '%`+locationFilter+`%') ) 
      AS total, 
      json_agg(snagList) as "snagList" FROM (SELECT snag_id AS id, contract_id AS "contractID", purchase_order AS "pO", sku AS "SKU", serial_number AS "serialNum", snag_notes AS "snagNote", DATE(snag_date) AS "snagDate", warranty AS warranty, 
      (SELECT row_to_json(cu) AS "customer" FROM (SELECT customer_id AS id, customer_name AS name FROM customers.customers WHERE customer_id = snag.customer_id) cu), 
      (SELECT row_to_json(ws) AS "workStation" FROM (SELECT location_name AS "locationName" FROM organization.locations WHERE location_id = (SELECT location_id FROM organization.workstations WHERE workstation_id=snag.workstation_id)) ws), 
      (SELECT row_to_json(wo) AS "worker" FROM (SELECT employee_id AS id, CONCAT(first_name, ' ', last_name) AS name FROM organization.employees WHERE employee_id = snag.employee_id ) wo), 
      (SELECT row_to_json(sc) AS "snagCategory" FROM (SELECT snag_category_id AS id, snag_category_name AS name FROM sales.snag_category WHERE snag_category_id = snag.snag_category_id) sc), 
      (SELECT row_to_json(st) AS "snagStatus" FROM (SELECT status_id AS id, status_name AS name FROM sales.snag_status WHERE status_id = snag.status_id) st) FROM sales.snag_list snag 
      WHERE snag.serial_number ILIKE '%`+serialNumFilter+`%' AND snag.purchase_order ILIKE '%`+pOFilter+`%' AND sku ILIKE '%`+skuFilter+`%' AND 
      employee_id IN (SELECT employee_id FROM organization.employees WHERE CONCAT(first_name, ' ', last_name) ILIKE '%`+initiallyLoggedByFilter+`%') AND 
      snag_category_id IN (SELECT snag_category_id FROM sales.snag_category WHERE snag_category_name ILIKE '%`+categoryFilter+`%') AND 
      status_id IN (SELECT status_id FROM sales.snag_status WHERE status_name ILIKE '%`+statusFilters+`%') AND 
      status_id `+(historical===true?``:`NOT`)+` IN (2,4) AND 
      location_id IN (SELECT location_id FROM organization.locations WHERE location_name ILIKE '%`+locationFilter+`%') 
      LIMIT `+pageSize+` OFFSET `+pageSize*pageIndex+`) snaglist`

      console.log(query)

      db.query(query, (err,data) => {
        if (data && data.rowCount > 0){
          res.json({
            success: true,
            snags: data.rows[0].snagList,
            total: data.rows[0].total,
          });
        } else if (err) {
          res.json({
            success: false,
            msg: "An error occured while querying the snag list:\n\n" + err,
          });
        }
      })
    });
  }

}

module.exports = SnagsRouter;